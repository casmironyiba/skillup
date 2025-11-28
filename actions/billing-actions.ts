'use server';

import { adminDB } from '@/lib/firebase-services/firebaseAdminConfig';
import { auth } from '@/lib/firebase-services/firebaseConfig';
// import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { redirect } from 'next/navigation';
import Stripe from 'stripe';

// Initialize Stripe
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-06-20',
});

// Types
interface PaymentIntentData {
  transactionId: string;
  userId: string;
  amount?: number;
  courseId?: string;
  subscriptionType?: string;
}

interface DownloadInvoiceData {
  transactionId: string;
  userId: string;
}

interface Transaction {
  id: string;
  userId: string;
  userType: 'student' | 'instructor' | 'admin';
  amount: number;
  currency: string;
  status: 'pending' | 'success' | 'failed';
  type: 'purchase' | 'subscription' | 'payout';
  courseId?: string;
  courseName?: string;
  subscriptionType?: string;
  instructor?: string;
  paymentMethod: string;
  gateway: string;
  createdAt: Date;
  updatedAt: Date;
  invoiceUrl?: string;
  paymentIntentId?: string;
  nextBilling?: Date;
  description?: string;
  stripeCustomerId?: string;
  stripePaymentIntentId?: string;
  metadata?: Record<string, any>;
}

/**
 * Validates user authentication and returns user data
 */
async function validateUser(userId: string) {
  try {
    // Verify the user exists in Firebase Auth
    const userRecord =  auth.currentUser //(userId);
    
    // Check if user document exists in Firestore
    const userDoc = adminDB.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      throw new Error('User document not found');
    }

    return {
      uid: userRecord?.uid,
      email: userRecord?.email,
      userData: userDoc?.then((buf) => buf.data())
    };
  } catch (error) {
    console.error('User validation failed:', error);
    throw new Error('Authentication failed');
  }
}

/**
 * Creates or retrieves Stripe customer for user
 */
async function getOrCreateStripeCustomer(userId: string, email: string) {
  try {
    // Check if user already has a Stripe customer ID
    const userDoc = await adminDB.collection('users').doc(userId).get();
    const userData = userDoc.data();

    if (userData?.stripeCustomerId) {
      // Verify the customer exists in Stripe
      try {
        const customer = await stripe.customers.retrieve(userData.stripeCustomerId);
        if (!customer.deleted) {
          return customer;
        }
      } catch (error) {
        console.log('Stripe customer not found, creating new one');
      }
    }

    // Create new Stripe customer
    const customer = await stripe.customers.create({
      email,
      metadata: {
        firebaseUserId: userId,
      },
    });

    // Update user document with Stripe customer ID
    await adminDB.collection('users').doc(userId).update({
      stripeCustomerId: customer.id,
      updatedAt: new Date(),
    });

    return customer;
  } catch (error) {
    console.error('Error creating/retrieving Stripe customer:', error);
    throw new Error('Failed to setup customer account');
  }
}

/**
 * Creates a payment intent for transaction retry or new payment
 */
