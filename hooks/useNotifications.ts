'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  sendNotification,
  getNotificationLogs,
  getUserCounts,
  getInstructorCourses,
} from '@/actions/notifications';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  writeBatch,
  Timestamp,
  QueryConstraint,
} from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export interface UserNotification {
  id: string;
  userId: string;
  type: 'admin' | 'instructor';
  sourceId: string;
  title: string;
  message: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  recipient: 'students' | 'instructors' | 'all' | 'individual';
  notificationType: 'broadcast' | 'individual';
  isRead: boolean;
  createdAt: Date;
  createdBy: string;
  createdByName: string;
  createdByRole: 'admin' | 'instructor';
}

export interface AdminNotification {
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
  notificationType: 'broadcast' | 'individual';
  userType?: 'student' | 'instructor' | null;
  selectedUsers?: string[] | null;
}

export interface AdminNotificationFilters {
  recipient?: 'students' | 'instructors' | 'all' | 'individual';
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  notificationType?: 'broadcast' | 'individual';
  userType?: 'student' | 'instructor';
}

export type NotificationRole = 'student' | 'instructor' | 'admin';

export interface SendNotificationData {
  recipientType: 'students' | 'instructors' | 'course-students' | 'all';
  title: string;
  message: string;
  priority: string;
  courseId?: string;
}

export interface UseNotificationsOptions {
  userId?: string;
  userName?: string;
  userType?: 'admin' | 'instructor' | 'student';
}

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

const parseUserNotif = (docSnap: any): UserNotification => ({
  id: docSnap.id,
  ...docSnap.data(),
  createdAt: docSnap.data().createdAt?.toDate?.() ?? new Date(),
});

const parseAdminNotif = (docSnap: any): AdminNotification => ({
  id: docSnap.id,
  ...docSnap.data(),
  createdAt: docSnap.data().createdAt?.toDate?.() ?? new Date(),
});

// ─────────────────────────────────────────────
// Module-level listener functions
// Defined OUTSIDE the hook — never recreated on render.
// Accept callbacks so the hook can wire its own state setters.
// ─────────────────────────────────────────────

export function listenUserNotifications(
  uid: string,
  onData: (notifs: UserNotification[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'userNotifications'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => onData(snap.docs.map(parseUserNotif)), onError);
}

export function listenStudentNotifications(
  uid: string,
  onData: (notifs: UserNotification[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'userNotifications'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
    // NOTE: 'recipient' in [...] filter removed intentionally.
    // Instructor notifications store type:'instructor' not recipient:'students'.
    // Filtering by recipient would exclude instructor-sent notifs from student bell.
    // All userNotifications docs for this userId are already correctly targeted
    // because the sender only creates docs for the intended recipients.
  );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map(parseUserNotif)),
    (err) => { console.error('Firestore student listener error:', err); onError?.(err); }
  );
}

export function listenInstructorNotifications(
  uid: string,
  onData: (notifs: UserNotification[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'userNotifications'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
    // Same reasoning as student — filter by userId only, not recipient field
  );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map(parseUserNotif)),
    (err) => { console.error('Firestore instructor listener error:', err); onError?.(err); }
  );
}

export function listenAdminNotifications(
  onData: (notifs: AdminNotification[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'notifications'),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => onData(snap.docs.map(parseAdminNotif)), onError);
}

export function listenUnreadNotifications(
  uid: string,
  onData: (notifs: UserNotification[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'userNotifications'),
    where('userId', '==', uid),
    where('isRead', '==', false),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => onData(snap.docs.map(parseUserNotif)), onError);
}

export function listenIndividualNotifications(
  uid: string,
  onData: (notifs: UserNotification[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'userNotifications'),
    where('userId', '==', uid),
    where('notificationType', '==', 'individual'),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => onData(snap.docs.map(parseUserNotif)), onError);
}

export function listenBroadcastNotifications(
  uid: string,
  onData: (notifs: UserNotification[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'userNotifications'),
    where('userId', '==', uid),
    where('notificationType', '==', 'broadcast'),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => onData(snap.docs.map(parseUserNotif)), onError);
}

export function listenAdminNotificationsByRecipient(
  recipient: 'students' | 'instructors' | 'all' | 'individual',
  onData: (notifs: AdminNotification[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'notifications'),
    where('recipient', '==', recipient),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => onData(snap.docs.map(parseAdminNotif)), onError);
}

