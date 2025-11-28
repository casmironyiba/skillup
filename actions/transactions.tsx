// actions/transactionActions.ts
'use server'

import { 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  orderBy,
  Timestamp 
} from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig';
import { stripe } from '@/actions/billing-actions';
import { ITransaction } from '@/types/course';

export async function getTransactions(userId: string): Promise<ITransaction[]> {
  try {
    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', userId),
      orderBy('dateTime', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const transactions: ITransaction[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      transactions.push(data as ITransaction);
    });
    
    return transactions;
  } catch (error) {
    console.error('Error fetching transactions:', error);
    throw new Error('Failed to fetch transactions');
  }
}

export async function createStripePaymentIntent(
  amount: number,
  paymentMethodId?: string,
  savePaymentMethod?: boolean
): Promise<{ clientSecret: string }> {
  try {
    const paymentIntentData: any = {
      amount, // Already in cents based on your interface
      currency: 'usd',
      automatic_payment_methods: {
        enabled: true,
      },
    };

    // If payment method is provided, attach it
    if (paymentMethodId) {
      paymentIntentData.payment_method = paymentMethodId;
      paymentIntentData.confirm = true;
    }

    // Setup future usage if saving payment method
    if (savePaymentMethod) {
      paymentIntentData.setup_future_usage = 'off_session';
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

    return { clientSecret: paymentIntent.client_secret! };
  } catch (error) {
    console.error('Error creating payment intent:', error);
    throw new Error('Failed to create payment intent');
  }
}

export async function createTransaction(
  transactionData: Omit<ITransaction, 'transactionId'> & { transactionId?: string }
): Promise<ITransaction> {
  try {
    // Generate transaction ID if not provided
    const transactionId = transactionData.transactionId || `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const transaction: ITransaction = {
      ...transactionData,
      transactionId,
      dateTime: transactionData.dateTime || new Date().toISOString(),
      paymentProvider: 'stripe',
      status: transactionData.status || 'pending',
    };
    
    // Use transactionId as document ID for easier retrieval
    await addDoc(collection(db, 'transactions'), transaction);
    
    return transaction;
  } catch (error) {
    console.error('Error creating transaction:', error);
    throw new Error('Failed to create transaction');
  }
}

