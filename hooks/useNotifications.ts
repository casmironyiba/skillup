'use client';

import { useState, useEffect, useCallback } from 'react';

// ─────────────────────────────────────────────
// Types (unchanged)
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

const POLL_MS = 10_000;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', ...init });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error ?? json?.message ?? 'Request failed');
  return json as T;
}

const withDate = <T extends { createdAt: any }>(n: T) => ({ ...n, createdAt: new Date(n.createdAt) });

// Poll-based replacement for onSnapshot. Runs once immediately, then on an interval
// (skipped while the tab is hidden) and again when the tab becomes visible.
// Returns an unsubscribe function, like onSnapshot did.
function poll<T>(
  load: (signal: AbortSignal) => Promise<T>,
  onData: (data: T) => void,
  onError?: (err: Error) => void,
  intervalMs = POLL_MS
) {
  let stopped = false;
  let controller: AbortController | null = null;

  const tick = async (force = false) => {
    if (stopped) return;
    if (!force && document.visibilityState === 'hidden') return;
    controller?.abort();
    controller = new AbortController();
    try {
      const data = await load(controller.signal);
      if (!stopped) onData(data);
    } catch (err: any) {
      if (err?.name !== 'AbortError' && !stopped) onError?.(err);
    }
  };

  const onVisible = () => {
    if (document.visibilityState === 'visible') tick();
  };

  tick(true);
  const id = setInterval(tick, intervalMs);
  document.addEventListener('visibilitychange', onVisible);

  return () => {
    stopped = true;
    controller?.abort();
    clearInterval(id);
    document.removeEventListener('visibilitychange', onVisible);
  };
}

// ─────────────────────────────────────────────
// Module-level listeners (same names and signatures as before).
// The uid argument is kept for compatibility; the server uses the session.
// ─────────────────────────────────────────────

type UserFilter = 'unread' | 'individual' | 'broadcast' | undefined;
type OnUserData = (notifs: UserNotification[], unreadCount?: number) => void;

function listenUser(filter: UserFilter, onData: OnUserData, onError?: (err: Error) => void) {
  return poll(
    async (signal) => {
      const qs = filter ? `?filter=${filter}` : '';
      const { notifications, unreadCount } = await api<{ notifications: any[]; unreadCount: number }>(
        `/api/notifications${qs}`,
        { signal }
      );
      return { notifs: notifications.map(withDate) as UserNotification[], unreadCount };
    },
    ({ notifs, unreadCount }) => onData(notifs, unreadCount),
    onError
  );
}

function listenAdmin(
  filters: AdminNotificationFilters,
  onData: (notifs: AdminNotification[]) => void,
  onError?: (err: Error) => void
) {
  return poll(async (signal) => fetchAdminList(filters, signal), onData, onError);
}

async function fetchAdminList(filters: AdminNotificationFilters, signal?: AbortSignal) {
  const qs = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => !!v) as [string, string][]
  ).toString();
  const { notifications } = await api<{ notifications: any[] }>(`/api/notifications/admin${qs ? `?${qs}` : ''}`, { signal });
  return notifications.map(withDate) as AdminNotification[];
}

export const listenUserNotifications = (_uid: string, onData: OnUserData, onError?: (e: Error) => void) =>
  listenUser(undefined, onData, onError);

export const listenStudentNotifications = listenUserNotifications;
export const listenInstructorNotifications = listenUserNotifications;

export const listenUnreadNotifications = (_uid: string, onData: OnUserData, onError?: (e: Error) => void) =>
  listenUser('unread', onData, onError);

export const listenIndividualNotifications = (_uid: string, onData: OnUserData, onError?: (e: Error) => void) =>
  listenUser('individual', onData, onError);

export const listenBroadcastNotifications = (_uid: string, onData: OnUserData, onError?: (e: Error) => void) =>
  listenUser('broadcast', onData, onError);

export const listenAdminNotifications = (onData: (n: AdminNotification[]) => void, onError?: (e: Error) => void) =>
  listenAdmin({}, onData, onError);

export const listenAdminNotificationsByRecipient = (
  recipient: 'students' | 'instructors' | 'all' | 'individual',
  onData: (n: AdminNotification[]) => void,
  onError?: (e: Error) => void
) => listenAdmin({ recipient }, onData, onError);

