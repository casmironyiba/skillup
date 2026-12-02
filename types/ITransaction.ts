interface ITransaction {
  id?: string;
  userId?: string;
  userType?: 'student' | 'instructor' | 'admin';
  amount?: number;
  currency?: string;
  status?: 'pending' | 'success' | 'failed';
  type?: 'purchase' | 'subscription' | 'payout';
  courseId?: string;
  courseName?: string;
  subscriptionType?: string;
  instructor?: string;
  paymentMethod?: string;
  paymentProvider: 'stripe'
  gateway?: string;
  createdAt?: Date;
  invoiceUrl?: string;
  paymentIntentId?: string;
  nextBilling?: Date;
  description?: string;
}

