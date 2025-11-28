'use client';

import React, { useState, useEffect } from 'react';
import { 
  DollarSign, TrendingUp, Users, Award, Clock, ArrowUpRight,
  Eye, Download, Plus, RefreshCw, Bell, Settings, Wallet,
  BarChart3, PieChart, Calendar, Filter, Search, BookOpen,
  CheckCircle, XCircle, AlertCircle, ExternalLink, CreditCard,
  Building, Globe, Package, Star, Target, Zap
} from 'lucide-react';

// Types
interface Transaction {
  id: string;
  userId: string;
  role: 'student' | 'instructor' | 'admin';
  amount: number;
  currency: string;
  status: 'pending' | 'success' | 'failed';
  type: 'purchase' | 'subscription' | 'payout';
  courseId?: string;
  courseName?: string;
  instructor?: string;
  paymentMethod: string;
  gateway: string;
  createdAt: Date;
  description?: string;
}

interface Payout {
  id: string;
  instructorId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed';
  method: 'stripe_connect' | 'paystack_transfer' | 'paypal_payouts';
  requestedAt: Date;
  processedAt?: Date;
  courseSales?: CourseSale[];
  description?: string;
}

interface CourseSale {
  courseId: string;
  courseName: string;
  sales: number;
  revenue: number;
}

interface Course {
  id: string;
  title: string;
  price: number;
  students: number;
  revenue: number;
  instructor: string;
  rating?: number;
  enrollments30d?: number;
}

interface InstructorStats {
  totalEarnings: number;
  pendingPayouts: number;
  totalStudents: number;
  averageRating: number;
  monthlyRevenue: number;
  totalCourses: number;
}

interface PayoutRequestData {
  instructorId: string;
  amount: number;
  method: string;
}

// Custom hooks
import { useGetTransactions } from '@/hooks/transactions';
import { usePayouts } from '@/hooks/usePayouts';
import { useGetCoursesQuery} from '@/hooks/course';
import { useAuth } from '@/context/AuthContext';

// Server actions
import { createPayoutRequest, downloadPayoutReceipt } from '@/actions/billing-actions';