export function listenAdminNotificationsByPriority(
  priority: 'low' | 'normal' | 'high' | 'urgent',
  onData: (notifs: AdminNotification[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'notifications'),
    where('priority', '==', priority),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => onData(snap.docs.map(parseAdminNotif)), onError);
}

// ─────────────────────────────────────────────
// Main Hook
// ─────────────────────────────────────────────

export const useNotifications = (options: UseNotificationsOptions = {}) => {
  const { userId, userName, userType } = options;

  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [userCounts, setUserCounts] = useState({ students: 0, instructors: 0 });
  const [courses, setCourses] = useState<any[]>([]);

  // ─── Shared callbacks wired to state ─────────
  // These are stable because they only reference setState functions
  // which React guarantees to be stable across renders.

  const onUserData = useCallback((notifs: UserNotification[]) => {
    setNotifications(notifs);
    setUnreadCount(notifs.filter(n => !n.isRead).length);
    setIsLoading(false);
  }, []); // ✅ setState refs are stable — empty deps is correct

  const onAdminData = useCallback((notifs: AdminNotification[]) => {
    setAdminNotifications(notifs);
    setIsLoading(false);
  }, []); // ✅ stable

  const onErr = useCallback((err: Error) => {
    setError(err.message);
    setIsLoading(false);
  }, []); // ✅ stable

  // ─── Server-action data loader ────────────────

  const loadData = useCallback(async () => {
    if (!userId || !userName || !userType) return;
    try {
      const logsData = await getNotificationLogs(userId, userType);
      setLogs(logsData ?? []);
      if (userType === 'admin') {
        const counts = await getUserCounts();
        setUserCounts(counts ?? { students: 0, instructors: 0 });
      } else if (userType === 'instructor') {
        const coursesData = await getInstructorCourses(userId);
        setCourses(coursesData ?? []);
      }
    } catch (err) {
      console.error('Error loading notification data:', err);
    } finally {
      setInitialLoading(false);
    }
  }, [userId, userName, userType]);

  useEffect(() => {
    if (userId && userName && userType) {
      loadData();
    } else {
      setInitialLoading(false);
    }
  }, [loadData]);

  // ─── Fetch functions ──────────────────────────
  // Each one calls a module-level function (stable, never recreated)
  // and passes the stable onUserData / onAdminData / onErr callbacks.
  // Every useCallback here has genuinely empty deps — no hook-level
  // functions in the dependency chain at all.

  const fetchUserNotifications = useCallback((uid: string) => {
    setIsLoading(true);
    return listenUserNotifications(uid, onUserData, onErr);
  }, [onUserData, onErr]); // stable — onUserData/onErr have [] deps

  const fetchUnreadNotifications = useCallback((uid: string) => {
    return listenUnreadNotifications(uid, onUserData, onErr);
  }, [onUserData, onErr]);

  const fetchAllAdminNotifications = useCallback(() => {
    setIsLoading(true);
    return listenAdminNotifications(onAdminData, onErr);
  }, [onAdminData, onErr]);

  const fetchAdminNotificationsByRecipient = useCallback(
    (recipient: 'students' | 'instructors' | 'all' | 'individual') => {
      setIsLoading(true);
      return listenAdminNotificationsByRecipient(recipient, onAdminData, onErr);
    }, [onAdminData, onErr]);

  const fetchAdminNotificationsByPriority = useCallback(
    (priority: 'low' | 'normal' | 'high' | 'urgent') => {
      setIsLoading(true);
      return listenAdminNotificationsByPriority(priority, onAdminData, onErr);
    }, [onAdminData, onErr]);

  const fetchStudentNotifications = useCallback((uid: string) => {
    setIsLoading(true);
    return listenStudentNotifications(uid, onUserData, onErr);
  }, [onUserData, onErr]);

  const fetchInstructorNotifications = useCallback((uid: string) => {
    setIsLoading(true);
    return listenInstructorNotifications(uid, onUserData, onErr);
  }, [onUserData, onErr]);

  const fetchIndividualNotifications = useCallback((uid: string) => {
    setIsLoading(true);
    return listenIndividualNotifications(uid, onUserData, onErr);
  }, [onUserData, onErr]);

  const fetchBroadcastNotifications = useCallback((uid: string) => {
    setIsLoading(true);
    return listenBroadcastNotifications(uid, onUserData, onErr);
  }, [onUserData, onErr]);

  // FIX: calls module-level listen* functions DIRECTLY
  // — NOT the hook-level fetch* wrappers above.
  // This breaks the closure chain entirely.
  const fetchNotificationsByRole = useCallback(
    (uid: string, role: NotificationRole) => {
      setIsLoading(true);
      if (role === 'admin') return listenAdminNotifications(onAdminData, onErr);
      if (role === 'student') return listenStudentNotifications(uid, onUserData, onErr);
      if (role === 'instructor') return listenInstructorNotifications(uid, onUserData, onErr);
      return listenUserNotifications(uid, onUserData, onErr); // fallback
    },
    [onUserData, onAdminData, onErr] // ✅ all three are stable ([] deps)
  );

  // ─── One-time fetchers ────────────────────────

  const getUserNotificationsOnce = useCallback(
    async (uid: string): Promise<UserNotification[]> => {
      try {
        const q = query(
          collection(db, 'userNotifications'),
          where('userId', '==', uid),
          orderBy('createdAt', 'desc')
        );
        return (await getDocs(q)).docs.map(parseUserNotif);
      } catch (err: any) {
        setError(err.message);
        return [];
      }
    }, []);

  const getAdminNotificationsOnce = useCallback(
    async (filters?: AdminNotificationFilters): Promise<AdminNotification[]> => {
      try {
        const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
        if (filters?.recipient) constraints.unshift(where('recipient', '==', filters.recipient));
        if (filters?.priority) constraints.unshift(where('priority', '==', filters.priority));
        if (filters?.notificationType) constraints.unshift(where('notificationType', '==', filters.notificationType));
        if (filters?.userType) constraints.unshift(where('userType', '==', filters.userType));
        const q = query(collection(db, 'notifications'), ...constraints);
        return (await getDocs(q)).docs.map(parseAdminNotif);
      } catch (err: any) {
        setError(err.message);
        return [];
      }
    }, []);

  // ─── Actions ─────────────────────────────────

  const send = useCallback(
    async (data: SendNotificationData): Promise<{ success: boolean; message: string }> => {
      if (!userId || !userName || !userType) {
        return { success: false, message: 'userId, userName and userType are required' };
      }
      setIsSending(true);
      try {
        const result = await sendNotification({
          ...data,
          senderId: userId,
          senderName: userName,
          senderRole: userType,
        });
        if (result.success) await loadData();
        return result;
      } catch (err) {
        return { success: false, message: 'Failed to send notification' };
      } finally {
        setIsSending(false);
      }
    }, [userId, userName, userType, loadData]);

  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await updateDoc(doc(db, 'userNotifications', notificationId), {
        isRead: true,
        readAt: Timestamp.now(),
      });
    } catch (err: any) { setError(err.message); }
  }, []);

  const markAllAsRead = useCallback(async (uid: string) => {
    try {
      const q = query(
        collection(db, 'userNotifications'),
        where('userId', '==', uid),
        where('isRead', '==', false)
      );
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.docs.forEach(d => batch.update(d.ref, { isRead: true, readAt: Timestamp.now() }));
      await batch.commit();
    } catch (err: any) { setError(err.message); }
  }, []);

  const deleteUserNotification = useCallback(async (notificationId: string) => {
    try {
      await deleteDoc(doc(db, 'userNotifications', notificationId));
    } catch (err: any) { setError(err.message); }
  }, []);

  const deleteAdminNotification = useCallback(async (adminNotifId: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', adminNotifId));
      const q = query(
        collection(db, 'userNotifications'),
        where('sourceId', '==', adminNotifId)
      );
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.docs.forEach(d => batch.delete(d.ref));
      await batch.commit();
    } catch (err: any) { setError(err.message); }
  }, []);

  return {
    notifications,
    adminNotifications,
    unreadCount,
    isLoading,
    isSending,
    initialLoading,
    error,
    logs,
    userCounts,
    courses,
    fetchUserNotifications,
    fetchUnreadNotifications,
    fetchAllAdminNotifications,
    fetchAdminNotificationsByRecipient,
    fetchAdminNotificationsByPriority,
    fetchStudentNotifications,
    fetchInstructorNotifications,
    fetchNotificationsByRole,
    fetchIndividualNotifications,
    fetchBroadcastNotifications,
    getUserNotificationsOnce,
    getAdminNotificationsOnce,
    send,
    markAsRead,
    markAllAsRead,
    deleteUserNotification,
    deleteAdminNotification,
    refresh: loadData,
  };
};
