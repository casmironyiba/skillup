'use client';

import React, { useEffect, useRef } from 'react';
import { Bell, X, CheckCheck, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/hooks/useNotifications';

const NotificationBell = () => {
  const { user, userType } = useAuth();
  const [isOpen, setIsOpen] = React.useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // FIX: store the unsubscribe fn in a ref so we can clean it up
  // without it being a useEffect dependency
  const unsubscribeRef = useRef<(() => void) | null>(null);

  const {
    notifications,
    unreadCount,
    isLoading,
    fetchNotificationsByRole,
    markAsRead,
    markAllAsRead,
    deleteUserNotification,
  } = useNotifications();

  console.log(notifications)
// const { user, userType } = useAuth();
console.log('Bell auth state:', { uid: user?.uid, userType });
  // ─── Subscribe to realtime notifications ─────

  useEffect(() => {
    if (!user?.uid || !userType) return;

    // Clean up any previous listener first
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    // FIX: do NOT include fetchNotificationsByRole in the dependency array.
    // The function is recreated on every render due to useCallback chain
    // instability in the hook, which causes this effect to:
    //   1. Subscribe → gets data
    //   2. Immediately unsubscribe (cleanup)
    //   3. Resubscribe → snapshot fires with [] before Firestore responds
    // Result: notifications always appears empty.
    // Solution: only re-run when uid or userType actually changes.
    unsubscribeRef.current = fetchNotificationsByRole(
      user.uid,
      userType as 'student' | 'instructor' | 'admin'
    );

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, userType]);
  // ↑ fetchNotificationsByRole intentionally omitted — uid + userType
  //   are the only real triggers for resubscribing.

  // ─── Close on outside click ───────────────────

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // ─── Handlers ─────────────────────────────────

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(prev => !prev);
  };

  const handleMarkAsRead = async (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await markAsRead(notificationId);
  };

  const handleMarkAllAsRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (user?.uid) await markAllAsRead(user.uid);
  };

  const handleDelete = async (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteUserNotification(notificationId);
  };

  // ─── Helpers ──────────────────────────────────

  const formatTimestamp = (timestamp: Date) => {
    const diff = Date.now() - new Date(timestamp).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const getSenderRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-purple-100 text-purple-600';
      case 'instructor': return 'bg-blue-100 text-blue-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  const getPriorityDot = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'normal': return 'bg-blue-500';
      default: return 'bg-gray-400';
    }
  };

  // ─── Render ───────────────────────────────────

  return (
    <div className="relative" ref={dropdownRef}>

      {/* Bell Button */}
      <button
        onClick={handleToggle}
        type="button"
        className={`relative p-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 hover:scale-105 group ${
          isOpen ? 'scale-95 bg-gray-100/80' : ''
        }`}
      >
        <Bell className={`w-5 h-5 transition-all duration-300 ${
          isOpen ? 'text-blue-600 rotate-12' : 'text-gray-600 group-hover:text-blue-600'
        }`} />

        {/* Badge */}
        {unreadCount > 0 && (
          <>
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          </>
        )}
      </button>

      {/* Dropdown */}
      <div
        className={`absolute right-0 mt-3 w-96 bg-white rounded-2xl shadow-2xl border border-gray-200/50 z-[9999] overflow-hidden transition-all duration-300 ease-out origin-top-right ${
          isOpen
            ? 'opacity-100 scale-100 translate-y-0'
            : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 px-4 py-3 border-b border-gray-200/50 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-gray-800">Notifications</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {isLoading
                ? 'Loading...'
                : unreadCount > 0
                ? `${unreadCount} unread`
                : 'All caught up!'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                type="button"
                className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium transition-all duration-200 hover:scale-105 active:scale-95"
              >
                <CheckCheck className="w-4 h-4" />
                Mark all read
              </button>
            )}
            <button
              onClick={() => setIsOpen(false)}
              type="button"
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-100">
          {isLoading ? (
            <div className="py-12 text-center">
              <div className="w-8 h-8 border-2 border-gray-200 border-t-blue-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-gray-500 text-sm">Loading notifications...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-12 text-center">
              <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm font-medium">No notifications yet</p>
              <p className="text-gray-400 text-xs mt-1">You're all caught up!</p>
            </div>
          ) : (
            notifications.map((notification, index) => (
              <div
                key={notification.id}
                className={`px-4 py-3 hover:bg-gray-50 transition-all duration-200 ${
                  !notification.isRead ? 'bg-blue-50/40' : ''
                }`}
                style={{ animation: `slideIn 0.3s ease-out ${index * 0.04}s both` }}
              >
                <div className="flex items-start gap-3">
                  {/* Priority dot */}
                  <div className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${getPriorityDot(notification.priority)}`} />

                  <div className="flex-1 min-w-0">
                    {/* Role badge + unread indicator */}
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getSenderRoleColor(notification.createdByRole)}`}>
                        {notification.createdByRole}
                      </span>
                      {!notification.isRead && (
                        <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                      )}
                      {notification.priority === 'urgent' && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-red-100 text-red-600">
                          Urgent
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h4 className={`text-sm mb-0.5 ${!notification.isRead ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                      {notification.title}
                    </h4>

                    {/* Message */}
                    <p className="text-xs text-gray-500 mb-2 line-clamp-2 leading-relaxed">
                      {notification.message}
                    </p>

                    {/* Footer row */}
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-400">
                        <span className="font-medium text-gray-500">{notification.createdByName}</span>
                        <span className="mx-1">·</span>
                        <span>{formatTimestamp(notification.createdAt)}</span>
                      </p>

                      <div className="flex items-center gap-2">
                        {!notification.isRead && (
                          <button
                            onClick={(e) => handleMarkAsRead(notification.id, e)}
                            type="button"
                            className="text-blue-600 hover:text-blue-700 text-xs font-medium transition-all duration-200 hover:scale-105 active:scale-95"
                          >
                            Mark read
                          </button>
                        )}
                        <button
                          onClick={(e) => handleDelete(notification.id, e)}
                          type="button"
                          className="text-gray-300 hover:text-red-500 transition-all duration-200 hover:scale-110 active:scale-90"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-100">
            <button
              type="button"
              className="w-full text-center text-sm text-blue-600 hover:text-blue-700 font-medium transition-all duration-200 hover:scale-105 active:scale-95"
            >
              View all notifications
            </button>
          </div>
        )}
      </div>

      {/* Animations */}
      <style jsx>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(16px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
};

export default NotificationBell;
