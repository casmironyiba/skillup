'use client';

import React, { useState, useEffect } from 'react';
import { Send, Users, GraduationCap, Bell, CheckCircle, XCircle, AlertCircle, Trash2, Search, Filter, Clock, Eye, User, UserCheck } from 'lucide-react';
import { collection, addDoc, query, orderBy, onSnapshot, deleteDoc, doc, where, getDocs, Timestamp, writeBatch, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig';
import { useAuth } from '@/context/AuthContext';

interface AdminNotification {
  id: string;
  title: string;
  message: string;
  recipient: 'students' | 'instructors' | 'all' | 'individual';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  sentBy: string;
  sentByName: string;
  createdAt: Date;
  readCount: number;
  totalRecipients: number;
  status: 'sent' | 'draft';
  selectedUsers?: string[];
}

interface SystemUser {
  id: string;
  name?: string;
  displayName?: string;
  email: string;
  userType: 'student' | 'instructor';
}

const NotificationSystem = () => {
  const { user, username } = useAuth();
  const [notificationType, setNotificationType] = useState<'broadcast' | 'individual'>('broadcast');
  const [recipient, setRecipient] = useState<'students' | 'instructors' | 'all'>('students');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [isSending, setIsSending] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRecipient, setFilterRecipient] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'send' | 'history'>('send');

  // Individual notification state
  const [userType, setUserType] = useState<'student' | 'instructor'>('student');
  const [availableUsers, setAvailableUsers] = useState<SystemUser[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  useEffect(() => {
    if (!user) return;

    // Listen to admin notifications only (no userId field = admin-level docs)
    const adminNotifRef = collection(db, 'notifications');
    const q = query(adminNotifRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs = snapshot.docs
        // FIX: Filter out user-level notification docs — only show admin broadcast docs
        .filter(doc => !doc.data().userId)
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate(),
        })) as AdminNotification[];
      setNotifications(notifs);
    });

    return () => unsubscribe();
  }, [user]);

  // Load users when userType changes or when switching to individual mode
  useEffect(() => {
    if (notificationType === 'individual') {
      loadUsers();
    }
  }, [notificationType, userType]);

  const loadUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const usersRef = collection(db, 'users');
      // FIX: Use 'userType' field path — adjust to 'publicMetadata.userType' if that's your schema
      const usersQuery = query(usersRef, where('publicMetadata.userType', '==', userType));
      const usersSnapshot = await getDocs(usersQuery);

      const users = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        name: doc.data().name || doc.data().displayName,
        email: doc.data().email,
        userType: doc.data().userType,
        ...doc.data()
      })) as SystemUser[];

      setAvailableUsers(users);
    } catch (error) {
      console.error('Error loading users:', error);
      showToast('error', 'Failed to load users');
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const handleUserToggle = (userId: string) => {
    setSelectedUsers(prev => {
      if (prev.includes(userId)) {
        return prev.filter(id => id !== userId);
      } else {
        return [...prev, userId];
      }
    });
  };

  const handleSelectAllUsers = () => {
    const filteredUserIds = filteredUsers.map(u => u.id);
    if (selectedUsers.length === filteredUserIds.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUserIds);
    }
  };

  const filteredUsers = availableUsers.filter(user => {
    const searchLower = userSearchTerm.toLowerCase();
    return (
      user.name?.toLowerCase().includes(searchLower) ||
      user.email?.toLowerCase().includes(searchLower)
    );
  });

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !message.trim()) {
      showToast('error', 'Please fill in all fields');
      return;
    }

    if (notificationType === 'individual' && selectedUsers.length === 0) {
      showToast('error', 'Please select at least one user');
      return;
    }

    setIsSending(true);

    try {
      let targetUsers: SystemUser[] = [];
      let recipientType: string;

      if (notificationType === 'individual') {
        targetUsers = availableUsers.filter(u => selectedUsers.includes(u.id));
        recipientType = 'individual';
      } else {
        // FIX: Use consistent field path for broadcast queries — same as loadUsers
        const usersRef = collection(db, 'users');
        let usersQuery;

        if (recipient === 'all') {
          usersQuery = query(usersRef);
        } else {
          // FIX: 'students' → 'student', 'instructors' → 'instructor' to match stored values
          const role = recipient === 'students' ? 'student' : 'instructor';
          // FIX: Field path matches your Firestore schema — change to 'publicMetadata.userType' if needed
          usersQuery = query(usersRef, where('publicMetadata.userType', '==', role));
        }

        const usersSnapshot = await getDocs(usersQuery);
        targetUsers = usersSnapshot.docs.map(doc => ({
          id: doc.id,
          name: doc.data().name || doc.data().displayName,
          email: doc.data().email,
          userType: doc.data().userType,
          ...doc.data()
        })) as SystemUser[];
        recipientType = recipient;
      }

      if (targetUsers.length === 0) {
        showToast('error', 'No users found. Check that your Firestore "userType" field matches your schema.');
        setIsSending(false);
        return;
      }

      // Step 1: Create the admin-level notification document in 'notifications'
      const adminNotifRef = collection(db, 'notifications');
      const adminNotifDoc = await addDoc(adminNotifRef, {
        title: title.trim(),
        message: message.trim(),
        recipient: recipientType,
        priority,
        sentBy: user?.uid,
        sentByName: username || 'Admin',
        createdAt: Timestamp.now(),
        readCount: 0,
        totalRecipients: targetUsers.length,
        status: 'sent',
        selectedUsers: notificationType === 'individual' ? selectedUsers : null,
        notificationType: notificationType,
        userType: notificationType === 'individual' ? userType : null,
        // No 'userId' field here — this marks it as an admin-level doc
      });

      // Step 2: FIX — Write individual user notifications to 'userNotifications' (separate collection)
      // This prevents them from polluting the 'notifications' history list
      const batchSize = 500;
      const batches = [];

      for (let i = 0; i < targetUsers.length; i += batchSize) {
        const batch = writeBatch(db);
        const batchUsers = targetUsers.slice(i, i + batchSize);

        batchUsers.forEach(targetUser => {
          // FIX: Use 'userNotifications' collection, NOT 'notifications'
          const userNotifRef = doc(collection(db, 'userNotifications'));
          batch.set(userNotifRef, {
            userId: targetUser.id,
            type: 'admin',
            sourceId: adminNotifDoc.id,
            title: title.trim(),
            message: message.trim(),
            priority,
            recipient: recipientType,
            notificationType: notificationType,
            isRead: false,
            createdAt: Timestamp.now(),
            createdBy: user?.uid,
            createdByName: username || 'Admin',
            createdByRole: 'admin',
          });
        });

        batches.push(batch.commit());
      }

      await Promise.all(batches);

      // Reset form
      setTitle('');
      setMessage('');
      setPriority('normal');
      setSelectedUsers([]);

      const recipientText = notificationType === 'individual'
        ? `${targetUsers.length} selected user${targetUsers.length !== 1 ? 's' : ''}`
        : `${targetUsers.length} ${recipient}`;

      showToast('success', `Notification sent successfully to ${recipientText}!`);
    } catch (error: any) {
      console.error('Error sending notification:', error);
      showToast('error', `Failed to send notification: ${error.message}`);
    } finally {
      setIsSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this notification? This will also delete all related user notifications.')) {
      return;
    }

    try {
      // Delete admin notification from 'notifications'
      await deleteDoc(doc(db, 'notifications', id));

      // FIX: Query and delete from 'userNotifications' (the correct collection)
      const userNotificationsQuery = query(
        collection(db, 'userNotifications'),
        where('sourceId', '==', id),
        where('type', '==', 'admin')
      );

      const userNotificationsSnapshot = await getDocs(userNotificationsQuery);
      const deleteBatch = writeBatch(db);

      userNotificationsSnapshot.docs.forEach((docSnapshot) => {
        // FIX: Delete from 'userNotifications', not 'notifications'
        deleteBatch.delete(doc(db, 'userNotifications', docSnapshot.id));
      });

      await deleteBatch.commit();

      showToast('success', 'Notification deleted successfully');
    } catch (error) {
      console.error('Error deleting notification:', error);
      showToast('error', 'Failed to delete notification');
    }
  };

  const filteredNotifications = notifications.filter(notif => {
    const matchesSearch = notif.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notif.message.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRecipient = filterRecipient === 'all' || notif.recipient === filterRecipient;
    const matchesPriority = filterPriority === 'all' || notif.priority === filterPriority;
    return matchesSearch && matchesRecipient && matchesPriority;
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500/10 text-red-600 border-red-500/20';
      case 'high': return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
      case 'normal': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
      case 'low': return 'bg-gray-500/10 text-gray-600 border-gray-500/20';
      default: return 'bg-gray-500/10 text-gray-600 border-gray-500/20';
    }
  };

  const getRecipientIcon = (recipient: string) => {
    switch (recipient) {
      case 'students': return <GraduationCap className="w-4 h-4" />;
      case 'instructors': return <Users className="w-4 h-4" />;
      case 'all': return <Bell className="w-4 h-4" />;
      case 'individual': return <User className="w-4 h-4" />;
      default: return <Bell className="w-4 h-4" />;
    }
  };

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top-5 duration-300">
          <div className={`flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl backdrop-blur-xl border ${toast.type === 'success'
            ? 'bg-emerald-500/90 border-emerald-400/50 text-white'
            : 'bg-red-500/90 border-red-400/50 text-white'
            }`}>
            {toast.type === 'success' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <XCircle className="w-5 h-5" />
            )}
            <span className="font-medium">{toast.message}</span>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
              <Bell className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Admin Notification Center
              </h1>
              <p className="text-gray-600 mt-1">Send and manage notifications to students and instructors</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('send')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${activeTab === 'send'
              ? 'bg-white shadow-lg text-indigo-600 scale-105'
              : 'bg-white/50 text-gray-600 hover:bg-white/80'
              }`}
          >
            <Send className="w-5 h-5" />
            Send Notification
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${activeTab === 'history'
              ? 'bg-white shadow-lg text-indigo-600 scale-105'
              : 'bg-white/50 text-gray-600 hover:bg-white/80'
              }`}
          >
            <Clock className="w-5 h-5" />
            History ({notifications.length})
          </button>
        </div>

        {/* Send Notification Form */}
        {activeTab === 'send' && (
          <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-8">
            <form onSubmit={handleSendNotification} className="space-y-6">
              {/* Notification Type Selector */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Notification Type
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationType('broadcast');
                      setSelectedUsers([]);
                    }}
                    className={`p-6 rounded-2xl border-2 transition-all duration-300 ${
                      notificationType === 'broadcast'
                        ? 'border-indigo-500 bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-xl scale-105'
                        : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-lg'
                    }`}
                  >
                    <Bell className={`w-8 h-8 mx-auto mb-2 ${notificationType === 'broadcast' ? 'text-white' : 'text-gray-400'}`} />
                    <div className={`font-semibold ${notificationType === 'broadcast' ? 'text-white' : 'text-gray-700'}`}>
                      Broadcast
                    </div>
                    <p className={`text-xs mt-1 ${notificationType === 'broadcast' ? 'text-white/80' : 'text-gray-500'}`}>
                      Send to all users of a type
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotificationType('individual')}
                    className={`p-6 rounded-2xl border-2 transition-all duration-300 ${
                      notificationType === 'individual'
                        ? 'border-indigo-500 bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-xl scale-105'
                        : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-lg'
                    }`}
                  >
                    <User className={`w-8 h-8 mx-auto mb-2 ${notificationType === 'individual' ? 'text-white' : 'text-gray-400'}`} />
                    <div className={`font-semibold ${notificationType === 'individual' ? 'text-white' : 'text-gray-700'}`}>
                      Individual
                    </div>
                    <p className={`text-xs mt-1 ${notificationType === 'individual' ? 'text-white/80' : 'text-gray-500'}`}>
                      Send to specific users
                    </p>
                  </button>
                </div>
              </div>

              {/* Broadcast Recipient Selection */}
              {notificationType === 'broadcast' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Select Recipients
                  </label>
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { value: 'students', label: 'Students', icon: GraduationCap, color: 'from-blue-500 to-cyan-500' },
                      { value: 'instructors', label: 'Instructors', icon: Users, color: 'from-purple-500 to-pink-500' },
                      { value: 'all', label: 'Everyone', icon: Bell, color: 'from-indigo-500 to-purple-500' },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setRecipient(option.value as any)}
                        className={`relative p-6 rounded-2xl border-2 transition-all duration-300 ${recipient === option.value
                          ? 'border-indigo-500 bg-gradient-to-br ' + option.color + ' text-white shadow-xl scale-105'
                          : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-lg'
                          }`}
                      >
                        <option.icon className={`w-8 h-8 mx-auto mb-2 ${recipient === option.value ? 'text-white' : 'text-gray-400'}`} />
                        <div className={`font-semibold ${recipient === option.value ? 'text-white' : 'text-gray-700'}`}>
                          {option.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Individual User Selection */}
              {notificationType === 'individual' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Select User Type
                  </label>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <button
                      type="button"
                      onClick={() => setUserType('student')}
                      className={`p-4 rounded-xl border-2 transition-all duration-300 ${
                        userType === 'student'
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <GraduationCap className={`w-6 h-6 mx-auto mb-2 ${userType === 'student' ? 'text-blue-600' : 'text-gray-400'}`} />
                      <div className="font-semibold">Students</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserType('instructor')}
                      className={`p-4 rounded-xl border-2 transition-all duration-300 ${
                        userType === 'instructor'
                          ? 'border-purple-500 bg-purple-50 text-purple-700'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <Users className={`w-6 h-6 mx-auto mb-2 ${userType === 'instructor' ? 'text-purple-600' : 'text-gray-400'}`} />
                      <div className="font-semibold">Instructors</div>
                    </button>
                  </div>

                  {/* User List */}
                  <div className="border-2 border-gray-200 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-sm font-semibold text-gray-700">
                        Select Users ({selectedUsers.length} selected)
                      </label>
                      <button
                        type="button"
                        onClick={handleSelectAllUsers}
                        className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                      >
                        {selectedUsers.length === filteredUsers.length && filteredUsers.length > 0 ? 'Deselect All' : 'Select All'}
                      </button>
                    </div>

                    {/* Search Users */}
                    <div className="relative mb-3">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input
                        type="text"
                        value={userSearchTerm}
                        onChange={(e) => setUserSearchTerm(e.target.value)}
                        placeholder="Search users..."
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm"
                      />
                    </div>

                    {/* Users List */}
                    {isLoadingUsers ? (
                      <div className="text-center py-8 text-gray-500">
                        <div className="w-6 h-6 border-3 border-gray-300 border-t-indigo-600 rounded-full animate-spin mx-auto mb-2" />
                        Loading users...
                      </div>
                    ) : filteredUsers.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <User className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No users found</p>
                      </div>
                    ) : (
                      <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                        {filteredUsers.map((user) => (
                          <label
                            key={user.id}
                            className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                          >
                            <input
                              type="checkbox"
                              checked={selectedUsers.includes(user.id)}
                              onChange={() => handleUserToggle(user.id)}
                              className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                            />
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-semibold text-sm">
                              {user.name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 truncate">{user.name || 'Unknown User'}</p>
                              <p className="text-xs text-gray-500 truncate">{user.email}</p>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Priority Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Priority Level
                </label>
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { value: 'low', label: 'Low', color: 'gray' },
                    { value: 'normal', label: 'Normal', color: 'blue' },
                    { value: 'high', label: 'High', color: 'orange' },
                    { value: 'urgent', label: 'Urgent', color: 'red' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setPriority(option.value as any)}
                      className={`px-4 py-3 rounded-xl font-semibold transition-all duration-200 ${
                        priority === option.value
                          ? `bg-${option.color}-500 text-white shadow-lg scale-105`
                          : `bg-${option.color}-100 text-${option.color}-700 hover:bg-${option.color}-200`
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title Input */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Notification Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter notification title..."
                  className="w-full px-5 py-4 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all duration-200 bg-white/50 backdrop-blur"
                  required
                />
              </div>

              {/* Message Input */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message here..."
                  rows={6}
                  className="w-full px-5 py-4 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all duration-200 resize-none bg-white/50 backdrop-blur"
                  required
                />
                <div className="flex items-center justify-between mt-2 text-sm">
                  <span className="text-gray-500">{message.length} characters</span>
                  <span className="text-gray-400">Be clear and concise</span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSending}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold py-5 rounded-xl transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-3"
              >
                {isSending ? (
                  <>
                    <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Send to {notificationType === 'individual' ? `${selectedUsers.length} User${selectedUsers.length !== 1 ? 's' : ''}` : recipient.charAt(0).toUpperCase() + recipient.slice(1)}
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Notification History */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            {/* Filters */}
            <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search notifications..."
                    className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all"
                  />
                </div>

                <div className="relative">
                  <Filter className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <select
                    value={filterRecipient}
                    onChange={(e) => setFilterRecipient(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all appearance-none bg-white"
                  >
                    <option value="all">All Recipients</option>
                    <option value="students">Students</option>
                    <option value="instructors">Instructors</option>
                    <option value="individual">Individual</option>
                  </select>
                </div>

                <div className="relative">
                  <AlertCircle className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all appearance-none bg-white"
                  >
                    <option value="all">All Priorities</option>
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="normal">Normal</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Notifications List */}
            <div className="space-y-4">
              {filteredNotifications.length === 0 ? (
                <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 p-12 text-center">
                  <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">No notifications found</h3>
                  <p className="text-gray-500">Start sending notifications to see them here</p>
                </div>
              ) : (
                filteredNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-lg border border-white/20 p-6 hover:shadow-2xl transition-all duration-300 group"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3 flex-wrap">
                          <span className={`px-3 py-1 rounded-lg text-xs font-semibold border ${getPriorityColor(notif.priority)}`}>
                            {notif.priority?.toUpperCase()}
                          </span>
                          <span className="flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-100 text-indigo-700">
                            {getRecipientIcon(notif.recipient)}
                            {notif.recipient === 'individual' ? 'Individual' : notif.recipient.charAt(0).toUpperCase() + notif.recipient.slice(1)}
                          </span>
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {notif.createdAt?.toLocaleDateString()} {notif.createdAt?.toLocaleTimeString()}
                          </span>
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">{notif.title}</h3>
                        <p className="text-gray-600 leading-relaxed mb-3">{notif.message}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Eye className="w-4 h-4" />
                            {notif.readCount || 0} read
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {notif.totalRecipients || 0} recipient{notif.totalRecipients !== 1 ? 's' : ''}
                          </span>
                          <span>Sent by {notif.sentByName}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(notif.id)}
                        className="p-3 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-all duration-200 opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationSystem;

// 'use client';
//
// import React, { useState, useEffect } from 'react';
// import { Send, Users, GraduationCap, Bell, CheckCircle, XCircle, AlertCircle, Trash2, Search, Filter, Clock, Eye, User, UserCheck } from 'lucide-react';
// import { collection, addDoc, query, orderBy, onSnapshot, deleteDoc, doc, where, getDocs, Timestamp, writeBatch, updateDoc } from 'firebase/firestore';
// import { db } from '@/lib/firebase-services/firebaseConfig';
// import { useAuth } from '@/context/AuthContext';
// import { availableMemory } from 'process';
//
// interface AdminNotification {
//   id: string;
//   title: string;
//   message: string;
//   recipient: 'students' | 'instructors' | 'all' | 'individual';
//   priority: 'low' | 'normal' | 'high' | 'urgent';
//   sentBy: string;
//   sentByName: string;
//   createdAt: Date;
//   readCount: number;
//   totalRecipients: number;
//   status: 'sent' | 'draft';
//   selectedUsers?: string[];
// }
//
// interface SystemUser {
//   id: string;
//   name?: string;
//   displayName?: string;
//   email: string;
//   userType: 'student' | 'instructor';
// }
//
// const NotificationSystem = () => {
//   const { user, username } = useAuth();
//   const [notificationType, setNotificationType] = useState<'broadcast' | 'individual'>('broadcast');
//   const [recipient, setRecipient] = useState<'students' | 'instructors' | 'all'>('students');
//   const [title, setTitle] = useState('');
//   const [message, setMessage] = useState('');
//   const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
//   const [isSending, setIsSending] = useState(false);
//   const [notifications, setNotifications] = useState<AdminNotification[]>([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [filterRecipient, setFilterRecipient] = useState('all');
//   const [filterPriority, setFilterPriority] = useState('all');
//   const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
//   const [activeTab, setActiveTab] = useState<'send' | 'history'>('send');
//   
//   // Individual notification state
//   const [userType, setUserType] = useState<'student' | 'instructor'>('student');
//   const [availableUsers, setAvailableUsers] = useState<SystemUser[]>([]);
//   const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
//   const [userSearchTerm, setUserSearchTerm] = useState('');
//   const [isLoadingUsers, setIsLoadingUsers] = useState(false);
//
//   useEffect(() => {
//     if (!user) return;
//
//     // Listen to notifications
//     const adminNotifRef = collection(db, 'notifications');
//     const q = query(adminNotifRef, orderBy('createdAt', 'desc'));
//
//     const unsubscribe = onSnapshot(q, (snapshot) => {
//       const notifs = snapshot.docs.map(doc => ({
//         id: doc.id,
//         ...doc.data(),
//         createdAt: doc.data().createdAt?.toDate(),
//       })) as AdminNotification[];
//       setNotifications(notifs);
//     });
//
//     return () => unsubscribe();
//   }, [user]);
//
//   // Load users when userType changes or when switching to individual mode
//   useEffect(() => {
//     if (notificationType === 'individual') {
//       loadUsers();
//     }
//   }, [notificationType, userType]);
//
//   const loadUsers = async () => {
//     setIsLoadingUsers(true);
//     try {
//       const usersRef = collection(db, 'users');
//       const usersQuery = query(usersRef, where('publicMetadata.userType', '==', userType));
//       const usersSnapshot = await getDocs(usersQuery);
//       
//       const users = usersSnapshot.docs.map(doc => ({
//         id: doc.id,
//         name: doc.data().name || doc.data().displayName,
//         email: doc.data().email,
//         userType: doc.data().userType,
//         ...doc.data()
//       })) as SystemUser[];
//
//       setAvailableUsers(users);
//     } catch (error) {
//       console.error('Error loading users:', error);
//       showToast('error', 'Failed to load users');
//     } finally {
//       setIsLoadingUsers(false);
//     }
//   };
// console.log(availableUsers)
//   const showToast = (type: string, message: string) => {
//     setToast({ type, message });
//     setTimeout(() => setToast(null), 4000);
//   };
//
//   const handleUserToggle = (userId: string) => {
//     setSelectedUsers(prev => {
//       if (prev.includes(userId)) {
//         return prev.filter(id => id !== userId);
//       } else {
//         return [...prev, userId];
//       }
//     });
//   };
//
//   const handleSelectAllUsers = () => {
//     const filteredUserIds = filteredUsers.map(u => u.id);
//     if (selectedUsers.length === filteredUserIds.length) {
//       setSelectedUsers([]);
//     } else {
//       setSelectedUsers(filteredUserIds);
//     }
//   };
//
//   const filteredUsers = availableUsers.filter(user => {
//     const searchLower = userSearchTerm.toLowerCase();
//     return (
//       user.name?.toLowerCase().includes(searchLower) ||
//       user.email?.toLowerCase().includes(searchLower)
//     );
//   });
//
//   const handleSendNotification = async (e: React.FormEvent) => {
//     e.preventDefault();
//
//     if (!title.trim() || !message.trim()) {
//       showToast('error', 'Please fill in all fields');
//       return;
//     }
//
//     // Validation for individual notifications
//     if (notificationType === 'individual' && selectedUsers.length === 0) {
//       showToast('error', 'Please select at least one user');
//       return;
//     }
//
//     setIsSending(true);
//
//     try {
//       let targetUsers: SystemUser[] = [];
//       let recipientType: string;
//
//       if (notificationType === 'individual') {
//         // Get selected users
//         targetUsers = availableUsers.filter(u => selectedUsers.includes(u.id));
//         recipientType = 'individual';
//       } else {
//         // Broadcast to all users of selected type
//         const usersRef = collection(db, 'users');
//         let usersQuery;
//
//         if (recipient === 'all') {
//           usersQuery = query(usersRef);
//         } else {
//           const role = recipient === 'students' ? 'student' : 'instructor';
//           usersQuery = query(usersRef, where('publicMetadata.userType', '==', role));
//         }
//
//         const usersSnapshot = await getDocs(usersQuery);
//         targetUsers = usersSnapshot.docs.map(doc => ({
//           id: doc.id,
//           name: doc.data().name || doc.data().displayName,
//           email: doc.data().email,
//           userType: doc.data().userType,
//           ...doc.data()
//         })) as SystemUser[];
//         recipientType = recipient;
//       }
//
//       console.log(`Found ${targetUsers.length} target users`);
//
//       if (targetUsers.length === 0) {
//         showToast('error', 'No users found');
//         setIsSending(false);
//         return;
//       }
//
//       // Step 1: Create admin notification
//       const adminNotifRef = collection(db, 'notifications');
//       const adminNotifDoc = await addDoc(adminNotifRef, {
//         title: title.trim(),
//         message: message.trim(),
//         recipient: recipientType,
//         priority,
//         sentBy: user?.uid,
//         sentByName: username || 'Admin',
//         createdAt: Timestamp.now(),
//         readCount: 0,
//         totalRecipients: targetUsers.length,
//         status: 'sent',
//         selectedUsers: notificationType === 'individual' ? selectedUsers : null,
//         notificationType: notificationType,
//         userType: notificationType === 'individual' ? userType : null,
//       });
//
//       console.log('Admin notification created:', adminNotifDoc.id);
//
//       // Step 2: Create individual user notifications in batches
//       const batchSize = 500;
//       const batches = [];
//
//       for (let i = 0; i < targetUsers.length; i += batchSize) {
//         const batch = writeBatch(db);
//         const batchUsers = targetUsers.slice(i, i + batchSize);
//
//         batchUsers.forEach(targetUser => {
//           const userNotifRef = doc(collection(db, 'notifications'));
//           batch.set(userNotifRef, {
//             userId: targetUser.id,
//             type: 'admin',
//             sourceId: adminNotifDoc.id,
//             title: title.trim(),
//             message: message.trim(),
//             priority,
//             recipient: recipientType,
//             notificationType: notificationType,
//             isRead: false,
//             createdAt: Timestamp.now(),
//             createdBy: user?.uid,
//             createdByName: username || 'Admin',
//             createdByRole: 'admin',
//           });
//         });
//
//         batches.push(batch.commit());
//       }
//
//       await Promise.all(batches);
//
//       console.log('User notifications created successfully');
//
//       // Reset form
//       setTitle('');
//       setMessage('');
//       setPriority('normal');
//       setSelectedUsers([]);
//       
//       const recipientText = notificationType === 'individual' 
//         ? `${targetUsers.length} selected user${targetUsers.length !== 1 ? 's' : ''}`
//         : `${targetUsers.length} ${recipient}`;
//       
//       showToast('success', `Notification sent successfully to ${recipientText}!`);
//     } catch (error: any) {
//       console.error('Error sending notification:', error);
//       showToast('error', `Failed to send notification: ${error.message}`);
//     } finally {
//       setIsSending(false);
//     }
//   };
//
//   const handleDelete = async (id: string) => {
//     if (!confirm('Are you sure you want to delete this notification? This will also delete all related user notifications.')) {
//       return;
//     }
//
//     try {
//       // Delete admin notification
//       await deleteDoc(doc(db, 'notifications', id));
//
//       // Delete related user notifications
//       const userNotificationsQuery = query(
//         collection(db, 'notifications'),
//         where('sourceId', '==', id),
//         where('type', '==', 'admin')
//       );
//
//       const userNotificationsSnapshot = await getDocs(userNotificationsQuery);
//       const deleteBatch = writeBatch(db);
//
//       userNotificationsSnapshot.docs.forEach((docSnapshot) => {
//         deleteBatch.delete(doc(db, 'notifications', docSnapshot.id));
//       });
//
//       await deleteBatch.commit();
//
//       showToast('success', 'Notification deleted successfully');
//     } catch (error) {
//       console.error('Error deleting notification:', error);
//       showToast('error', 'Failed to delete notification');
//     }
//   };
//
//   const filteredNotifications = notifications.filter(notif => {
//     const matchesSearch = notif.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       notif.message.toLowerCase().includes(searchTerm.toLowerCase());
//     const matchesRecipient = filterRecipient === 'all' || notif.recipient === filterRecipient;
//     const matchesPriority = filterPriority === 'all' || notif.priority === filterPriority;
//     return matchesSearch && matchesRecipient && matchesPriority;
//   });
//
//   const getPriorityColor = (priority: string) => {
//     switch (priority) {
//       case 'urgent': return 'bg-red-500/10 text-red-600 border-red-500/20';
//       case 'high': return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
//       case 'normal': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
//       case 'low': return 'bg-gray-500/10 text-gray-600 border-gray-500/20';
//       default: return 'bg-gray-500/10 text-gray-600 border-gray-500/20';
//     }
//   };
//
//   const getRecipientIcon = (recipient: string) => {
//     switch (recipient) {
//       case 'students': return <GraduationCap className="w-4 h-4" />;
//       case 'instructors': return <Users className="w-4 h-4" />;
//       case 'all': return <Bell className="w-4 h-4" />;
//       case 'individual': return <User className="w-4 h-4" />;
//       default: return <Bell className="w-4 h-4" />;
//     }
//   };
//
//   return (
//     <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
//       {/* Toast Notification */}
//       {toast && (
//         <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top-5 duration-300">
//           <div className={`flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl backdrop-blur-xl border ${toast.type === 'success'
//             ? 'bg-emerald-500/90 border-emerald-400/50 text-white'
//             : 'bg-red-500/90 border-red-400/50 text-white'
//             }`}>
//             {toast.type === 'success' ? (
//               <CheckCircle className="w-5 h-5" />
//             ) : (
//               <XCircle className="w-5 h-5" />
//             )}
//             <span className="font-medium">{toast.message}</span>
//           </div>
//         </div>
//       )}
//
//       <div className="max-w-7xl mx-auto">
//         {/* Header */}
//         <div className="mb-8">
//           <div className="flex items-center gap-3 mb-2">
//             <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
//               <Bell className="w-8 h-8 text-white" />
//             </div>
//             <div>
//               <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
//                 Admin Notification Center
//               </h1>
//               <p className="text-gray-600 mt-1">Send and manage notifications to students and instructors</p>
//             </div>
//           </div>
//         </div>
//
//         {/* Tabs */}
//         <div className="flex gap-2 mb-6">
//           <button
//             onClick={() => setActiveTab('send')}
//             className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${activeTab === 'send'
//               ? 'bg-white shadow-lg text-indigo-600 scale-105'
//               : 'bg-white/50 text-gray-600 hover:bg-white/80'
//               }`}
//           >
//             <Send className="w-5 h-5" />
//             Send Notification
//           </button>
//           <button
//             onClick={() => setActiveTab('history')}
//             className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${activeTab === 'history'
//               ? 'bg-white shadow-lg text-indigo-600 scale-105'
//               : 'bg-white/50 text-gray-600 hover:bg-white/80'
//               }`}
//           >
//             <Clock className="w-5 h-5" />
//             History ({notifications.length})
//           </button>
//         </div>
//
//         {/* Send Notification Form */}
//         {activeTab === 'send' && (
//           <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-8">
//             <form onSubmit={handleSendNotification} className="space-y-6">
//               {/* Notification Type Selector */}
//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-3">
//                   Notification Type
//                 </label>
//                 <div className="grid grid-cols-2 gap-4">
//                   <button
//                     type="button"
//                     onClick={() => {
//                       setNotificationType('broadcast');
//                       setSelectedUsers([]);
//                     }}
//                     className={`p-6 rounded-2xl border-2 transition-all duration-300 ${
//                       notificationType === 'broadcast'
//                         ? 'border-indigo-500 bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-xl scale-105'
//                         : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-lg'
//                     }`}
//                   >
//                     <Bell className={`w-8 h-8 mx-auto mb-2 ${notificationType === 'broadcast' ? 'text-white' : 'text-gray-400'}`} />
//                     <div className={`font-semibold ${notificationType === 'broadcast' ? 'text-white' : 'text-gray-700'}`}>
//                       Broadcast
//                     </div>
//                     <p className={`text-xs mt-1 ${notificationType === 'broadcast' ? 'text-white/80' : 'text-gray-500'}`}>
//                       Send to all users of a type
//                     </p>
//                   </button>
//                   <button
//                     type="button"
//                     onClick={() => setNotificationType('individual')}
//                     className={`p-6 rounded-2xl border-2 transition-all duration-300 ${
//                       notificationType === 'individual'
//                         ? 'border-indigo-500 bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-xl scale-105'
//                         : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-lg'
//                     }`}
//                   >
//                     <User className={`w-8 h-8 mx-auto mb-2 ${notificationType === 'individual' ? 'text-white' : 'text-gray-400'}`} />
//                     <div className={`font-semibold ${notificationType === 'individual' ? 'text-white' : 'text-gray-700'}`}>
//                       Individual
//                     </div>
//                     <p className={`text-xs mt-1 ${notificationType === 'individual' ? 'text-white/80' : 'text-gray-500'}`}>
//                       Send to specific users
//                     </p>
//                   </button>
//                 </div>
//               </div>
//
//               {/* Broadcast Recipient Selection */}
//               {notificationType === 'broadcast' && (
//                 <div>
//                   <label className="block text-sm font-semibold text-gray-700 mb-3">
//                     Select Recipients
//                   </label>
//                   <div className="grid grid-cols-3 gap-4">
//                     {[
//                       { value: 'students', label: 'Students', icon: GraduationCap, color: 'from-blue-500 to-cyan-500' },
//                       { value: 'instructors', label: 'Instructors', icon: Users, color: 'from-purple-500 to-pink-500' },
//                       { value: 'all', label: 'Everyone', icon: Bell, color: 'from-indigo-500 to-purple-500' },
//                     ].map((option) => (
//                       <button
//                         key={option.value}
//                         type="button"
//                         onClick={() => setRecipient(option.value as any)}
//                         className={`relative p-6 rounded-2xl border-2 transition-all duration-300 ${recipient === option.value
//                           ? 'border-indigo-500 bg-gradient-to-br ' + option.color + ' text-white shadow-xl scale-105'
//                           : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-lg'
//                           }`}
//                       >
//                         <option.icon className={`w-8 h-8 mx-auto mb-2 ${recipient === option.value ? 'text-white' : 'text-gray-400'}`} />
//                         <div className={`font-semibold ${recipient === option.value ? 'text-white' : 'text-gray-700'}`}>
//                           {option.label}
//                         </div>
//                       </button>
//                     ))}
//                   </div>
//                 </div>
//               )}
//
//               {/* Individual User Selection */}
//               {notificationType === 'individual' && (
//                 <div>
//                   <label className="block text-sm font-semibold text-gray-700 mb-3">
//                     Select User Type
//                   </label>
//                   <div className="grid grid-cols-2 gap-4 mb-4">
//                     <button
//                       type="button"
//                       onClick={() => setUserType('student')}
//                       className={`p-4 rounded-xl border-2 transition-all duration-300 ${
//                         userType === 'student'
//                           ? 'border-blue-500 bg-blue-50 text-blue-700'
//                           : 'border-gray-200 bg-white hover:border-gray-300'
//                       }`}
//                     >
//                       <GraduationCap className={`w-6 h-6 mx-auto mb-2 ${userType === 'student' ? 'text-blue-600' : 'text-gray-400'}`} />
//                       <div className="font-semibold">Students</div>
//                     </button>
//                     <button
//                       type="button"
//                       onClick={() => setUserType('instructor')}
//                       className={`p-4 rounded-xl border-2 transition-all duration-300 ${
//                         userType === 'instructor'
//                           ? 'border-purple-500 bg-purple-50 text-purple-700'
//                           : 'border-gray-200 bg-white hover:border-gray-300'
//                       }`}
//                     >
//                       <Users className={`w-6 h-6 mx-auto mb-2 ${userType === 'instructor' ? 'text-purple-600' : 'text-gray-400'}`} />
//                       <div className="font-semibold">Instructors</div>
//                     </button>
//                   </div>
//
//                   {/* User List */}
//                   <div className="border-2 border-gray-200 rounded-xl p-4">
//                     <div className="flex items-center justify-between mb-3">
//                       <label className="text-sm font-semibold text-gray-700">
//                         Select Users ({selectedUsers.length} selected)
//                       </label>
//                       <button
//                         type="button"
//                         onClick={handleSelectAllUsers}
//                         className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
//                       >
//                         {selectedUsers.length === filteredUsers.length && filteredUsers.length > 0 ? 'Deselect All' : 'Select All'}
//                       </button>
//                     </div>
//
//                     {/* Search Users */}
//                     <div className="relative mb-3">
//                       <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
//                       <input
//                         type="text"
//                         value={userSearchTerm}
//                         onChange={(e) => setUserSearchTerm(e.target.value)}
//                         placeholder="Search users..."
//                         className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm"
//                       />
//                     </div>
//
//                     {/* Users List */}
//                     {isLoadingUsers ? (
//                       <div className="text-center py-8 text-gray-500">
//                         <div className="w-6 h-6 border-3 border-gray-300 border-t-indigo-600 rounded-full animate-spin mx-auto mb-2" />
//                         Loading users...
//                       </div>
//                     ) : filteredUsers.length === 0 ? (
//                       <div className="text-center py-8 text-gray-500">
//                         <User className="w-8 h-8 mx-auto mb-2 opacity-50" />
//                         <p className="text-sm">No users found</p>
//                       </div>
//                     ) : (
//                       <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
//                         {filteredUsers.map((user) => (
//                           <label
//                             key={user.id}
//                             className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
//                           >
//                             <input
//                               type="checkbox"
//                               checked={selectedUsers.includes(user.id)}
//                               onChange={() => handleUserToggle(user.id)}
//                               className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
//                             />
//                             <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-semibold text-sm">
//                               {user.name?.charAt(0).toUpperCase() || 'U'}
//                             </div>
//                             <div className="flex-1 min-w-0">
//                               <p className="font-medium text-gray-900 truncate">{user.name || 'Unknown User'}</p>
//                               <p className="text-xs text-gray-500 truncate">{user.email}</p>
//                             </div>
//                           </label>
//                         ))}
//                       </div>
//                     )}
//                   </div>
//                 </div>
//               )}
//
//               {/* Priority Selection */}
//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-3">
//                   Priority Level
//                 </label>
//                 <div className="grid grid-cols-4 gap-3">
//                   {[
//                     { value: 'low', label: 'Low', color: 'gray' },
//                     { value: 'normal', label: 'Normal', color: 'blue' },
//                     { value: 'high', label: 'High', color: 'orange' },
//                     { value: 'urgent', label: 'Urgent', color: 'red' },
//                   ].map((option) => (
//                     <button
//                       key={option.value}
//                       type="button"
//                       onClick={() => setPriority(option.value as any)}
//                       className={`px-4 py-3 rounded-xl font-semibold transition-all duration-200 ${
//                         priority === option.value
//                           ? `bg-${option.color}-500 text-white shadow-lg scale-105`
//                           : `bg-${option.color}-100 text-${option.color}-700 hover:bg-${option.color}-200`
//                       }`}
//                     >
//                       {option.label}
//                     </button>
//                   ))}
//                 </div>
//               </div>
//
//               {/* Title Input */}
//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                   Notification Title
//                 </label>
//                 <input
//                   type="text"
//                   value={title}
//                   onChange={(e) => setTitle(e.target.value)}
//                   placeholder="Enter notification title..."
//                   className="w-full px-5 py-4 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all duration-200 bg-white/50 backdrop-blur"
//                   required
//                 />
//               </div>
//
//               {/* Message Input */}
//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                   Message
//                 </label>
//                 <textarea
//                   value={message}
//                   onChange={(e) => setMessage(e.target.value)}
//                   placeholder="Write your message here..."
//                   rows={6}
//                   className="w-full px-5 py-4 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all duration-200 resize-none bg-white/50 backdrop-blur"
//                   required
//                 />
//                 <div className="flex items-center justify-between mt-2 text-sm">
//                   <span className="text-gray-500">{message.length} characters</span>
//                   <span className="text-gray-400">Be clear and concise</span>
//                 </div>
//               </div>
//
//               {/* Submit Button */}
//               <button
//                 type="submit"
//                 disabled={isSending}
//                 className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold py-5 rounded-xl transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-3"
//               >
//                 {isSending ? (
//                   <>
//                     <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
//                     Sending...
//                   </>
//                 ) : (
//                   <>
//                     <Send className="w-5 h-5" />
//                     Send to {notificationType === 'individual' ? `${selectedUsers.length} User${selectedUsers.length !== 1 ? 's' : ''}` : recipient.charAt(0).toUpperCase() + recipient.slice(1)}
//                   </>
//                 )}
//               </button>
//             </form>
//           </div>
//         )}
//
//         {/* Notification History */}
//         {activeTab === 'history' && (
//           <div className="space-y-6">
//             {/* Filters */}
//             <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 p-6">
//               <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//                 {/* Search */}
//                 <div className="relative">
//                   <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
//                   <input
//                     type="text"
//                     value={searchTerm}
//                     onChange={(e) => setSearchTerm(e.target.value)}
//                     placeholder="Search notifications..."
//                     className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all"
//                   />
//                 </div>
//
//                 {/* Recipient Filter */}
//                 <div className="relative">
//                   <Filter className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
//                   <select
//                     value={filterRecipient}
//                     onChange={(e) => setFilterRecipient(e.target.value)}
//                     className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all appearance-none bg-white"
//                   >
//                     <option value="all">All Recipients</option>
//                     <option value="students">Students</option>
//                     <option value="instructors">Instructors</option>
//                     <option value="individual">Individual</option>
//                   </select>
//                 </div>
//
//                 {/* Priority Filter */}
//                 <div className="relative">
//                   <AlertCircle className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
//                   <select
//                     value={filterPriority}
//                     onChange={(e) => setFilterPriority(e.target.value)}
//                     className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all appearance-none bg-white"
//                   >
//                     <option value="all">All Priorities</option>
//                     <option value="urgent">Urgent</option>
//                     <option value="high">High</option>
//                     <option value="normal">Normal</option>
//                     <option value="low">Low</option>
//                   </select>
//                 </div>
//               </div>
//             </div>
//
//             {/* Notifications List */}
//             <div className="space-y-4">
//               {filteredNotifications.length === 0 ? (
//                 <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 p-12 text-center">
//                   <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
//                   <h3 className="text-xl font-semibold text-gray-600 mb-2">No notifications found</h3>
//                   <p className="text-gray-500">Start sending notifications to see them here</p>
//                 </div>
//               ) : (
//                 filteredNotifications.map((notif) => (
//                   <div
//                     key={notif.id}
//                     className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-lg border border-white/20 p-6 hover:shadow-2xl transition-all duration-300 group"
//                   >
//                     <div className="flex items-start justify-between gap-4">
//                       <div className="flex-1">
//                         <div className="flex items-center gap-3 mb-3 flex-wrap">
//                           <span className={`px-3 py-1 rounded-lg text-xs font-semibold border ${getPriorityColor(notif.priority)}`}>
//                             {notif.priority?.toUpperCase()}
//                           </span>
//                           <span className="flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-100 text-indigo-700">
//                             {getRecipientIcon(notif.recipient)}
//                             {notif.recipient === 'individual' ? 'Individual' : notif.recipient.charAt(0).toUpperCase() + notif.recipient.slice(1)}
//                           </span>
//                           <span className="text-xs text-gray-500 flex items-center gap-1">
//                             <Clock className="w-3 h-3" />
//                             {notif.createdAt?.toLocaleDateString()} {notif.createdAt?.toLocaleTimeString()}
//                           </span>
//                         </div>
//                         <h3 className="text-xl font-bold text-gray-800 mb-2">{notif.title}</h3>
//                         <p className="text-gray-600 leading-relaxed mb-3">{notif.message}</p>
//                         <div className="flex items-center gap-4 text-sm text-gray-500">
//                           <span className="flex items-center gap-1">
//                             <Eye className="w-4 h-4" />
//                             {notif.readCount || 0} read
//                           </span>
//                           <span className="flex items-center gap-1">
//                             <Users className="w-4 h-4" />
//                             {notif.totalRecipients || 0} recipient{notif.totalRecipients !== 1 ? 's' : ''}
//                           </span>
//                           <span>Sent by {notif.sentByName}</span>
//                         </div>
//                       </div>
//                       <button
//                         onClick={() => handleDelete(notif.id)}
//                         className="p-3 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-all duration-200 opacity-0 group-hover:opacity-100"
//                       >
//                         <Trash2 className="w-5 h-5" />
//                       </button>
//                     </div>
//                   </div>
//                 ))
//               )}
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };
//
// export default NotificationSystem;
//
