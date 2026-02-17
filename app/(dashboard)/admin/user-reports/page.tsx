'use client';

import { useEffect, useState } from 'react';
import { Timestamp, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig';
import { getData, getUserByUid } from '@/lib/firebase-services/users';
import Linker from '@/components/ui/linker';
import {
  ArrowRight,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  AlertCircle,
  Trash2,
  ExternalLink,
  Mail,
  User,
  Calendar,
  MessageSquare,
  TrendingUp,
  X,
  ChevronDown,
  Eye
} from 'lucide-react';
import { IUser } from '@/types/user';

interface ExtendedReport extends IReports {
  seen?: boolean;
}

export default function ReportsPage() {
  const [reports, setReports] = useState<ExtendedReport[] | null>(null);
  const [selectedReport, setSelectedReport] = useState<IReports | null>(null);
  const [selectedUser, setSelectedUser] = useState<IUser | null | undefined>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    async function fetchReports() {
      try {
        const userReports = await getData<IReports>('userReports');

        const processed = userReports?.map((report) => ({
          ...report,
          createdAt:
            report.createdAt instanceof Timestamp
              ? report.createdAt
              : Timestamp.fromMillis(report.createdAt?.seconds * 1000 || Date.now()),
          seen: false,
        })) || [];

        setReports(processed);
      } catch (error) {
        console.error('Error fetching reports:', error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchReports();
  }, []);

  const handleSelect = async (index: number) => {
    if (!reports) return;

    const updated = reports.map((r, i) =>
      i === index ? { ...r, seen: true } : r
    );

    const report = updated[index];
    setReports(updated);
    setSelectedReport(report);

    try {
      const user = await getUserByUid(report.email as string);
      setSelectedUser(user);
    } catch (err) {
      console.error('Error fetching user:', err);
      setSelectedUser(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'userReports', id));
      setReports(prev => prev?.filter(report => report.id !== id) || null);
      if (selectedReport?.id === id) {
        setSelectedReport(null);
        setSelectedUser(null);
      }
      setShowDeleteConfirm(null);
    } catch (error) {
      console.error('Error deleting report:', error);
    }
  };

  const handleToggleResolved = async (id: string, currentStatus: boolean) => {
    try {
      const docRef = doc(db, 'userReports', id);
      await updateDoc(docRef, {
        resolved: !currentStatus,
      });

      setReports(prev =>
        prev?.map(report =>
          report.id === id ? { ...report, resolved: !currentStatus } : report
        ) || null
      );

      if (selectedReport?.id === id) {
        setSelectedReport({ ...selectedReport, resolved: !currentStatus });
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const filteredReports = reports?.filter(report => {
    const matchesSearch =
      report.username?.toLowerCase().includes(search.toLowerCase()) ||
      report.email?.toLowerCase().includes(search.toLowerCase()) ||
      report.message?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'resolved' && report.resolved) ||
      (statusFilter === 'pending' && !report.resolved);

    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: reports?.length || 0,
    pending: reports?.filter(r => !r.resolved)?.length || 0,
    resolved: reports?.filter(r => r.resolved)?.length || 0,
  };

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">User Reports</h1>
            <p className="text-sm text-gray-500 mt-1">Review and manage user-submitted reports</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
              <div className="flex items-center gap-2 mb-1">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                <p className="text-xs font-medium text-blue-600 uppercase tracking-wide">Total Reports</p>
              </div>
              <p className="text-2xl font-bold text-blue-900">{stats.total}</p>
            </div>

            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-xl border border-yellow-200">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle className="w-4 h-4 text-yellow-600" />
                <p className="text-xs font-medium text-yellow-600 uppercase tracking-wide">Pending</p>
              </div>
              <p className="text-2xl font-bold text-yellow-900">{stats.pending}</p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <p className="text-xs font-medium text-green-600 uppercase tracking-wide">Resolved</p>
              </div>
              <p className="text-2xl font-bold text-green-900">{stats.resolved}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                placeholder="Search reports..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all cursor-pointer"
            >
              <option value="all">All Reports</option>
              <option value="pending">Pending Only</option>
              <option value="resolved">Resolved Only</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Reports List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 bg-gray-50 border-b border-gray-200">
                <h2 className="font-semibold text-gray-900">Reports List</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {filteredReports?.length || 0} report(s) found
                </p>
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600"></div>
                </div>
              ) : !filteredReports || filteredReports.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No reports found</p>
                  <p className="text-gray-400 text-sm mt-1">Check back later</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200 max-h-[600px] overflow-y-auto">
                  {filteredReports.map((report, index) => (
                    <div
                      key={report.id}
                      onClick={() => handleSelect(index)}
                      className={`p-4 cursor-pointer transition-all relative group ${report.seen
                          ? 'bg-gray-50 hover:bg-gray-100'
                          : 'bg-white hover:bg-purple-50'
                        } ${selectedReport?.id === report.id ? 'bg-purple-100 border-l-4 border-l-purple-600' : ''}`}
                    >
                      {/* Delete button */}
                      {showDeleteConfirm === report.id ? (
                        <div className="absolute top-2 right-2 flex gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(report.id as string);
                            }}
                            className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowDeleteConfirm(null);
                            }}
                            className="px-2 py-1 bg-gray-300 text-gray-700 text-xs rounded hover:bg-gray-400"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowDeleteConfirm(report.id as string);
                          }}
                          className="absolute top-2 right-2 p-1.5 rounded-lg text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}

                      <div className="pr-8">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-gray-900 text-sm">
                            {report.username ?? 'Anonymous'}
                          </span>
                          {!report.seen && (
                            <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                          )}
                        </div>

                        <p className="text-xs text-gray-600 line-clamp-2 mb-2">
                          {report.message}
                        </p>

                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {report.createdAt.toDate().toLocaleDateString()}
                          </span>

                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-full ${report.resolved
                                ? 'bg-green-100 text-green-700'
                                : 'bg-yellow-100 text-yellow-700'
                              }`}
                          >
                            {report.resolved ? 'Resolved' : 'Pending'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Report Details */}
          <div className="lg:col-span-2">
            {selectedReport ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900 mb-1">Report Details</h2>
                      <p className="text-sm text-gray-600">
                        Submitted {selectedReport.createdAt.toDate().toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${selectedReport.resolved
                          ? 'bg-green-100 text-green-800 border border-green-200'
                          : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                        }`}
                    >
                      {selectedReport.resolved ? (
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          Resolved
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <AlertCircle className="w-4 h-4" />
                          Pending
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  {/* User Information */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                      Reporter Information
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                        <User className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-0.5">Username</p>
                          <p className="text-sm font-medium text-gray-900">
                            {selectedReport.username || 'Anonymous'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                        <Mail className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-0.5">Email</p>
                          <p className="text-sm font-medium text-gray-900 break-all">
                            {selectedReport.email || 'N/A'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                        <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-0.5">User ID</p>
                          <p className="text-sm font-medium text-gray-900 font-mono">
                            {selectedReport.uid?.slice(0, 16)}...
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                        <Clock className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-0.5">Submitted</p>
                          <p className="text-sm font-medium text-gray-900">
                            {selectedReport.createdAt.toDate().toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Message */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                      Report Message
                    </h3>
                    <div className="p-4 bg-gray-50 rounded-lg border-l-4 border-purple-500">
                      <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                        {selectedReport.message}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
                    <button
                      onClick={() =>
                        handleToggleResolved(selectedReport.id as string, selectedReport.resolved)
                      }
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${selectedReport.resolved
                          ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200 border border-yellow-200'
                          : 'bg-green-100 text-green-800 hover:bg-green-200 border border-green-200'
                        }`}
                    >
                      {selectedReport.resolved ? (
                        <>
                          <AlertCircle className="w-4 h-4" />
                          Mark as Unresolved
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Mark as Resolved
                        </>
                      )}
                    </button>

                    {selectedUser?.uid && (
                      <Linker
                        href={`/admin/usermanagements/${selectedUser.uid}`}
                        className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-all shadow-md hover:shadow-lg"
                      >
                        <Eye className="w-4 h-4" />
                        View User Profile
                        <ExternalLink className="w-4 h-4" />
                      </Linker>
                    )}

                    <button
                      onClick={() => setShowDeleteConfirm(selectedReport.id as string)}
                      className="flex items-center gap-2 px-4 py-2.5 bg-red-100 text-red-800 hover:bg-red-200 rounded-lg font-medium transition-all border border-red-200 ml-auto"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete Report
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
                <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg font-medium">Select a report to view details</p>
                <p className="text-gray-400 text-sm mt-1">Click on any report from the list</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

