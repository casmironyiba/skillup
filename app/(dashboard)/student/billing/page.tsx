
'use client';

import React, { useState, useEffect } from 'react';
import {
  CreditCard, Download, Eye, Search,
  CheckCircle, XCircle, Clock, BookOpen,
  ArrowUpRight, RefreshCw, Bell, AlertCircle, TrendingUp,
  DollarSign, Award, Package, Shield, Receipt
} from 'lucide-react';

interface BillingStats {
  totalSpent: number;
  activeCourses: number;
  activeSubscriptions: number;
  pendingPayments: number;
}

// Firebase imports
import { db } from '@/lib/firebase-services/firebaseConfig';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';

// Custom hooks
import { useGetTransactions } from '@/hooks/useGetTransactions';
import { useAuth } from '@/context/AuthContext';

// Server actions
import { createPaymentIntent, downloadInvoice } from '@/actions/billing-actions';
import TransactionDetailModal from './TransactionDetailsModel';
import { ITransaction } from '@/types/user';
import { formatCurrency,toDate,formatDate } from '@/lib/utils';

const StudentBilling: React.FC = () => {
  const { user } = useAuth();
  const { transactions, isLoading, refetch } = useGetTransactions(user?.uid ?? '');

  const [selectedPeriod, setSelectedPeriod] = useState<string>('30d');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedTransaction, setSelectedTransaction] = useState<ITransaction | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions'>('overview');

  const [activeCourseCount, setActiveCourseCount] = useState<number>(0);
  const [activeSubscriptionCount, setActiveSubscriptionCount] = useState<number>(0);
  const [countsLoading, setCountsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!user?.uid) return;
    const fetchCounts = async () => {
      setCountsLoading(true);
      try {
        const coursesSnapshot = await getCountFromServer(
          query(collection(db, 'enrolledCourses'), where('userId', '==', user.uid), where('status', '==', 'active'))
        );
        setActiveCourseCount(coursesSnapshot.data().count);

        const subsSnapshot = await getCountFromServer(
          query(collection(db, 'subscriptions'), where('userId', '==', user.uid), where('status', '==', 'active'))
        );
        setActiveSubscriptionCount(subsSnapshot.data().count);
      } catch (error) {
        console.error('Error fetching counts from Firebase:', error);
        const successTx = transactions?.filter(t => t.status === 'success') ?? [];
        setActiveCourseCount(successTx.filter(t => t.type === 'purchase').length);
        setActiveSubscriptionCount(successTx.filter(t => t.type === 'subscription').length);
      } finally {
        setCountsLoading(false);
      }
    };
    fetchCounts();
  }, [user?.uid, transactions]);

  const filteredTransactions = transactions?.filter((transaction: ITransaction) => {
    const matchesSearch =
      transaction.courseName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.subscriptionType?.toLowerCase().includes(searchTerm.toLowerCase());

    const transactionDate = toDate(transaction.createdAt);
    const now = new Date();
    let matchesPeriod = true;

    switch (selectedPeriod) {
      case '7d': matchesPeriod = now.getTime() - transactionDate.getTime() <= 7 * 24 * 60 * 60 * 1000; break;
      case '30d': matchesPeriod = now.getTime() - transactionDate.getTime() <= 30 * 24 * 60 * 60 * 1000; break;
      case '3m': matchesPeriod = now.getTime() - transactionDate.getTime() <= 90 * 24 * 60 * 60 * 1000; break;
      case '1y': matchesPeriod = now.getTime() - transactionDate.getTime() <= 365 * 24 * 60 * 60 * 1000; break;
    }

    return matchesSearch && matchesPeriod;
  }) ?? [];

  const courseReceipts = (transactions ?? []).filter(
    (t: ITransaction) => t.type === 'purchase' && t.status === 'success'
  );

  const calculateStats = (): BillingStats => {
    const successfulTransactions = filteredTransactions.filter(t => t.status === 'success');
    return {
      totalSpent: successfulTransactions.reduce((sum, t) => sum + (t.amount ?? 0), 0),
      activeCourses: activeCourseCount,
      activeSubscriptions: activeSubscriptionCount,
      pendingPayments: filteredTransactions.filter(t => t.status === 'pending').length,
    };
  };

  const stats = calculateStats();

  const handlePaymentRetry = async (transactionId: string): Promise<void> => {
    try {
      setIsProcessingPayment(true);
      await createPaymentIntent({ transactionId, userId: user?.uid || '' });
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



  // ── defined as plain functions so they're stable references ──────────────
  const getStatusIcon = (status: ITransaction['status']): React.ReactNode => {
    switch (status) {
      case 'success': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'pending': return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'failed': return <XCircle className="w-5 h-5 text-red-500" />;
      default: return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: ITransaction['status']): string => {
    const base = 'px-3 py-1 rounded-full text-sm font-medium';
    switch (status) {
      case 'success': return `${base} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'pending': return `${base} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400`;
      case 'failed': return `${base} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
      default: return `${base} bg-gray-100 text-gray-800`;
    }
  };

  // ─── Sub-components defined INSIDE render, after all hooks & helpers ──────

  const OverviewTab = () => (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Spent</p>
              <p className="text-2xl font-bold">{formatCurrency(stats.totalSpent)}</p>
            </div>
            <div className="p-3 bg-blue-400/20 rounded-xl"><DollarSign className="w-6 h-6" /></div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 mr-1" />
            <span className="text-blue-200 ml-1">Selected period</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Active Courses</p>
              {countsLoading
                ? <RefreshCw className="w-6 h-6 mt-1 animate-spin text-white/70" />
                : <p className="text-2xl font-bold">{stats.activeCourses}</p>}
            </div>
            <div className="p-3 bg-green-400/20 rounded-xl"><BookOpen className="w-6 h-6" /></div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <Award className="w-4 h-4 mr-1" />
            <span className="text-green-100 font-medium">From Firestore enrollments</span>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Activity</h2>
          <button onClick={() => setActiveTab('transactions')} className="text-blue-600 dark:text-blue-400 hover:text-blue-700 text-sm font-medium flex items-center">
            View All <ArrowUpRight className="w-4 h-4 ml-1" />
          </button>
        </div>
        <div className="divide-y divide-gray-100 dark:divide-gray-700">
          {filteredTransactions.slice(0, 5).map((transaction) => (
            <div key={transaction.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer" onClick={() => setSelectedTransaction(transaction)}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  {getStatusIcon(transaction.status)}
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{transaction.courseName || transaction.subscriptionType}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{transaction.instructor ? `by ${transaction.instructor}` : transaction.type}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900 dark:text-white">{formatCurrency(transaction.amount)}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{formatDate(transaction.createdAt)}</p>
                </div>
              </div>
            </div>
          ))}
          {filteredTransactions.length === 0 && !isLoading && (
            <div className="p-8 text-center text-gray-400">No activity in this period.</div>
          )}
        </div>
      </div>
    </div>
  );

    console.log(transactions)
    console.log(filteredTransactions)
  const TransactionsTab = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Transaction History</h2>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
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
          <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors whitespace-nowrap flex items-center">
            <Download className="w-4 h-4 mr-2" />Export
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-gray-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">Loading transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No transactions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  {['Transaction', 'Type', 'Amount', 'Status', 'Date', 'Actions'].map((h) => (
                    <th key={h} className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {transactions.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                          <BookOpen className="w-5 h-5 text-white" />
                        </div>
                        <div className="ml-4">
                          <p className="font-medium text-gray-900 dark:text-white">{transaction.courseName || transaction.subscriptionType}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{transaction.instructor ? `by ${transaction.instructor}` : 'Subscription'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${transaction.type === 'purchase' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' : 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400'}`}>
                        {transaction.type === 'purchase' ? 'Course' : 'Subscription'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(transaction.amount)}</span>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{transaction.gateway}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={getStatusBadge(transaction.status)}>{transaction.status}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button onClick={() => setSelectedTransaction(transaction)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                          <Eye className="w-4 h-4" />
                        </button>
                        {transaction.status === 'success' && (
                          <button onClick={() => handleDownloadInvoice(transaction.id!)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                            <Download className="w-4 h-4" />
                          </button>
                        )}
                        {transaction.status === 'failed' && (
                          <button onClick={() => handlePaymentRetry(transaction.id!)} disabled={isProcessingPayment} className="p-2 text-blue-400 hover:text-blue-600 transition-colors">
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

  const TabNavigation = () => (
    <div className="border-b border-gray-200 dark:border-gray-700 mb-8">
      <nav className="flex space-x-8">
        {[
          { key: 'overview', label: 'Overview', icon: TrendingUp },
          { key: 'transactions', label: 'Transactions', icon: CreditCard },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key as typeof activeTab)}
            className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === key
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'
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
              <button onClick={refetch} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors" title="Refresh">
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
      </div>

      {/* Modal — all props passed here, once, in the return */}
      <TransactionDetailModal
        selectedTransaction={selectedTransaction}
        setSelectedTransaction={setSelectedTransaction}
        getStatusIcon={getStatusIcon}
        getStatusBadge={getStatusBadge}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        handlePaymentRetry={handlePaymentRetry}
        isProcessingPayment={isProcessingPayment}
        handleDownloadInvoice={handleDownloadInvoice}
      />
    </div>
  );
};

export default StudentBilling;

