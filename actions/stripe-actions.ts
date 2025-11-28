'use server';

import Stripe from "stripe";
import { getCourseByIdServer } from '@/lib/firebase-services/courses';
import { IChapter, ICheckoutSessionData, ICourse, ISection, ITransaction, IUserCourseProgress } from '@/types/course';
import { db } from "@/lib/firebase-services/firebaseConfig";
import {
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  setDoc,
  collection, 
  query, 
  where, 
  getDocs,
  runTransaction // Import runTransaction for atomic operations
} from "firebase/firestore";
import { IUser } from "@/types/user";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-07-30.basil",
});

async function createCheckoutSession(data: ICheckoutSessionData) {
  try {
    const course = await getCourseByIdServer(data.courseId);

    if (!course) {
      throw new Error('Course not found');
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: course.title,
              description: course.description,
              images: course.image ? [course.image] : [],
            },
            unit_amount: Math.round(course.price as any * 100),
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: data.successUrl,
      cancel_url: data.cancelUrl,
      metadata: {
        courseId: data.courseId,
        userId: data.userId,
      },
      customer_email: undefined,
      billing_address_collection: 'auto',
    });

    return { sessionId: session.id, url: session.url };
  } catch (error) {
    console.error('Error creating checkout session:', error);
    throw new Error('Failed to create checkout session');
  }
}

async function retrieveSession(sessionId: string) {
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return {
      status: session.payment_status,
      customerDetails: session.customer_details,
      metadata: session.metadata,
      amountTotal: session.amount_total,
    };
  } catch (error) {
    console.error('Error retrieving session:', error);
    throw new Error('Failed to retrieve session');
  }
}

async function createStripePaymentIntentMutation(amount?: number) {
  if (!amount || amount <= 0) {
    amount = 50;
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: "never",
      },
    });

    return {
      message: "",
      data: {
        clientSecret: paymentIntent.client_secret,
      },
    };
  } catch (error) {
    console.error("Error creating Stripe Payment Intent:", error);
    throw new Error("Error creating Stripe payment intent");
  }
}

interface ICreateTransactionInput {
  userId: string;
  courseId: string;
  transactionId: string;
  amount: number;
  paymentProvider: "stripe";
}

