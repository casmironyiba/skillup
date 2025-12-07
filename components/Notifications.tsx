import React, { useState, useEffect } from 'react';
import { Bell, X, CheckCheck, Trash2 } from 'lucide-react';

// Types
interface Notification {
  id: number;
  title: string;
  message: string;
  sender: string;
  senderRole: 'instructor' | 'admin' | 'student';
  timestamp: Date;
  isRead: boolean;
  type: 'assignment' | 'grade' | 'update' | 'announcement';
}

const NotificationBell = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Mock function to fetch notifications
  // Replace this with your actual server action
  const fetchNotifications = async () => {
    try {
      // Example: const data = await getNotifications();
      
      // Mock data for demonstration
      const mockNotifications: Notification[] = [
        {
          id: 1,
          title: "New Assignment Posted",
          message: "Your instructor has posted a new assignment for Course 101",
          sender: "Dr. Smith",
          senderRole: "instructor",
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
          isRead: false,
          type: "assignment"
        },
        {
          id: 2,
          title: "Course Update",
          message: "The deadline for Project 2 has been extended",
          sender: "Admin",
          senderRole: "admin",
          timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000),
          isRead: false,
          type: "update"
        },
        {
          id: 3,
          title: "Grade Posted",
          message: "Your assignment has been graded",
          sender: "Dr. Johnson",
          senderRole: "instructor",
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
          isRead: true,
          type: "grade"
        }
      ];
      
      setNotifications(mockNotifications);
      const unread = mockNotifications.filter(n => !n.isRead).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(!isOpen);
  };

  const markAsRead = async (notificationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      // Example: await markNotificationRead(notificationId);
      
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      // Example: await markAllNotificationsRead();
      
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const deleteNotification = async (notificationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      // Example: await deleteNotificationById(notificationId);
      
      const notification = notifications.find(n => n.id === notificationId);
      if (notification && !notification.isRead) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const formatTimestamp = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'assignment': return 'bg-blue-100 text-blue-600';
      case 'grade': return 'bg-green-100 text-green-600';
      case 'update': return 'bg-purple-100 text-purple-600';
      case 'announcement': return 'bg-orange-100 text-orange-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      if (isOpen) setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      {/* Notification Button */}
      <button 
        onClick={handleToggle}
        type="button"
        className={`relative p-2.5 rounded-xl  bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 hover:scale-105 group ${
          isOpen ? 'scale-95 bg-gray-100/80' : ''
        }`}
      >
        <Bell className={`w-5 h-5 transition-all duration-300 ${
          isOpen ? 'text-blue-600 rotate-12' : 'text-gray-600 group-hover:text-blue-600'
        }`} />
        
        {/* Notification Badge */}
        {unreadCount > 0 && (
          <>
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-white animate-[bounce_1s_ease-in-out_infinite]">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          </>
        )}
      </button>

      {/* Notification Dropdown */}
      <div 
        className={`absolute left-[-50px] mt-3 w-96 bg-red-200 rounded-md shadow-2xl border border-gray-200/50 z-[9999] overflow-hidden transition-all duration-300 ease-out origin-top-right ${
          isOpen 
            ? 'opacity-100 scale-100 translate-y-0' 
            : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
        }`}
      >
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 px-4 py-3 border-b border-gray-200/50 flex items-center justify-between animate-[slideDown_0.3s_ease-out]">
            <div className="animate-[fadeIn_0.4s_ease-out]">
              <h3 className="font-semibold text-gray-800">Notifications</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                type="button"
                className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium transition-all duration-200 hover:scale-105 active:scale-95 animate-[fadeIn_0.5s_ease-out]"
              >
                <CheckCheck className="w-4 h-4" />
                Mark all read
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-12 text-center animate-[fadeIn_0.4s_ease-out]">
                <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3 animate-[wiggle_1s_ease-in-out]" />
                <p className="text-gray-500 text-sm">No notifications yet</p>
              </div>
            ) : (
              notifications.map((notification, index) => (
                <div
                  key={notification.id}
                  className={`px-4 py-3 border-b border-gray-100 hover:bg-gray-50 transition-all duration-200 cursor-pointer ${
                    !notification.isRead ? 'bg-blue-50/30' : ''
                  }`}
                  style={{
                    animation: `slideIn 0.3s ease-out ${index * 0.05}s both`
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium transition-all duration-200 ${getTypeColor(notification.type)}`}>
                          {notification.type}
                        </span>
                        {!notification.isRead && (
                          <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                        )}
                      </div>
                      
                      <h4 className="font-medium text-sm text-gray-800 mb-1 transition-colors duration-200">
                        {notification.title}
                      </h4>
                      
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2 transition-colors duration-200">
                        {notification.message}
                      </p>
                      
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-500">
                          <span className="font-medium">{notification.sender}</span>
                          <span className="mx-1">•</span>
                          <span>{formatTimestamp(notification.timestamp)}</span>
                        </p>
                        
                        <div className="flex items-center gap-2">
                          {!notification.isRead && (
                            <button
                              onClick={(e) => markAsRead(notification.id, e)}
                              type="button"
                              className="text-blue-600 hover:text-blue-700 text-xs font-medium transition-all duration-200 hover:scale-105 active:scale-95"
                            >
                              Mark read
                            </button>
                          )}
                          <button
                            onClick={(e) => deleteNotification(notification.id, e)}
                            type="button"
                            className="text-gray-400 hover:text-red-500 transition-all duration-200 hover:scale-110 active:scale-90 hover:rotate-12"
                          >
                            <Trash2 className="w-4 h-4" />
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
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200/50 animate-[slideUp_0.3s_ease-out]">
              <button 
                type="button"
                className="w-full text-center text-sm text-blue-600 hover:text-blue-700 font-medium transition-all duration-200 hover:scale-105 active:scale-95"
              >
                View all notifications
              </button>
            </div>
          )}
        </div>

      {/* Custom Animations */}
      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes wiggle {
          0%, 100% {
            transform: rotate(0deg);
          }
          25% {
            transform: rotate(-10deg);
          }
          75% {
            transform: rotate(10deg);
          }
        }
      `}</style>
    </div>
  );
};

export default NotificationBell;
