// hooks/transactions.ts
import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  doc,
  getDoc,
  getDocs,
  Timestamp 
} from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig'; // Your Firebase client config

// Transaction interface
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
  metadata?: Record<string, any>;
}

// Hook for getting user transactions
export function useGetTransactions(userId: string) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setTransactions([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    // Create query for user transactions
    const transactionsQuery = query(
      collection(db, 'transactions'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    // Set up real-time listener
    const unsubscribe = onSnapshot(
      transactionsQuery,
      (querySnapshot) => {
        try {
          const transactionsList: Transaction[] = [];
          
          querySnapshot.forEach((doc) => {
            const data = doc.data();
            
            // Convert Firestore timestamps to Date objects
            const transaction: Transaction = {
              id: doc.id,
              ...data,
              createdAt: data.createdAt instanceof Timestamp 
                ? data.createdAt.toDate() 
                : new Date(data.createdAt),
              updatedAt: data.updatedAt instanceof Timestamp 
                ? data.updatedAt.toDate() 
                : new Date(data.updatedAt),
              nextBilling: data.nextBilling instanceof Timestamp 
                ? data.nextBilling.toDate() 
                : data.nextBilling ? new Date(data.nextBilling) : undefined,
            } as Transaction;

            transactionsList.push(transaction);
          });

          setTransactions(transactionsList);
          setIsLoading(false);
        } catch (err) {
          console.error('Error processing transactions:', err);
          setError('Failed to load transactions');
          setIsLoading(false);
        }
      },
      (err) => {
        console.error('Error fetching transactions:', err);
        setError('Failed to fetch transactions');
        setIsLoading(false);
      }
    );

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [userId]);

  // Function to refetch transactions
  const refetch = () => {
    if (userId) {
      setIsLoading(true);
      setError(null);
      // The real-time listener will automatically update the data
    }
  };

  return {
    transactions,
    isLoading,
    error,
    refetch
  };
}

// Hook for getting a single transaction
export function useGetTransaction(transactionId: string) {
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!transactionId) {
      setTransaction(null);
      setIsLoading(false);
      return;
    }

    const fetchTransaction = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const transactionDoc = await getDoc(doc(db, 'transactions', transactionId));
        
        if (transactionDoc.exists()) {
          const data = transactionDoc.data();
          
          const transaction: Transaction = {
            id: transactionDoc.id,
            ...data,
            createdAt: data.createdAt instanceof Timestamp 
              ? data.createdAt.toDate() 
              : new Date(data.createdAt),
            updatedAt: data.updatedAt instanceof Timestamp 
              ? data.updatedAt.toDate() 
              : new Date(data.updatedAt),
            nextBilling: data.nextBilling instanceof Timestamp 
              ? data.nextBilling.toDate() 
              : data.nextBilling ? new Date(data.nextBilling) : undefined,
          } as Transaction;

          setTransaction(transaction);
        } else {
          setError('Transaction not found');
          setTransaction(null);
        }
      } catch (err) {
        console.error('Error fetching transaction:', err);
        setError('Failed to fetch transaction');
        setTransaction(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTransaction();
  }, [transactionId]);

  return {
    transaction,
    isLoading,
    error
  };
}

// Hook for getting transaction statistics
export function useTransactionStats(userId: string) {
  const [stats, setStats] = useState({
    totalSpent: 0,
    totalTransactions: 0,
    successfulTransactions: 0,
    pendingTransactions: 0,
    failedTransactions: 0,
    activeSubscriptions: 0,
    activeCourses: 0
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    const calculateStats = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const transactionsQuery = query(
          collection(db, 'transactions'),
          where('userId', '==', userId)
        );

        const querySnapshot = await getDocs(transactionsQuery);
        
        let totalSpent = 0;
        let totalTransactions = 0;
        let successfulTransactions = 0;
        let pendingTransactions = 0;
        let failedTransactions = 0;
        let activeSubscriptions = 0;
        let activeCourses = 0;

        querySnapshot.forEach((doc) => {
          const transaction = doc.data() as Transaction;
          totalTransactions++;

          switch (transaction.status) {
            case 'success':
              successfulTransactions++;
              totalSpent += transaction.amount;
              
              if (transaction.type === 'subscription') {
                activeSubscriptions++;
              } else if (transaction.type === 'purchase') {
                activeCourses++;
              }
              break;
            case 'pending':
              pendingTransactions++;
              break;
            case 'failed':
              failedTransactions++;
              break;
          }
        });

        setStats({
          totalSpent,
          totalTransactions,
          successfulTransactions,
          pendingTransactions,
          failedTransactions,
          activeSubscriptions,
          activeCourses
        });
      } catch (err) {
        console.error('Error calculating stats:', err);
        setError('Failed to calculate statistics');
      } finally {
        setIsLoading(false);
      }
    };

    calculateStats();
  }, [userId]);

  return {
    stats,
    isLoading,
    error
  };
}

// Helper function to format currency
export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase()
  }).format(amount);
};

// Helper function to format date
export const formatTransactionDate = (date: Date | string): string => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(date));
};


// hooks/useTransactions.ts
// import { useState, useEffect, useCallback } from 'react';
// import { 
//   getTransactions, 
//   createStripePaymentIntent, 
//   createTransaction 
// } from '@/actions/transactions';
// import { ITransaction } from '@/types/course';
//
// export function useGetTransactions(userId: string) {
//   const [transactions, setTransactions] = useState<ITransaction[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//
//   const fetchTransactions = useCallback(async () => {
//     if (!userId) return;
//     
//     setLoading(true);
//     setError(null);
//     
//     try {
//       const data = await getTransactions(userId);
//       setTransactions(data);
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'Failed to fetch transactions');
//     } finally {
//       setLoading(false);
//     }
//   }, [userId]);
//
//   useEffect(() => {
//     fetchTransactions();
//   }, [fetchTransactions]);
//
//   return {
//     transactions,
//     loading,
//     error,
//     refetch: fetchTransactions,
//   };
// }
//
// export function useCreatePaymentIntent() {
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//
//   const createPaymentIntent = useCallback(async (
//     amount: number,
//     paymentMethodId?: string,
//     savePaymentMethod?: boolean
//   ) => {
//     setLoading(true);
//     setError(null);
//
//     try {
//       const result = await createStripePaymentIntent(amount, paymentMethodId, savePaymentMethod);
//       return result;
//     } catch (err) {
//       const errorMessage = err instanceof Error ? err.message : 'Failed to create payment intent';
//       setError(errorMessage);
//       throw new Error(errorMessage);
//     } finally {
//       setLoading(false);
//     }
//   }, []);
//
//   return {
//     createPaymentIntent,
//     loading,
//     error,
//   };
// }
//
// export function useCreateTransaction() {
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//
//   const mutateTransaction = useCallback(async (
//     transactionData: Omit<ITransaction, 'transactionId'> & { transactionId?: string }
//   ) => {
//     setLoading(true);
//     setError(null);
//
//     try {
//       const result = await createTransaction(transactionData);
//       return result;
//     } catch (err) {
//       const errorMessage = err instanceof Error ? err.message : 'Failed to create transaction';
//       setError(errorMessage);
//       throw new Error(errorMessage);
//     } finally {
//       setLoading(false);
//     }
//   }, []);
//
//   return {
//     mutateTransaction,
//     loading,
//     error,
//   };
// }