export const listenAdminNotificationsByPriority = (
  priority: 'low' | 'normal' | 'high' | 'urgent',
  onData: (n: AdminNotification[]) => void,
  onError?: (e: Error) => void
) => listenAdmin({ priority }, onData, onError);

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

  // Stable callbacks (only setState refs inside)
  const onUserData = useCallback((notifs: UserNotification[], unread?: number) => {
    setNotifications(notifs);
    setUnreadCount(unread ?? notifs.filter((n) => !n.isRead).length);
    setIsLoading(false);
    setError(null);
  }, []);

  const onAdminData = useCallback((notifs: AdminNotification[]) => {
    setAdminNotifications(notifs);
    setIsLoading(false);
    setError(null);
  }, []);

  const onErr = useCallback((err: Error) => {
    setError(err.message);
    setIsLoading(false);
  }, []);

  // ─── Meta data (logs, user counts, instructor courses) ───

  const loadData = useCallback(async () => {
    if (!userId || !userName || !userType) return;
    try {
      const data = await api<{ logs: any[]; userCounts: { students: number; instructors: number }; courses: any[] }>(
        '/api/notifications/meta'
      );
      setLogs((data.logs ?? []).map(withDate));
      if (userType === 'admin') setUserCounts(data.userCounts ?? { students: 0, instructors: 0 });
      else if (userType === 'instructor') setCourses(data.courses ?? []);
    } catch (err) {
      console.error('Error loading notification data:', err);
    } finally {
      setInitialLoading(false);
    }
  }, [userId, userName, userType]);

  useEffect(() => {
    if (userId && userName && userType) loadData();
    else setInitialLoading(false);
  }, [loadData, userId, userName, userType]);

  // ─── Live (polling) fetchers: each returns an unsubscribe function ───

  const fetchUserNotifications = useCallback((uid: string) => {
    setIsLoading(true);
    return listenUserNotifications(uid, onUserData, onErr);
  }, [onUserData, onErr]);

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

  const fetchNotificationsByRole = useCallback(
    (uid: string, role: NotificationRole) => {
      setIsLoading(true);
      if (role === 'admin') return listenAdminNotifications(onAdminData, onErr);
      return listenUserNotifications(uid, onUserData, onErr); // student, instructor, fallback
    },
    [onUserData, onAdminData, onErr]
  );

  // ─── One-time fetchers ────────────────────────

  const getUserNotificationsOnce = useCallback(async (_uid: string): Promise<UserNotification[]> => {
    try {
      const { notifications } = await api<{ notifications: any[] }>('/api/notifications');
      return notifications.map(withDate) as UserNotification[];
    } catch (err: any) {
      setError(err.message);
      return [];
    }
  }, []);

  const getAdminNotificationsOnce = useCallback(
    async (filters: AdminNotificationFilters = {}): Promise<AdminNotification[]> => {
      try {
        return await fetchAdminList(filters);
      } catch (err: any) {
        setError(err.message);
        return [];
      }
    }, []);

  // ─── Actions ─────────────────────────────────
  // Sender identity comes from the session on the server, not from the client.

  const send = useCallback(
    async (data: SendNotificationData): Promise<{ success: boolean; message: string }> => {
      if (!userId || !userName || !userType) {
        return { success: false, message: 'userId, userName and userType are required' };
      }
      setIsSending(true);
      try {
        const res = await fetch('/api/notifications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const json = await res.json().catch(() => null);
        const result = {
          success: res.ok && json?.success !== false,
          message: json?.message ?? (res.ok ? 'Notification sent' : 'Failed to send notification'),
        };
        if (result.success) await loadData();
        return result;
      } catch {
        return { success: false, message: 'Failed to send notification' };
      } finally {
        setIsSending(false);
      }
    }, [userId, userName, userType, loadData]);

  // Updates are applied locally right away (onSnapshot used to do this),
  // and the server returns the authoritative unread count.

  const markAsRead = useCallback(async (notificationId: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)));
    try {
      const { unreadCount } = await api<{ unreadCount: number }>(`/api/notifications/${notificationId}`, { method: 'PATCH' });
      setUnreadCount(unreadCount);
    } catch (err: any) { setError(err.message); }
  }, []);

  const markAllAsRead = useCallback(async (_uid?: string) => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await api('/api/notifications/read-all', { method: 'POST' });
    } catch (err: any) { setError(err.message); }
  }, []);

  const deleteUserNotification = useCallback(async (notificationId: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
    try {
      const { unreadCount } = await api<{ unreadCount: number }>(`/api/notifications/${notificationId}`, { method: 'DELETE' });
      setUnreadCount(unreadCount);
    } catch (err: any) { setError(err.message); }
  }, []);

  const deleteAdminNotification = useCallback(async (adminNotifId: string) => {
    setAdminNotifications((prev) => prev.filter((n) => n.id !== adminNotifId));
    try {
      await api(`/api/notifications/admin/${adminNotifId}`, { method: 'DELETE' });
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
