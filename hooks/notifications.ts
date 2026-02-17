'use client'

import { useState, useEffect } from 'react';
import { 
  sendNotification, 
  getNotificationLogs, 
  getUserCounts,
  getInstructorCourses 
} from '@/actions/notifications';

export function useNotifications(
  userId: string, 
  userName: string,
  userType: 'admin' | 'instructor'
) {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [userCounts, setUserCounts] = useState({ students: 0, instructors: 0 });
  const [courses, setCourses] = useState<any[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    if (userId && userName) {
      loadData();
    }
  }, [userId, userName]);

  const loadData = async () => {
    try {
      console.log('Loading notification data...'); // Debug log
      
      const logsData = await getNotificationLogs(userId, userType);
      setLogs(logsData || []);
      console.log('Logs loaded:', logsData?.length); // Debug log
      
      if (userType === 'admin') {
        const counts = await getUserCounts();
        setUserCounts(counts || { students: 0, instructors: 0 });
        console.log('User counts loaded:', counts); // Debug log
      } else if (userType === 'instructor') {
        const coursesData = await getInstructorCourses(userId);
        setCourses(coursesData || []);
        console.log('Courses loaded:', coursesData?.length); // Debug log
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setInitialLoading(false);
    }
  };

  const send = async (data: {
    recipientType: 'students' | 'instructors' | 'course-students' | 'all';
    title: string;
    message: string;
    priority: string;
    courseId?: string;
  }) => {
    setLoading(true);
    try {
      const result = await sendNotification({ 
        ...data, 
        senderId: userId,
        senderName: userName,
        senderRole: userType,
      });
      if (result.success) {
        await loadData();
      }
      return result;
    } catch (error) {
      console.error('Error sending notification:', error);
      return { success: false, message: 'Failed to send notification' };
    } finally {
      setLoading(false);
    }
  };

  return { send, loading, logs, userCounts, courses, refresh: loadData, initialLoading };
}