const InstructorBilling: React.FC = () => {
  const { user } = useAuth();
  const { transactions, isLoading, refetch: refetchTransactions } = useGetTransactions(user?.uid as string);
  const { payouts, loading: payoutsLoading, refetch: refetchPayouts } = usePayouts(user?.uid);
  const { courses, isLoading: coursesLoading } = useGetCoursesQuery(user?.uid);
  
  const [activeTab, setActiveTab] = useState<'overview' | 'payouts' | 'analytics' | 'courses'>('overview');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('30d');
  const [showPayoutModal, setShowPayoutModal] = useState<boolean>(false);
  const [selectedPayout, setSelectedPayout] = useState<Payout | null>(null);
  const [payoutAmount, setPayoutAmount] = useState<string>('');
  const [payoutMethod, setPayoutMethod] = useState<string>('stripe_connect');
  const [isRequestingPayout, setIsRequestingPayout] = useState<boolean>(false);

  // Calculate instructor statistics
  const calculateStats = (): InstructorStats => {
    const successfulTransactions = transactions?.filter(t => t.status === 'success') || [];
    const pendingTransactions = transactions?.filter(t => t.status === 'pending') || [];
    
    return {
      totalEarnings: successfulTransactions.reduce((sum, t) => sum + t.amount, 0),
      pendingPayouts: pendingTransactions.reduce((sum, t) => sum + t.amount, 0),
      totalStudents: courses?.reduce((sum, c) => sum + c.students, 0) || 0,
      averageRating: courses?.reduce((sum, c) => sum + (c.rating || 0), 0) / (courses?.length || 1) || 0,
      monthlyRevenue: successfulTransactions
        .filter(t => {
          const transactionDate = new Date(t.createdAt);
          const now = new Date();
          return (now.getTime() - transactionDate.getTime()) <= 30 * 24 * 60 * 60 * 1000;
        })
        .reduce((sum, t) => sum + t.amount, 0),
      totalCourses: courses?.length || 0
    };
  };

  const stats = calculateStats();

  const handlePayoutRequest = async (): Promise<void> => {
    try {
      setIsRequestingPayout(true);
      const payoutData: PayoutRequestData = {
        instructorId: user?.uid || '',
        amount: parseFloat(payoutAmount),
        method: payoutMethod
      };
      await createPayoutRequest(payoutData);
      setShowPayoutModal(false);
      setPayoutAmount('');
      refetchPayouts();
    } catch (error) {
      console.error('Payout request failed:', error);
    } finally {
      setIsRequestingPayout(false);
    }
  };

  const handleDownloadReceipt = async (payoutId: string): Promise<void> => {
    try {
      await downloadPayoutReceipt({ payoutId, instructorId: user?.uid || '' });
    } catch (error) {
      console.error('Receipt download failed:', error);
    }
  };

  const formatCurrency = (amount: number, currency: string = 'USD'): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const formatDate = (date: Date | string): string => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date));
  };

  const getStatusIcon = (status: Transaction['status'] | Payout['status']) => {
    switch (status) {
      case 'success':
      case 'paid': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'pending': return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'failed': return <XCircle className="w-5 h-5 text-red-500" />;
      default: return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: Transaction['status'] | Payout['status']): string => {
    const baseClasses = "px-3 py-1 rounded-full text-sm font-medium";
    switch (status) {
      case 'success':
      case 'paid': return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'pending': return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400`;
      case 'failed': return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
      default: return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
    }
  };

  // Payout Request Modal
  const PayoutRequestModal: React.FC = () => {
    if (!showPayoutModal) return null;

    const availableBalance = stats.pendingPayouts;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Request Payout</h3>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Withdraw your earnings to your preferred method</p>
          </div>
          
          <div className="p-6 space-y-6">
            <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 p-4 rounded-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Available Balance</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {formatCurrency(availableBalance)}
                  </p>
                </div>
                <Wallet className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Payout Method
              </label>
              <select 
                value={payoutMethod}
                onChange={(e) => setPayoutMethod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              >
                <option value="stripe_connect">Stripe Connect</option>
                <option value="paypal_payouts">PayPal Payouts</option>
                <option value="paystack_transfer">Paystack Transfer</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Amount to Withdraw
              </label>
              <input 
                type="number" 
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                placeholder={availableBalance.toString()}
                max={availableBalance}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
              <button 
                onClick={() => setPayoutAmount(availableBalance.toString())}
                className="text-blue-600 dark:text-blue-400 text-sm mt-1 hover:underline"
              >
                Withdraw full amount
              </button>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-blue-700 dark:text-blue-300">
                  <p className="font-medium mb-1">Processing Information</p>
                  <ul className="space-y-1 text-xs">
                    <li>• Stripe Connect: 1-2 business days</li>
                    <li>• PayPal Payouts: 1-3 business days</li>
                    <li>• Paystack Transfer: 2-5 business days</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
          
          <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3">
            <button 
              onClick={() => setShowPayoutModal(false)}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={handlePayoutRequest}
              disabled={isRequestingPayout || !payoutAmount || parseFloat(payoutAmount) > availableBalance}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
            >
              {isRequestingPayout ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                'Request Payout'
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Overview Tab Component
  const OverviewTab: React.FC = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Total Earnings</p>
              <p className="text-2xl font-bold">{formatCurrency(stats.totalEarnings)}</p>
            </div>
            <div className="p-3 bg-green-400/20 rounded-xl">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 mr-1" />
            <span className="text-green-100 font-medium">+23.4%</span>
            <span className="text-green-200 ml-1">this month</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm font-medium">Pending Payouts</p>
              <p className="text-2xl font-bold">{formatCurrency(stats.pendingPayouts)}</p>
            </div>
            <div className="p-3 bg-yellow-400/20 rounded-xl">
              <Clock className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <Wallet className="w-4 h-4 mr-1" />
            <span className="text-yellow-100 font-medium">Ready to withdraw</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Students</p>
              <p className="text-2xl font-bold">{stats.totalStudents.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-blue-400/20 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <Target className="w-4 h-4 mr-1" />
            <span className="text-blue-100 font-medium">Across {stats.totalCourses} courses</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Course Rating</p>
              <p className="text-2xl font-bold">{stats.averageRating.toFixed(1)}</p>
            </div>
            <div className="p-3 bg-purple-400/20 rounded-xl">
              <Award className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <Star className="w-4 h-4 mr-1" />
            <span className="text-purple-100 font-medium">Excellent feedback</span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Ready to withdraw earnings?</h3>
              <p className="text-blue-100 mt-1">You have {formatCurrency(stats.pendingPayouts)} available</p>
            </div>
            <button 
              onClick={() => setShowPayoutModal(true)}
              className="bg-white text-blue-600 px-6 py-3 rounded-lg font-medium hover:bg-blue-50 transition-colors flex items-center"
            >
              <ArrowUpRight className="w-4 h-4 mr-2" />
              Request Payout
            </button>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-600 to-teal-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Monthly Revenue</h3>
              <p className="text-green-100 mt-1">{formatCurrency(stats.monthlyRevenue)} this month</p>
            </div>
            <button className="bg-white text-green-600 px-6 py-3 rounded-lg font-medium hover:bg-green-50 transition-colors flex items-center">
              <BarChart3 className="w-4 h-4 mr-2" />
              View Analytics
            </button>
          </div>
        </div>
      </div>

      {/* Course Performance */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Course Performance</h2>
            <button 
              onClick={() => setActiveTab('courses')}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium flex items-center"
            >
              View All Courses
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </div>
        <div className="p-6">
          {coursesLoading ? (
            <div className="text-center py-8">
              <RefreshCw className="w-8 h-8 text-gray-400 animate-spin mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">Loading courses...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {courses?.slice(0, 3).map((course) => (
                <div key={course.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                      <BookOpen className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{course.title}</p>
                      <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                        <span>{course.students} students</span>
                        <span className="flex items-center">
                          <Star className="w-3 h-3 mr-1 text-yellow-500" />
                          {course.rating?.toFixed(1) || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(course.revenue)}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Total revenue</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // Payouts Tab Component
  const PayoutsTab: React.FC = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Payout History</h2>
        <button 
          onClick={() => setShowPayoutModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Request Payout
        </button>
      </div>

      {/* Payout Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">This Month</p>
              <p className="text-xl font-bold text-green-600 dark:text-green-400">
                {formatCurrency(stats.monthlyRevenue)}
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Pending Payouts</p>
              <p className="text-xl font-bold text-yellow-600 dark:text-yellow-400">
                {payouts?.filter(p => p.status === 'pending').length || 0}
              </p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600 dark:text-yellow-400" />
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Completed Payouts</p>
              <p className="text-xl font-bold text-blue-600 dark:text-blue-400">
                {payouts?.filter(p => p.status === 'paid').length || 0}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
      </div>

      {/* Payouts Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        {payoutsLoading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-gray-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">Loading payouts...</p>
          </div>
        ) : !payouts || payouts.length === 0 ? (
          <div className="p-12 text-center">
            <Wallet className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Payouts Yet</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">Start earning and request your first payout</p>
            <button 
              onClick={() => setShowPayoutModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
            >
              Request First Payout
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Payout Request
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Method
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {payouts.map((payout) => (
                  <tr key={payout.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-green-500 to-blue-600 rounded-lg flex items-center justify-center">
                          <ArrowUpRight className="w-5 h-5 text-white" />
                        </div>
                        <div className="ml-4">
                          <p className="font-medium text-gray-900 dark:text-white">
                            {payout.description || 'Course Sales Payout'}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            ID: {payout.id.slice(0, 8)}...
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {formatCurrency(payout.amount)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="capitalize text-gray-900 dark:text-white">
                        {payout.method.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={getStatusBadge(payout.status)}>
                        {payout.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <span className="text-gray-900 dark:text-white">
                          {formatDate(payout.requestedAt)}
                        </span>
                        {payout.processedAt && (
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            Processed: {formatDate(payout.processedAt)}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button 
                          onClick={() => setSelectedPayout(payout)}
                          className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {payout.status === 'paid' && (
                          <button 
                            onClick={() => handleDownloadReceipt(payout.id)}
                            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  // Analytics Tab Component
  const AnalyticsTab: React.FC = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Revenue Analytics</h2>
        <div className="flex items-center space-x-2">
          <select 
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="3m">Last 3 months</option>
            <option value="1y">Last year</option>
          </select>
        </div>
      </div>

      {/* Revenue Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
              <DollarSign className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-xs text-green-600 dark:text-green-400 font-medium">+12.3%</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Gross Revenue</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(stats.totalEarnings)}</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
              <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <span className="text-xs text-green-600 dark:text-green-400 font-medium">+8.7%</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Monthly Growth</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">23.4%</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
              <Users className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <span className="text-xs text-green-600 dark:text-green-400 font-medium">+156</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">New Students</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">1,247</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
              <Star className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <span className="text-xs text-green-600 dark:text-green-400 font-medium">+0.2</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Avg. Rating</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.averageRating.toFixed(1)}</p>
        </div>
      </div>

      {/* Charts Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Revenue Trend</h3>
          <div className="h-64 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-700 dark:to-gray-600 rounded-xl flex items-center justify-center">
            <div className="text-center">
              <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600 dark:text-gray-400">Revenue chart visualization</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Course Performance</h3>
          <div className="h-64 bg-gradient-to-r from-green-50 to-blue-50 dark:from-gray-700 dark:to-gray-600 rounded-xl flex items-center justify-center">
            <div className="text-center">
              <PieChart className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600 dark:text-gray-400">Course performance chart</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Courses Tab Component
  const CoursesTab: React.FC = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">My Courses</h2>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center">
          <Plus className="w-4 h-4 mr-2" />
          Create Course
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {coursesLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 animate-pulse">
              <div className="w-full h-32 bg-gray-200 dark:bg-gray-700 rounded-lg mb-4"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
              <div className="flex justify-between">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
              </div>
            </div>
          ))
        ) : (
          courses?.map((course) => (
            <div key={course.id} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow">
              <div className="h-32 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center">
                <BookOpen className="w-12 h-12 text-white" />
              </div>
              
              <div className="p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                  {course.title}
                </h3>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <span className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                      <Star className="w-3 h-3 mr-1 text-yellow-500" />
                      {course.rating?.toFixed(1) || 'N/A'}
                    </span>
                    <span className="text-gray-400">•</span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {course.students} students
                    </span>
                  </div>
                  <span className="text-lg font-bold text-green-600 dark:text-green-400">
                    {formatCurrency(course.price)}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Total Revenue</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatCurrency(course.revenue)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">This Month</span>
                    <span className="font-medium text-green-600 dark:text-green-400">
                      +{course.enrollments30d || 0} enrollments
                    </span>
                  </div>
                </div>

                <div className="flex space-x-2">
                  <button className="flex-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 py-2 px-3 rounded-lg text-sm font-medium hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors">
                    Edit Course
                  </button>
                  <button className="flex-1 bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-400 py-2 px-3 rounded-lg text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
                    Analytics
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {!coursesLoading && (!courses || courses.length === 0) && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-200 dark:border-gray-700">
          <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Courses Yet</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">Create your first course and start earning</p>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors">
            Create Your First Course
          </button>
        </div>
      )}
    </div>
  );

  // Main Navigation Tabs
  const TabNavigation: React.FC = () => (
    <div className="border-b border-gray-200 dark:border-gray-700 mb-8">
      <nav className="flex space-x-8">
        {[
          { key: 'overview', label: 'Overview', icon: TrendingUp },
          { key: 'payouts', label: 'Payouts', icon: Wallet },
          { key: 'analytics', label: 'Analytics', icon: BarChart3 },
          { key: 'courses', label: 'Courses', icon: BookOpen }
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key as typeof activeTab)}
            className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === key
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">Instructor Dashboard</h1>
              <span className="bg-purple-100 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 px-3 py-1 rounded-full text-sm font-medium">
                {user?.email}
              </span>
            </div>
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => {
                  refetchTransactions();
                  refetchPayouts();
                }}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                <Bell className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TabNavigation />
        
        {activeTab === 'overview' && <OverviewTab />}
        {activeTab === 'payouts' && <PayoutsTab />}
        {activeTab === 'analytics' && <AnalyticsTab />}
        {activeTab === 'courses' && <CoursesTab />}
      </div>

      {/* Modals */}
      <PayoutRequestModal />
    </div>
  );
};

export default InstructorBilling;


// "use client";
//
// import React, { useState } from "react";
// import Loading from "@/components/ui/loader";
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from "@/components/ui/table";
// import  formatPrice  from "@/lib/utilities/formatPrice";
// import { useGetTransactions} from "@/hooks/transactions";
// import {useAuth} from "@/context/AuthContext";
//
// const TeacherBilling = () => {
//   const [paymentType, setPaymentType] = useState("all");
//   const { user, loading } = useAuth();
//   const { transactions, isLoading} =
//     useGetTransactions(user?.uid );
//
//   const filteredData =
//     transactions?.filter((transaction) => {
//       const matchesTypes =
//         paymentType === "all" || transaction.paymentProvider === paymentType;
//       return matchesTypes;
//     }) || [];
//
//   if (loading) return <Loading />;
//   if (!user) return <div>Please sign in to view your billing information.</div>;
//
//   return (
//     <div className="billing">
//       <div className="billing__container">
//         <h2 className="billing__title">Payment History</h2>
//         <div className="billing__filters">
//           <Select value={paymentType} onValueChange={setPaymentType}>
//             <SelectTrigger className="billing__select">
//               <SelectValue placeholder="Payment Type" />
//             </SelectTrigger>
//
//             <SelectContent className="billing__select-content">
//               <SelectItem className="billing__select-item" value="all">
//                 All Types
//               </SelectItem>
//               <SelectItem className="billing__select-item" value="stripe">
//                 Stripe
//               </SelectItem>
//               <SelectItem className="billing__select-item" value="paypal">
//                 Paypal
//               </SelectItem>
//             </SelectContent>
//           </Select>
//         </div>
//
//         <div className="billing__grid">
//           {isLoading ? (
//             <Loading />
//           ) : (
//             <Table className="billing__table">
//               <TableHeader className="billing__table-header">
//                 <TableRow className="billing__table-header-row">
//                   <TableHead className="billing__table-cell">Date</TableHead>
//                   <TableHead className="billing__table-cell">Amount</TableHead>
//                   <TableHead className="billing__table-cell">
//                     Payment Method
//                   </TableHead>
//                 </TableRow>
//               </TableHeader>
//               <TableBody className="billing__table-body">
//                 {filteredData.length > 0 ? (
//                   filteredData.map((transaction) => (
//                     <TableRow
//                       className="billing__table-row"
//                       key={transaction.transactionId}
//                     >
//                       <TableCell className="billing__table-cell">
//                         {new Date(transaction.dateTime).toLocaleDateString()}
//                       </TableCell>
//                       <TableCell className="billing__table-cell billing__amount">
//                         {formatPrice(transaction.amount)}
//                       </TableCell>
//                       <TableCell className="billing__table-cell">
//                         {transaction.paymentProvider}
//                       </TableCell>
//                     </TableRow>
//                   ))
//                 ) : (
//                   <TableRow className="billing__table-row">
//                     <TableCell
//                       className="billing__table-cell text-center"
//                       colSpan={3}
//                     >
//                       No transactions to display
//                     </TableCell>
//                   </TableRow>
//                 )}
//               </TableBody>
//             </Table>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// };
//
// export default TeacherBilling;