export async function createPaymentIntent(data: PaymentIntentData) {
  try {
    const { transactionId, userId, amount, courseId, subscriptionType } = data;

    // Validate user
    const user = await validateUser(userId);

    // Get transaction details
    const transactionRef = adminDB.collection('transactions').doc(transactionId);
    const transactionDoc = await transactionRef.get();

    if (!transactionDoc.exists) {
      throw new Error('Transaction not found');
    }

    const transaction = transactionDoc.data() as Transaction;

    // Verify transaction belongs to user
    if (transaction.userId !== userId) {
      throw new Error('Unauthorized access to transaction');
    }

    // Get or create Stripe customer
    const customer = await getOrCreateStripeCustomer(userId, user.email!);

    // Determine payment amount
    const paymentAmount = amount || transaction.amount;

    // Create payment intent in Stripe
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(paymentAmount * 100), // Convert to cents
      currency: transaction.currency || 'usd',
      customer: customer.id,
      metadata: {
        transactionId: transactionId,
        userId: userId,
        courseId: courseId || transaction.courseId || '',
        subscriptionType: subscriptionType || transaction.subscriptionType || '',
        type: transaction.type,
      },
      description: transaction.description || 
                  (transaction.courseName ? `Course: ${transaction.courseName}` : 
                   `Subscription: ${transaction.subscriptionType}`),
      automatic_payment_methods: {
        enabled: true,
      },
    });

    // Update transaction with new payment intent
    await transactionRef.update({
      status: 'pending',
      stripePaymentIntentId: paymentIntent.id,
      paymentIntentId: paymentIntent.id,
      updatedAt: new Date(),
      metadata: {
        ...transaction.metadata,
        retryAttempt: (transaction.metadata?.retryAttempt || 0) + 1,
        lastRetryAt: new Date().toISOString(),
      }
    });

    // Log the payment attempt
    await adminDB.collection('payment_logs').add({
      userId: userId,
      transactionId: transactionId,
      action: 'payment_intent_created',
      paymentIntentId: paymentIntent.id,
      amount: paymentAmount,
      currency: transaction.currency || 'usd',
      timestamp: new Date(),
      metadata: {
        retryAttempt: (transaction.metadata?.retryAttempt || 0) + 1,
      }
    });

    return {
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      message: 'Payment intent created successfully'
    };

  } catch (error) {
    console.error('Error creating payment intent:', error);
    
    // Log the error
    await adminDB.collection('payment_logs').add({
      userId: data.userId,
      transactionId: data.transactionId,
      action: 'payment_intent_error',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date(),
    });

    throw new Error(error instanceof Error ? error.message : 'Failed to create payment intent');
  }
}

/**
 * Generates and downloads invoice for successful transactions
 */
export async function downloadInvoice(data: DownloadInvoiceData) {
  try {
    const { transactionId, userId } = data;

    // Validate user
    const user = await validateUser(userId);

    // Get transaction details
    const transactionDoc = await adminDB.collection('transactions').doc(transactionId).get();

    if (!transactionDoc.exists) {
      throw new Error('Transaction not found');
    }

    const transaction = transactionDoc.data() as Transaction;

    // Verify transaction belongs to user and is successful
    if (transaction.userId !== userId) {
      throw new Error('Unauthorized access to transaction');
    }

    if (transaction.status !== 'success') {
      throw new Error('Invoice only available for successful transactions');
    }

    // Check if invoice already exists
    if (transaction.invoiceUrl) {
      // Redirect to existing invoice
      redirect(transaction.invoiceUrl);
      return;
    }

    // If we have a Stripe payment intent, try to get the invoice from Stripe
    if (transaction.stripePaymentIntentId) {
      try {
        const paymentIntent = await stripe.paymentIntents.retrieve(transaction.stripePaymentIntentId);
        
        if (paymentIntent.invoice) {
          const invoice = await stripe.invoices.retrieve(paymentIntent.invoice as string);
          
          if (invoice.invoice_pdf) {
            // Update transaction with invoice URL
            await adminDB.collection('transactions').doc(transactionId).update({
              invoiceUrl: invoice.invoice_pdf,
              updatedAt: new Date(),
            });

            redirect(invoice.invoice_pdf);
            return;
          }
        }
      } catch (stripeError) {
        console.log('Could not retrieve Stripe invoice, generating custom invoice');
      }
    }

    // Generate custom invoice PDF (you can use libraries like jsPDF, PDFKit, or Puppeteer)
    const invoiceData = await generateCustomInvoice(transaction, user);
    
    // Save invoice to Firebase Storage or return the PDF
    const invoiceUrl = await saveInvoiceToStorage(invoiceData, transactionId);

    // Update transaction with invoice URL
    await adminDB.collection('transactions').doc(transactionId).update({
      invoiceUrl: invoiceUrl,
      updatedAt: new Date(),
    });

    // Log the invoice generation
    await adminDB.collection('payment_logs').add({
      userId: userId,
      transactionId: transactionId,
      action: 'invoice_generated',
      invoiceUrl: invoiceUrl,
      timestamp: new Date(),
    });

    redirect(invoiceUrl);

  } catch (error) {
    console.error('Error downloading invoice:', error);
    
    // Log the error
    await adminDB.collection('payment_logs').add({
      userId: data.userId,
      transactionId: data.transactionId,
      action: 'invoice_download_error',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date(),
    });

    throw new Error(error instanceof Error ? error.message : 'Failed to download invoice');
  }
}

