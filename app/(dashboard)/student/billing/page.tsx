
'use client';

import React, { useState, useEffect } from 'react';
import { 
  CreditCard, Download, Eye, Search, Filter, Calendar, 
  CheckCircle, XCircle, Clock, BookOpen, Star, 
  ArrowUpRight, RefreshCw, Bell, AlertCircle, TrendingUp,
  DollarSign, Award, Package, Shield, ExternalLink
} from 'lucide-react';

// Types
interface Transaction {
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
  gateway?: string;
  createdAt?: Date;
  invoiceUrl?: string;
  paymentIntentId?: string;
  nextBilling?: Date;
  description?: string;
}

interface BillingStats {
  totalSpent: number;
  activeCourses: number;
  activeSubscriptions: number;
  pendingPayments: number;
}

interface PaymentIntentData {
  transactionId: string;
  userId: string;
  amount?: number;
  courseId?: string;
}

// Custom hooks for Firebase operations
import { useGetTransactions } from '@/hooks/transactions';
import { useAuth } from '@/context/AuthContext';

// Server actions
import { createPaymentIntent, downloadInvoice } from '@/actions/billing-actions';

const StudentBilling: React.FC = () => {
  const { user } = useAuth();
  const { transactions, loading, refetch } = useGetTransactions(user?.uid as string);
  
  const [selectedPeriod, setSelectedPeriod] = useState<string>('30d');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState<boolean>(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'subscriptions'>('overview');

  // Filter transactions based on period and search
  const filteredTransactions = transactions?.filter((transaction: Transaction) => {
    const matchesSearch = transaction.courseName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.subscriptionType?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const transactionDate = new Date(transaction.createdAt);
    const now = new Date();
    let matchesPeriod = true;
    
    switch(selectedPeriod) {
      case '7d':
        matchesPeriod = (now.getTime() - transactionDate.getTime()) <= 7 * 24 * 60 * 60 * 1000;
        break;
      case '30d':
        matchesPeriod = (now.getTime() - transactionDate.getTime()) <= 30 * 24 * 60 * 60 * 1000;
        break;
      case '3m':
        matchesPeriod = (now.getTime() - transactionDate.getTime()) <= 90 * 24 * 60 * 60 * 1000;
        break;
      case '1y':
        matchesPeriod = (now.getTime() - transactionDate.getTime()) <= 365 * 24 * 60 * 60 * 1000;
        break;
    }
    
    return matchesSearch && matchesPeriod;
  }) || [];

  // Calculate dashboard metrics
  const calculateStats = (): BillingStats => {
    const successfulTransactions = filteredTransactions.filter(t => t.status === 'success');
    
    return {
      totalSpent: successfulTransactions.reduce((sum, t) => sum + t.amount, 0),
      activeCourses: successfulTransactions.filter(t => t.type === 'purchase').length,
      activeSubscriptions: successfulTransactions.filter(t => t.type === 'subscription').length,
      pendingPayments: filteredTransactions.filter(t => t.status === 'pending').length
    };
  };

  const stats = calculateStats();

  const handlePaymentRetry = async (transactionId: string): Promise<void> => {
    try {
      setIsProcessingPayment(true);
      const paymentData: PaymentIntentData = { 
        transactionId,
        userId: user?.uid || ''
      };
      await createPaymentIntent(paymentData);
    } catch (error) {
      console.error('Payment retry failed:', error);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleDownloadInvoice = async (transactionId: string): Promise<void> => {
    try {
      await downloadInvoice({ transactionId, userId: user?.uid || '' });
    } catch (error) {
      console.error('Invoice download failed:', error);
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

  const getStatusIcon = (status: Transaction['status']) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'pending': return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'failed': return <XCircle className="w-5 h-5 text-red-500" />;
      default: return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: Transaction['status']): string => {
    const baseClasses = "px-3 py-1 rounded-full text-sm font-medium";
    switch (status) {
      case 'success': return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'pending': return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400`;
      case 'failed': return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
      default: return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
    }
  };

  // Transaction Detail Modal Component
  const TransactionDetailModal: React.FC = () => {
    if (!selectedTransaction) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Transaction Details</h3>
              <button 
                onClick={() => setSelectedTransaction(null)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <XCircle className="w-5 h-5 text-gray-500" />
              </button>
            </div>
          </div>
          
          <div className="p-6 space-y-6">
            {/* Transaction Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {selectedTransaction.courseName || selectedTransaction.subscriptionType}
                  </h4>
                  {selectedTransaction.instructor && (
                    <p className="text-gray-600 dark:text-gray-400">by {selectedTransaction.instructor}</p>
                  )}
                  <div className="flex items-center space-x-2 mt-2">
                    {getStatusIcon(selectedTransaction.status)}
                    <span className={getStatusBadge(selectedTransaction.status)}>
                      {selectedTransaction.status}
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatCurrency(selectedTransaction.amount)}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  via {selectedTransaction.gateway}
                </p>
              </div>
            </div>

            {/* Transaction Details */}
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Transaction ID</label>
                  <p className="text-gray-900 dark:text-white font-mono text-sm">{selectedTransaction.id}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Date</label>
                  <p className="text-gray-900 dark:text-white">{formatDate(selectedTransaction.createdAt)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Payment Method</label>
                  <p className="text-gray-900 dark:text-white capitalize">{selectedTransaction.paymentMethod}</p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Type</label>
                  <p className="text-gray-900 dark:text-white capitalize">{selectedTransaction.type}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Currency</label>
                  <p className="text-gray-900 dark:text-white">{selectedTransaction.currency}</p>
                </div>
                {selectedTransaction.nextBilling && (
                  <div>
                    <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Next Billing</label>
                    <p className="text-gray-900 dark:text-white">{formatDate(selectedTransaction.nextBilling)}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
              {selectedTransaction.status === 'failed' && (
                <button 
                  onClick={() => handlePaymentRetry(selectedTransaction.id)}
                  disabled={isProcessingPayment}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  {isProcessingPayment ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Retry Payment
                </button>
              )}
              {selectedTransaction.status === 'success' && (
                <button 
                  onClick={() => handleDownloadInvoice(selectedTransaction.id)}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Invoice
                </button>
              )}
            </div>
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
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Spent</p>
              <p className="text-2xl font-bold">{formatCurrency(stats.totalSpent)}</p>
            </div>
            <div className="p-3 bg-blue-400/20 rounded-xl">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 mr-1" />
            <span className="text-blue-100 font-medium">+12%</span>
            <span className="text-blue-200 ml-1">from last month</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Active Courses</p>
              <p className="text-2xl font-bold">{stats.activeCourses}</p>
            </div>
            <div className="p-3 bg-green-400/20 rounded-xl">
              <BookOpen className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <Award className="w-4 h-4 mr-1" />
            <span className="text-green-100 font-medium">4.8 avg rating</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Subscriptions</p>
              <p className="text-2xl font-bold">{stats.activeSubscriptions}</p>
            </div>
            <div className="p-3 bg-purple-400/20 rounded-xl">
              <Package className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <Shield className="w-4 h-4 mr-1" />
            <span className="text-purple-100 font-medium">Premium access</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm font-medium">Pending</p>
              <p className="text-2xl font-bold">{stats.pendingPayments}</p>
            </div>
            <div className="p-3 bg-yellow-400/20 rounded-xl">
              <Clock className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <AlertCircle className="w-4 h-4 mr-1" />
            <span className="text-yellow-100 font-medium">Needs attention</span>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Transactions</h2>
            <button 
              onClick={() => setActiveTab('transactions')}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium flex items-center"
            >
              View All
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {filteredTransactions.slice(0, 5).map((transaction) => (
            <div 
              key={transaction.id} 
              className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer"
              onClick={() => setSelectedTransaction(transaction)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  {getStatusIcon(transaction.status)}
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {transaction.courseName || transaction.subscriptionType}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {transaction.instructor ? `by ${transaction.instructor}` : transaction.type}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {formatCurrency(transaction.amount)}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {formatDate(transaction.createdAt)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Explore New Courses</h3>
              <p className="text-indigo-100 mt-1">Discover courses tailored for you</p>
            </div>
            <button className="bg-white text-indigo-600 px-4 py-2 rounded-lg font-medium hover:bg-indigo-50 transition-colors">
              Browse
            </button>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-600 to-teal-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Upgrade to Premium</h3>
              <p className="text-green-100 mt-1">Unlock unlimited access</p>
            </div>
            <button className="bg-white text-green-600 px-4 py-2 rounded-lg font-medium hover:bg-green-50 transition-colors">
              Upgrade
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Transactions Tab Component
  const TransactionsTab: React.FC = () => (
    <div className="space-y-6">
      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Transaction History</h2>
        
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search transactions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white w-full sm:w-64"
            />
          </div>
          
          <select 
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="3m">Last 3 months</option>
            <option value="1y">Last year</option>
          </select>
          
          <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors whitespace-nowrap">
            <Download className="w-4 h-4 mr-2 inline" />
            Export
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-gray-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">Loading transactions...</p>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No transactions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Transaction
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Amount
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
                {filteredTransactions.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                          <BookOpen className="w-5 h-5 text-white" />
                        </div>
                        <div className="ml-4">
                          <p className="font-medium text-gray-900 dark:text-white">
                            {transaction.courseName || transaction.subscriptionType}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {transaction.instructor ? `by ${transaction.instructor}` : 'Subscription'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        transaction.type === 'purchase' 
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                          : 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400'
                      }`}>
                        {transaction.type === 'purchase' ? 'Course' : 'Subscription'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {formatCurrency(transaction.amount)}
                      </span>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{transaction.gateway}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={getStatusBadge(transaction.status)}>
                        {transaction.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-gray-900 dark:text-white">
                        {formatDate(transaction.createdAt)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button 
                          onClick={() => setSelectedTransaction(transaction)}
                          className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {transaction.status === 'success' && (
                          <button 
                            onClick={() => handleDownloadInvoice(transaction.id)}
                            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        )}
                        {transaction.status === 'failed' && (
                          <button 
                            onClick={() => handlePaymentRetry(transaction.id)}
                            className="p-2 text-blue-400 hover:text-blue-600 transition-colors"
                            disabled={isProcessingPayment}
                          >
                            <RefreshCw className={`w-4 h-4 ${isProcessingPayment ? 'animate-spin' : ''}`} />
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

  // Subscriptions Tab Component
  const SubscriptionsTab: React.FC = () => {
    const subscriptions = filteredTransactions.filter(t => t.type === 'subscription');
    
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">My Subscriptions</h2>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
            Manage Subscriptions
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subscriptions.map((subscription) => (
            <div key={subscription.id} className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                    <Package className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {subscription.subscriptionType}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Active since {formatDate(subscription.createdAt)}
                    </p>
                  </div>
                </div>
                <span className={getStatusBadge(subscription.status)}>
                  {subscription.status}
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Monthly Cost</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {formatCurrency(subscription.amount)}
                  </span>
                </div>
                {subscription.nextBilling && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Next Billing</span>
                    <span className="text-sm text-gray-900 dark:text-white">
                      {formatDate(subscription.nextBilling)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Payment Method</span>
                  <span className="text-sm text-gray-900 dark:text-white capitalize">
                    {subscription.gateway}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex space-x-2">
                <button className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-2 px-3 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                  Modify
                </button>
                <button className="flex-1 bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 py-2 px-3 rounded-lg text-sm font-medium hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          ))}
        </div>

        {subscriptions.length === 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-200 dark:border-gray-700">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Active Subscriptions</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">Subscribe to unlock premium features and unlimited access</p>
            <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors">
              Browse Subscriptions
            </button>
          </div>
        )}
      </div>
    );
  };

  // Main Navigation Tabs
  const TabNavigation: React.FC = () => (
    <div className="border-b border-gray-200 dark:border-gray-700 mb-8">
      <nav className="flex space-x-8">
        {[
          { key: 'overview', label: 'Overview', icon: TrendingUp },
          { key: 'transactions', label: 'Transactions', icon: CreditCard },
          { key: 'subscriptions', label: 'Subscriptions', icon: Package }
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
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">Student Billing</h1>
              <span className="bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-3 py-1 rounded-full text-sm font-medium">
                {user?.email}
              </span>
            </div>
            <div className="flex items-center space-x-3">
              <button 
                onClick={refetch}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                <Bell className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TabNavigation />
        
        {activeTab === 'overview' && <OverviewTab />}
        {activeTab === 'transactions' && <TransactionsTab />}
        {activeTab === 'subscriptions' && <SubscriptionsTab />}
      </div>

      {/* Modals */}
      <TransactionDetailModal />
    </div>
  );
};

export default StudentBilling;

// "use client";
//
// import Loading from "@/components/Loading";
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
// import { formatPrice } from "@/lib/utils";
// import { useGetTransactionsQuery } from "@/state/api";
// import { useUser } from "@clerk/nextjs";
// import React, { useState } from "react";
//
// const UserBilling = () => {
//   const [paymentType, setPaymentType] = useState("all");
//   const { user, isLoaded } = useUser();
//   const { data: transactions, isLoading: isLoadingTransactions } =
//     useGetTransactionsQuery(user?.id || "", {
//       skip: !isLoaded || !user,
//     });
//
//   const filteredData =
//     transactions?.filter((transaction) => {
//       const matchesTypes =
//         paymentType === "all" || transaction.paymentProvider === paymentType;
//       return matchesTypes;
//     }) || [];
//
//   if (!isLoaded) return <Loading />;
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
//           {isLoadingTransactions ? (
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
// export default UserBilling;
