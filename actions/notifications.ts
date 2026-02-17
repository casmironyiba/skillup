'use server'

import { db } from '@/lib/firebase-services/firebaseConfig';
import { 
  collection, 
  addDoc, 
  getDocs, 
  getDoc,
  doc,
  query, 
  where, 
  orderBy, 
  limit,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';

// Get courses for an instructor
export async function getInstructorCourses(instructorId: string) {
  try {
    const coursesRef = collection(db, 'courses');
    const q = query(coursesRef, where('instructorId', '==', instructorId));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error fetching courses:', error);
    return [];
  }
}

// Send notification (works for both admin and instructor)
export async function sendNotification(data: {
  recipientType: 'students' | 'instructors' | 'course-students' | 'all';
  title: string;
  message: string;
  priority: string;
  senderId: string;
  senderName: string;
  senderRole: 'admin' | 'instructor';
  courseId?: string; // Required for course-students
}) {
  try {
    let recipients: any[] = [];

    // Determine recipients based on type
    if (data.recipientType === 'course-students' && data.courseId) {
      // Get students from specific course
      const courseDoc = await getDoc(doc(db, 'courses', data.courseId));
      if (!courseDoc.exists()) {
        return { success: false, message: 'Course not found' };
      }
      
      const courseData = courseDoc.data();
      const studentIds = courseData.studentIds || [];
      
      // Get student details
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('role', '==', 'student'));
      const snapshot = await getDocs(q);
      
      recipients = snapshot.docs
        .filter(doc => studentIds.includes(doc.id))
        .map(doc => ({ id: doc.id, ...doc.data() }));
        
    } else if (data.recipientType === 'all') {
      // Admin only - send to everyone
      if (data.senderRole !== 'admin') {
        return { success: false, message: 'Only admins can send to all users' };
      }
      const usersRef = collection(db, 'users');
      const snapshot = await getDocs(usersRef);
      recipients = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
    } else {
      // Admin only - send to all students or all instructors
      if (data.senderRole !== 'admin') {
        return { success: false, message: 'Only admins can send to all users' };
      }
      const usersRef = collection(db, 'users');
      const role = data.recipientType === 'students' ? 'student' : 'instructor';
      const q = query(usersRef, where('role', '==', role));
      const snapshot = await getDocs(q);
      recipients = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    if (recipients.length === 0) {
      return { success: false, message: 'No recipients found' };
    }

    // Create batch
    const batch = writeBatch(db);

    // Create individual notifications
    recipients.forEach(recipient => {
      const notificationRef = doc(collection(db, 'notifications'));
      batch.set(notificationRef, {
        title: data.title,
        message: data.message,
        recipientType: data.recipientType,
        courseId: data.courseId || null,
        priority: data.priority,
        userId: recipient.id,
        read: false,
        createdAt: serverTimestamp(),
        createdBy: data.senderId,
        createdByName: data.senderName,
        createdByRole: data.senderRole,
      });
    });

    // Create log entry
    const logRef = doc(collection(db, 'notificationLogs'));
    batch.set(logRef, {
      title: data.title,
      message: data.message,
      recipientType: data.recipientType,
      courseId: data.courseId || null,
      priority: data.priority,
      recipientCount: recipients.length,
      recipientIds: recipients.map(r => r.id),
      createdAt: serverTimestamp(),
      createdBy: data.senderId,
      createdByName: data.senderName,
      createdByRole: data.senderRole,
    });

    await batch.commit();

    return { 
      success: true, 
      message: `Notification sent to ${recipients.length} recipient(s)` 
    };
  } catch (error) {
    console.error('Error sending notification:', error);
    return { success: false, message: 'Failed to send notification' };
  }
}

// Get notification logs (filtered by role)
export async function getNotificationLogs(userId: string, userRole: string, limitCount = 50) {
  try {
    const logsRef = collection(db, 'notificationLogs');
    
    let q;
    if (userRole === 'admin') {
      // Admin sees all logs
      q = query(logsRef, orderBy('createdAt', 'desc'), limit(limitCount));
    } else {
      // Instructor sees only their logs
      q = query(
        logsRef, 
        where('createdBy', '==', userId),
        orderBy('createdAt', 'desc'), 
        limit(limitCount)
      );
    }
    
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || new Date(),
    }));
  } catch (error) {
    console.error('Error fetching logs:', error);
    return [];
  }
}

// Get user counts
export async function getUserCounts() {
  try {
    const usersRef = collection(db, 'users');
    
    const studentsQuery = query(usersRef, where('role', '==', 'student'));
    const instructorsQuery = query(usersRef, where('role', '==', 'instructor'));
    
    const [studentsSnapshot, instructorsSnapshot] = await Promise.all([
      getDocs(studentsQuery),
      getDocs(instructorsQuery)
    ]);
    
    return {
      students: studentsSnapshot.size,
      instructors: instructorsSnapshot.size,
    };
  } catch (error) {
    console.error('Error fetching user counts:', error);
    return { students: 0, instructors: 0 };
  }
}