/**
 * Generates custom invoice PDF (simplified version)
 * You can enhance this with proper PDF generation libraries
 */
async function generateCustomInvoice(transaction: Transaction, user: any): Promise<Buffer> {
  // For now, return a simple text-based invoice
  // In production, use libraries like jsPDF, PDFKit, or Puppeteer
  
  const invoiceText = `
INVOICE

Invoice #: ${transaction.id}
Date: ${transaction.createdAt.toDateString()}

Bill To:
${user.email}

Description: ${transaction.courseName || transaction.subscriptionType}
Amount: ${new Intl.NumberFormat('en-US', { style: 'currency', currency: transaction.currency || 'USD' }).format(transaction.amount)}
Status: ${transaction.status.toUpperCase()}
Payment Method: ${transaction.gateway}

Thank you for your purchase!
  `;

  // Convert text to buffer (in production, generate actual PDF)
  return Buffer.from(invoiceText, 'utf-8');
}

/**
 * Saves invoice to Firebase Storage and returns download URL
 */
async function saveInvoiceToStorage(invoiceData: Buffer, transactionId: string): Promise<string> {
  // This is a simplified version. In production, implement Firebase Storage upload
  // For now, return a placeholder URL
  
  // Example Firebase Storage implementation:
  /*
  import { getStorage } from 'firebase-admin/storage';
  
  const bucket = getStorage().bucket();
  const fileName = `invoices/${transactionId}_invoice.pdf`;
  const file = bucket.file(fileName);
  
  await file.save(invoiceData, {
    metadata: {
      contentType: 'application/pdf',
    },
  });
  
  const [url] = await file.getSignedUrl({
    action: 'read',
    expires: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  });
  
  return url;
  */
  
  // Placeholder return - implement actual storage logic
  return `https://your-app.com/invoices/${transactionId}.pdf`;
}

/**
 * Webhook handler for Stripe payment events
 * Call this from your webhook endpoint
 */
async function handlePaymentWebhook(event: Stripe.Event) {
  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await updateTransactionStatus(
          paymentIntent.metadata.transactionId, 
          'success',
          paymentIntent
        );
        break;

      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object as Stripe.PaymentIntent;
        await updateTransactionStatus(
          failedPayment.metadata.transactionId, 
          'failed',
          failedPayment
        );
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  } catch (error) {
    console.error('Webhook handler error:', error);
    throw error;
  }
}

/**
 * Updates transaction status based on payment events
 */
async function updateTransactionStatus(
  transactionId: string, 
  status: 'success' | 'failed',
  paymentIntent: Stripe.PaymentIntent
) {
  try {
    const updateData: Partial<Transaction> = {
      status,
      updatedAt: new Date(),
      metadata: {
        stripePaymentIntentId: paymentIntent.id,
        lastUpdated: new Date().toISOString(),
      }
    };

    if (status === 'success') {
      updateData.paymentMethod = paymentIntent.payment_method_types[0] || 'card';
      updateData.gateway = 'stripe';
    }

    await adminDB.collection('transactions').doc(transactionId).update(updateData);

    // Log the status update
    await adminDB.collection('payment_logs').add({
      transactionId,
      userId: paymentIntent.metadata.userId,
      action: `payment_${status}`,
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount / 100, // Convert from cents
      timestamp: new Date(),
    });

  } catch (error) {
    console.error('Error updating transaction status:', error);
    throw error;
  }
}
export {updateTransactionStatus,handlePaymentWebhook,}
