'use client'

import React, { useState, useEffect } from 'react';
import { Bell, X, Send, Users, GraduationCap, BookOpen, CheckCircle, AlertCircle, Loader2, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import {
  collection,
  getDocs,
  getDoc,
  doc as firestoreDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
  doc,
  addDoc
} from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig';
import { ICourse } from '@/types/user';

interface CourseWithStudents extends ICourse {
  students: any[];
}

export default function InstructorNotificationDashboard() {
  const { userData, loading: authLoading, userType } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [courses, setCourses] = useState<CourseWithStudents[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [notificationType, setNotificationType] = useState<'course' | 'individual'>('course');
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [availableStudents, setAvailableStudents] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    priority: 'normal',
    courseId: '',
  });
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!authLoading && userType !== 'instructor') {
      router.push('/instructor/dashboard');
    }
  }, [authLoading, userData, router, userType]);

  useEffect(() => {
    if (userType === 'instructor' && userData?.uid) {
      loadData();
    }
  }, [userData, userType]);

  // Update available students when course changes
  useEffect(() => {
    if (formData.courseId) {
      const selectedCourse = courses.find(c => c.id === formData.courseId);
      setAvailableStudents(selectedCourse?.enrolledStudents || []);
      setSelectedStudents([]); // Reset selection when course changes
    } else {
      setAvailableStudents([]);
      setSelectedStudents([]);
    }
  }, [formData.courseId, courses]);

  const loadData = async () => {
    if (!userData?.uid) return;

    try {
      // Load courses
      const coursesRef = collection(db, 'courses');
      const coursesQuery = query(coursesRef, where('instructorId', '==', userData.uid));
      const coursesSnapshot = await getDocs(coursesQuery);
      const coursesData = coursesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ICourse[];

      console.log('Courses loaded:', coursesData.length);

      // The courses already have enrolledStudents array in them
      const coursesWithStudents: CourseWithStudents[] = coursesData.map(course => {
        const enrolledStudents = course.enrolledStudents || [];
        
        console.log(`Course "${course.title}" has ${enrolledStudents.length} students enrolled`);
        
        return {
          ...course,
          students: enrolledStudents
        };
      });

      setCourses(coursesWithStudents);

      // Load notification logs
      const instructorNotifRef = collection(db, 'notifications', 'system', 'instructorNotifications');
      const logsQuery = query(
        instructorNotifRef,
        where('createdBy', '==', userData.uid),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const logsSnapshot = await getDocs(logsQuery);
      const logsData = logsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date(),
      }));
      
      setLogs(logsData);
    } catch (error) {
      console.error('Error loading data:', error);
      setAlert({ type: 'error', message: 'Failed to load data' });
    }
  };

  const handleStudentToggle = (studentId: string) => {
    setSelectedStudents(prev => {
      if (prev.includes(studentId)) {
        return prev.filter(id => id !== studentId);
      } else {
        return [...prev, studentId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedStudents.length === availableStudents.length) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(availableStudents.map(s => s.userId));
    }
  };

  const handleSubmit = async (e?: React.MouseEvent<HTMLButtonElement>) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    console.log('Submit clicked with data:', formData);

    // Validation
    if (!formData.title?.trim()) {
      setAlert({ type: 'error', message: 'Please enter a title' });
      setTimeout(() => setAlert(null), 3000);
      return;
    }

    if (!formData.message?.trim()) {
      setAlert({ type: 'error', message: 'Please enter a message' });
      setTimeout(() => setAlert(null), 3000);
      return;
    }

    if (!formData.courseId) {
      setAlert({ type: 'error', message: 'Please select a course' });
      setTimeout(() => setAlert(null), 3000);
      return;
    }

    setLoading(true);
    setAlert(null);

    try {
      // Find the selected course
      const selectedCourse = courses.find(course => course.id === formData.courseId);
      
      console.log('Selected course:', selectedCourse);
      
      if (!selectedCourse) {
        setAlert({ type: 'error', message: 'Course not found' });
        setLoading(false);
        setTimeout(() => setAlert(null), 3000);
        return;
      }

      // Determine which students to notify
      let studentsData;
      let recipientType;

      if (notificationType === 'individual') {
        // Individual student notification
        if (selectedStudents.length === 0) {
          setAlert({ type: 'error', message: 'Please select at least one student' });
          setLoading(false);
          setTimeout(() => setAlert(null), 3000);
          return;
        }
        studentsData = (selectedCourse.enrolledStudents || []).filter(
          student => selectedStudents.includes(student.userId)
        );
        recipientType = 'selected-students';
      } else {
        // Course-wide notification
        studentsData = selectedCourse.enrolledStudents || [];
        recipientType = 'course-students';
        
        if (studentsData.length === 0) {
          setAlert({ type: 'error', message: 'No students enrolled in this course' });
          setLoading(false);
          setTimeout(() => setAlert(null), 3000);
          return;
        }
      }

      console.log('Students to notify:', studentsData.length);
      console.log('Student details:', studentsData.map(s => ({
        id: s.userId,
        name: s.studentName,
        email: s.studentEmail
      })));

      console.log('Creating notifications...');

      // Step 1: Create instructor notification log
      const instructorNotifRef = collection(db, 'notifications', 'system', 'instructorNotifications');
      const instructorNotifDoc = await addDoc(instructorNotifRef, {
        title: formData.title.trim(),
        message: formData.message.trim(),
        recipientType: recipientType,
        courseId: formData.courseId,
        courseName: selectedCourse.title || '',
        courseCode: selectedCourse.id || '',
        priority: formData.priority,
        recipientCount: studentsData.length,
        recipientIds: studentsData.map(s => s.userId),
        selectedStudents: notificationType === 'individual' ? selectedStudents : null,
        createdAt: serverTimestamp(),
        createdBy: userData?.uid,
        createdByName: userData?.name || 'Instructor',
        createdByRole: 'instructor',
      });

      console.log('Instructor notification created:', instructorNotifDoc.id);

      // Step 2: Create individual notifications for each student
      const batch = writeBatch(db);

      studentsData.forEach(student => {
        const notificationRef = doc(collection(db, 'userNotifications'));
        batch.set(notificationRef, {
          userId: student.userId,
          type: 'instructor',
          sourceId: instructorNotifDoc.id,
          title: formData.title.trim(),
          message: formData.message.trim(),
          recipientType: recipientType,
          courseId: formData.courseId,
          courseName: selectedCourse.title || '',
          courseCode: selectedCourse.id || '',
          priority: formData.priority,
          isRead: false,
          createdAt: serverTimestamp(),
          createdBy: userData?.uid,
          createdByName: userData?.name || 'Instructor',
          createdByRole: 'instructor',
        });
      });

      console.log('Committing batch...');

      await batch.commit();

      console.log('Batch committed successfully!');

      setAlert({ 
        type: 'success', 
        message: `Notification sent to ${studentsData.length} student${studentsData.length !== 1 ? 's' : ''}` 
      });

      // Reset form
      setFormData({
        title: '',
        message: '',
        priority: 'normal',
        courseId: ''
      });
      setSelectedStudents([]);
      setNotificationType('course');

      // Close modal after a brief delay
      setTimeout(() => {
        setIsOpen(false);
        setAlert(null);
      }, 2000);

      // Reload data
      await loadData();

    } catch (error: any) {
      console.error('Error sending notification:', error);
      setAlert({
        type: 'error',
        message: `Failed to send notification: ${error.message || 'Unknown error'}`
      });
      setTimeout(() => setAlert(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    const colors = {
      low: 'bg-gray-100 text-gray-700',
      normal: 'bg-blue-100 text-blue-700',
      high: 'bg-orange-100 text-orange-700',
      urgent: 'bg-red-100 text-red-700',
    };
    return colors[priority as keyof typeof colors] || colors.normal;
  };

  const totalStudents = courses.reduce((sum, course) => {
    return sum + (course.students?.length || 0);
  }, 0);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-green-600" />
      </div>
    );
  }

  if (userType !== 'instructor') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Bell className="w-8 h-8 text-green-600" />
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Instructor Notification Center</h1>
                  <p className="text-sm text-gray-500">Logged in as: {userData?.name}</p>
                </div>
              </div>
              <p className="text-gray-600">Send notifications to your course students</p>
            </div>
            <button
              onClick={() => setIsOpen(true)}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 transition-colors"
            >
              <Send className="w-5 h-5" />
              New Notification
            </button>
          </div>
        </div>

        {alert && (
          <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${alert.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
            }`}>
            {alert.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span>{alert.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Notifications Sent</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{logs.length}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <Send className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">My Courses</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{courses.length}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-lg">
                <BookOpen className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Students</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{totalStudents}</p>
              </div>
              <div className="bg-purple-100 p-3 rounded-lg">
                <GraduationCap className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">My Courses</h2>
          {courses.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p>No courses assigned yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courses.map((course) => (
                <div key={course.id} className="border border-gray-200 rounded-lg p-4 hover:border-green-300 transition-colors">
                  <div className="flex items-center gap-3 mb-2">
                    <BookOpen className="w-5 h-5 text-green-600" />
                    <h3 className="font-semibold text-gray-900">{course.title}</h3>
                  </div>
                  <p className="text-gray-600 text-sm mb-2">{course.description || 'No description available'}</p>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <GraduationCap className="w-4 h-4" />
                    <span>{course.students?.length || 0} students enrolled</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Recent Notifications</h2>
            <button onClick={loadData} className="text-sm text-green-600 hover:text-green-700 font-medium">
              Refresh
            </button>
          </div>
          {logs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No notifications sent yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {logs.map((notif: any) => {
                const course = courses.find(c => c.id === notif.courseId);
                return (
                  <div key={notif.id} className="border border-gray-200 rounded-lg p-4 hover:border-green-300 transition-colors">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-gray-900">{notif.title}</h3>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(notif.priority)}`}>
                        {notif.priority}
                      </span>
                      {notif.recipientType === 'selected-students' && (
                        <span className="px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-700">
                          Individual
                        </span>
                      )}
                    </div>
                    {course && (
                      <p className="text-xs text-gray-500 mb-2">Course: {course.title}</p>
                    )}
                    <p className="text-gray-600 text-sm mb-2">{notif.message}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {notif.recipientCount} student{notif.recipientCount !== 1 ? 's' : ''}
                      </span>
                      <span>• {new Date(notif.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {isOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-light rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">Send Notification</h2>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    setNotificationType('course');
                    setSelectedStudents([]);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                  type="button"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {alert && (
                  <div className={`p-4 rounded-lg flex items-center gap-3 ${alert.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                    }`}>
                    {alert.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                    <span>{alert.message}</span>
                  </div>
                )}

                {/* Notification Type Selector */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notification Type <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setNotificationType('course');
                        setSelectedStudents([]);
                      }}
                      className={`p-4 border-2 rounded-lg transition-all ${
                        notificationType === 'course'
                          ? 'border-green-600 bg-green-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      disabled={loading}
                    >
                      <Users className={`w-6 h-6 mx-auto mb-2 ${notificationType === 'course' ? 'text-green-600' : 'text-gray-400'}`} />
                      <p className={`font-medium ${notificationType === 'course' ? 'text-green-900' : 'text-gray-700'}`}>
                        All Students
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Send to entire course</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotificationType('individual')}
                      className={`p-4 border-2 rounded-lg transition-all ${
                        notificationType === 'individual'
                          ? 'border-green-600 bg-green-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      disabled={loading}
                    >
                      <User className={`w-6 h-6 mx-auto mb-2 ${notificationType === 'individual' ? 'text-green-600' : 'text-gray-400'}`} />
                      <p className={`font-medium ${notificationType === 'individual' ? 'text-green-900' : 'text-gray-700'}`}>
                        Specific Students
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Choose individuals</p>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Course <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.courseId}
                    onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    disabled={loading}
                  >
                    <option value="">Select a course...</option>
                    {courses.map((course) => {
                      const studentCount = course.enrolledStudents?.length || 0;
                      return (
                        <option 
                          key={course.id} 
                          value={course.id}
                          disabled={studentCount === 0}
                        >
                          {course.title} ({studentCount} students) {studentCount === 0 ? '- No students' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Student Selection (only for individual notifications) */}
                {notificationType === 'individual' && formData.courseId && availableStudents.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Select Students <span className="text-red-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleSelectAll}
                        className="text-sm text-green-600 hover:text-green-700 font-medium"
                        disabled={loading}
                      >
                        {selectedStudents.length === availableStudents.length ? 'Deselect All' : 'Select All'}
                      </button>
                    </div>
                    <div className="border border-gray-300 rounded-lg max-h-60 overflow-y-auto">
                      {availableStudents.map((student) => (
                        <label
                          key={student.userId}
                          className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                          <input
                            type="checkbox"
                            checked={selectedStudents.includes(student.userId)}
                            onChange={() => handleStudentToggle(student.userId)}
                            className="w-4 h-4 text-green-600 rounded focus:ring-green-500"
                            disabled={loading}
                          />
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{student.studentName || 'Unknown Student'}</p>
                            <p className="text-xs text-gray-500">{student.studentEmail || 'No email'}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      {selectedStudents.length} of {availableStudents.length} students selected
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Priority Level</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    disabled={loading}
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    placeholder="e.g., Assignment Due Tomorrow"
                    disabled={loading}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 h-32 resize-none"
                    placeholder="Enter your message..."
                    disabled={loading}
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      setNotificationType('course');
                      setSelectedStudents([]);
                    }}
                    type="button"
                    disabled={loading}
                    className="flex-1 px-6 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmit}
                    type="button"
                    disabled={loading}
                    className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Send to {notificationType === 'individual' ? `${selectedStudents.length} Student${selectedStudents.length !== 1 ? 's' : ''}` : 'All Students'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