async function createTransactionMutation({
  userId,
  courseId,
  transactionId,
  amount,
  paymentProvider,
}: ICreateTransactionInput) {
  try {
    // Validation
    if (!userId?.trim()) throw new Error("User ID is required");
    if (!courseId?.trim()) throw new Error("Course ID is required");
    if (!transactionId?.trim()) throw new Error("Transaction ID is required");
    if (!amount || amount <= 0) throw new Error("Amount must be greater than 0");

    console.log(`Starting transaction for user: ${userId}, course: ${courseId}`);

    // Use Firestore transaction for atomic operations
    const result = await runTransaction(db, async (transaction) => {
      // Fetch course
      const courseRef = doc(db, "courses", courseId);
      const courseSnap = await transaction.get(courseRef);
      if (!courseSnap.exists()) {
        throw new Error(`Course with ID ${courseId} not found`);
      }

      const courseData = courseSnap.data() as ICourse;
      if (!Array.isArray(courseData.chapters)) courseData.chapters = [];

      // Fetch user
      const userRef = doc(db, "users", userId);
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists()) {
        throw new Error("User not found");
      }

      const userData = userSnap.data() as IUser;
      
      // Ensure coursesEnrolled is an array
      const currentEnrolledCourses = Array.isArray(userData.coursesEnrolled) 
        ? userData.coursesEnrolled 
        : [];

      console.log('Current enrolled courses:', currentEnrolledCourses);

      // Check if user already has this course
      if (currentEnrolledCourses.includes(courseId)) {
        throw new Error("You have already purchased this course");
      }

      // Check if transaction already exists
      const existingTransactionRef = doc(db, "transactions", transactionId);
      const existingTransactionSnap = await transaction.get(existingTransactionRef);
      if (existingTransactionSnap.exists()) {
        throw new Error("Transaction already processed");
      }

      // Create transaction record
      const newTransaction: ITransaction = {
        userId,
        courseId,
        transactionId,
        dateTime: new Date().toISOString(),
        amount,
        paymentProvider,
        status: "completed",
      };
      transaction.set(existingTransactionRef, newTransaction);

      // Initialize course progress
      const progressDocId = `${userId}_${courseId}`;
      const progressRef = doc(db, "courseProgress", progressDocId);
      
      const initialProgress: IUserCourseProgress = {
        userId,
        courseId,
        enrollmentDate: new Date().toISOString(),
        overallProgress: 0,
        chapters: courseData.chapters.map((chapter: IChapter) => ({
          chapterId: chapter.id,
          completed: false,
          sections: chapter.sections?.map((section: ISection) => ({
            sectionId: section.id,
            completed: false,
          })) || [],
        })),
        lastAccessedTimestamp: new Date().toISOString(),
      };
      transaction.set(progressRef, initialProgress);

      // Update course enrollment count
      const currentStudents = courseData.students || 0;
      transaction.update(courseRef, {
        students: currentStudents + 1,
      });
      
      // Add enrollment record if enrollments array exists
      if (Array.isArray(courseData.enrollments)) {
        transaction.update(courseRef, {
          enrollments: arrayUnion({ userId }),
        });
      }

      // Update user document - THIS IS THE CRITICAL PART
      const userUpdateData: any = {
        coursesEnrolled: [...currentEnrolledCourses, courseId], // Explicit array update
      };

      // Update course progress tracking
      if (userData.courseProgress) {
        userUpdateData[`courseProgress.${courseId}`] = 0;
      } else {
        userUpdateData.courseProgress = { [courseId]: 0 };
      }

      transaction.update(userRef, userUpdateData);

      console.log('Transaction completed successfully');
      console.log('Updated coursesEnrolled to:', [...currentEnrolledCourses, courseId]);

      return { transaction: newTransaction, courseProgress: initialProgress };
    });

    return {
      message: "Purchased course successfully",
      data: result,
    };

  } catch (error) {
    console.error("Detailed error in createTransactionMutation:", error);
    
    // Re-throw with original message if it's a business logic error
    if (error instanceof Error && 
        (error.message.includes("already purchased") || 
         error.message.includes("already processed"))) {
      return {
        message: error.message,
        data: null,
      };
    }
    
    throw new Error(
      `Error creating transaction and enrollment: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

export { 
  createTransactionMutation, 
  createStripePaymentIntentMutation, 
  createCheckoutSession, 
  retrieveSession 
};
// 'use server';
//
// import Stripe from "stripe";
// import { getCourseByIdServer } from '@/lib/firebase-services/courses';
// import { IChapter, ICheckoutSessionData, ICourse, ISection, ITransaction, IUserCourseProgress } from '@/types/course';
// // import { CheckoutSessionData } from '@/types/strip';
// import { db } from "@/lib/firebase-services/firebaseConfig"; // Your Firestore instance
// import {
//   doc,
//   getDoc,
//   updateDoc,
//   arrayUnion,
//   setDoc,
//   collection, query, where, getDocs
// } from "firebase/firestore";
// import { IUser } from "@/types/user";
//
//
//
// const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
//   apiVersion: "2025-07-30.basil",
// });
//
// async function createCheckoutSession(data: ICheckoutSessionData) {
//   try {
//     // Fetch course details from Firebase
//     const course = await getCourseByIdServer(data.courseId);
//
//     if (!course) {
//       throw new Error('Course not found');
//     }
//
//     const session = await stripe.checkout.sessions.create({
//       payment_method_types: ['card'],
//       line_items: [
//         {
//           price_data: {
//             currency: 'usd',
//             product_data: {
//               name: course.title,
//               description: course.description,
//               images: course.image ? [course.image] : [],
//             },
//             unit_amount: Math.round(course.price as any * 100), // Stripe expects cents
//           },
//           quantity: 1,
//         },
//       ],
//       mode: 'payment',
//       success_url: data.successUrl,
//       cancel_url: data.cancelUrl,
//       metadata: {
//         courseId: data.courseId,
//         userId: data.userId,
//       },
//       customer_email: undefined, // Let Stripe handle this
//       billing_address_collection: 'auto',
//     });
//
//     return { sessionId: session.id, url: session.url };
//   } catch (error) {
//     console.error('Error creating checkout session:', error);
//     throw new Error('Failed to create checkout session');
//   }
// }
//
// async function retrieveSession(sessionId: string) {
//   try {
//     const session = await stripe.checkout.sessions.retrieve(sessionId);
//     return {
//       status: session.payment_status,
//       customerDetails: session.customer_details,
//       metadata: session.metadata,
//       amountTotal: session.amount_total,
//     };
//   } catch (error) {
//     console.error('Error retrieving session:', error);
//     throw new Error('Failed to retrieve session');
//   }
// }
//
// async function createStripePaymentIntentMutation(amount?: number) {
//   // Default to 50 if invalid or not provided
//   if (!amount || amount <= 0) {
//     amount = 50;
//   }
//
//   try {
//     const paymentIntent = await stripe.paymentIntents.create({
//       amount,
//       currency: "usd",
//       automatic_payment_methods: {
//         enabled: true,
//         allow_redirects: "never",
//       },
//     });
//
//     return {
//       message: "",
//       data: {
//         clientSecret: paymentIntent.client_secret,
//       },
//     };
//   } catch (error) {
//     console.error("Error creating Stripe Payment Intent:", error);
//     throw new Error("Error creating Stripe payment intent");
//   }
// }
//
// interface ICreateTransactionInput {
//   userId: string;
//   courseId: string;
//   transactionId: string;
//   amount: number;
//   paymentProvider: "stripe";
// }
//
// async function createTransactionMutation({
//   userId,
//   courseId,
//   transactionId,
//   amount,
//   paymentProvider,
// }: ICreateTransactionInput) {
//   try {
//     // --- Validate ---
//     if (!userId?.trim()) throw new Error("User ID is required");
//     if (!courseId?.trim()) throw new Error("Course ID is required");
//     if (!transactionId?.trim()) throw new Error("Transaction ID is required");
//     if (!amount || amount <= 0) throw new Error("Amount must be greater than 0");
//
//     // --- Fetch course ---
//     const courseRef = doc(db, "courses", courseId);
//     const courseSnap = await getDoc(courseRef);
//     if (!courseSnap.exists()) throw new Error(`Course with ID ${courseId} not found`);
//
//     const courseData = courseSnap.data() as ICourse;
//     if (!Array.isArray(courseData.chapters)) courseData.chapters = [];
//
//     // --- Fetch user ---
//     const userRef = doc(db, "users", userId);
//     const userSnap = await getDoc(userRef);
//     if (!userSnap.exists()) throw new Error("User not found");
//
//     const userData = userSnap.data() as IUser;
//
//     // 🚫 Check if user already has this course
//     if (userData.coursesEnrolled?.includes(courseId)) {
//       return {
//         message: "You have already purchased this course",
//         data: null,
//       };
//     }
//
//     // 🚫 Check if a completed transaction already exists for this user + course
//     const txQuery = query(
//       collection(db, "transactions"),
//       where("userId", "==", userId),
//       where("courseId", "==", courseId),
//       where("status", "==", "completed")
//     );
//     const txSnapshot = await getDocs(txQuery);
//     if (!txSnapshot.empty) {
//       return {
//         message: "You have already purchased this course",
//         data: null,
//       };
//     }
//
//     // --- Check if this transaction ID already exists (idempotency)
//     const existingTransactionRef = doc(db, "transactions", transactionId);
//     const existingTransactionSnap = await getDoc(existingTransactionRef);
//     if (existingTransactionSnap.exists()) {
//       return {
//         message: "Transaction already processed",
//         data: { transaction: existingTransactionSnap.data(), courseProgress: null },
//       };
//     }
//
//     // --- Create transaction record ---
//     const newTransaction: ITransaction = {
//       userId,
//       courseId,
//       transactionId,
//       dateTime: new Date().toISOString(),
//       amount,
//       paymentProvider,
//       status: "completed",
//     };
//     await setDoc(existingTransactionRef, newTransaction);
//
//     // --- Initialize course progress ---
//     const progressDocId = `${userId}_${courseId}`;
//     const progressRef = doc(db, "courseProgress", progressDocId);
//     const progressSnap = await getDoc(progressRef);
//
//     let initialProgress: IUserCourseProgress;
//     if (progressSnap.exists()) {
//       initialProgress = progressSnap.data() as IUserCourseProgress;
//     } else {
//       initialProgress = {
//         userId,
//         courseId,
//         enrollmentDate: new Date().toISOString(),
//         overallProgress: 0,
//         chapters: courseData.chapters.map((chapter: IChapter) => ({
//           chapterId: chapter.id,
//           completed: false,
//           sections:
//             chapter.sections?.map((section: ISection) => ({
//               sectionId: section.id,
//               completed: false,
//             })) || [],
//         })),
//         lastAccessedTimestamp: new Date().toISOString(),
//       };
//       await setDoc(progressRef, initialProgress);
//     }
//
//     // --- Update course enrollment ---
//     try {
//       await updateDoc(courseRef, {
//         enrollments: arrayUnion({ userId }),
//         students: (courseData.students || 0) + 1,
//       });
//     } catch (err) {
//       console.error("Error updating course enrollment:", err);
//     }
//
//     // --- Update user enrollment ---
//     try {
//       await updateDoc(userRef, {
//         coursesEnrolled: arrayUnion(courseId),
//         [`courseProgress.${courseId}`]: 0,
//       });
//     } catch (err) {
//       console.error("Error updating user document:", err);
//     }
//
//     return {
//       message: "Purchased course successfully",
//       data: { transaction: newTransaction, courseProgress: initialProgress },
//     };
//   } catch (error) {
//     console.error("Detailed error in createTransactionMutation:", error);
//     throw new Error(
//       `Error creating transaction and enrollment: ${
//         error instanceof Error ? error.message : "Unknown error"
//       }`
//     );
//   }
// }
//
//
// export { createTransactionMutation, createStripePaymentIntentMutation, createCheckoutSession, retrieveSession }
