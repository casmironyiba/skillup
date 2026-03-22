'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell, X, Send, Users, GraduationCap, BookOpen,
  CheckCircle, AlertCircle, Loader2, User,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
  doc,
  addDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig';
import { ICourse } from '@/types/user';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

interface EnrolledStudent {
  userId: string;
  studentName?: string;
  studentEmail?: string;
}

interface CourseWithStudents extends ICourse {
  enrolledStudents: EnrolledStudent[];
}

interface FormData {
  title: string;
  message: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  courseId: string;
}

interface AlertState {
  type: 'success' | 'error';
  message: string;
}

const INITIAL_FORM: FormData = {
  title: '',
  message: '',
  priority: 'normal',
  courseId: '',
};

const BATCH_SIZE = 499; // Firestore max is 500 ops per batch

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

export default function InstructorNotificationDashboard() {
  const { userData, loading: authLoading, userType } = useAuth();
  const router = useRouter();

  // ─── State ───────────────────────────────────

  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);
  const [courses, setCourses] = useState<CourseWithStudents[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [notificationType, setNotificationType] = useState<'course' | 'individual'>('course');
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM);
  const [alert, setAlert] = useState<AlertState | null>(null);

  // ─── Derived ─────────────────────────────────

  const selectedCourse = courses.find(c => c.id === formData.courseId) ?? null;
  const availableStudents: EnrolledStudent[] = selectedCourse?.enrolledStudents ?? [];
  const totalStudents = courses.reduce((sum, c) => sum + (c.enrolledStudents?.length ?? 0), 0);

  // ─── Auth guard ───────────────────────────────

  useEffect(() => {
    if (!authLoading && userType !== 'instructor') {
      // FIX: redirect away from instructor area, not back to same page
      router.push('/dashboard');
    }
  }, [authLoading, userType, router]);

  // ─── Load data ────────────────────────────────

  const loadData = useCallback(async () => {
    if (!userData?.uid) return;
    setDataLoading(true);

    try {
      // Load instructor's courses
      const coursesSnapshot = await getDocs(
        query(collection(db, 'courses'), where('instructorId', '==', userData.uid))
      );

      const coursesData: CourseWithStudents[] = coursesSnapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...(docSnap.data() as ICourse),
        enrolledStudents: (docSnap.data().enrolledStudents ?? []) as EnrolledStudent[],
      }));

      setCourses(coursesData);

      // FIX: Store instructor logs in a flat 'instructorNotifications' collection
      // instead of a subcollection path (notifications/system/instructorNotifications)
      // which is inconsistent with the rest of the notification architecture
      const logsSnapshot = await getDocs(
        query(
          collection(db, 'instructorNotifications'),
          where('createdBy', '==', userData.uid),
          orderBy('createdAt', 'desc'),
          limit(50)
        )
      );

      setLogs(
        logsSnapshot.docs.map(docSnap => ({
          id: docSnap.id,
          ...docSnap.data(),
          createdAt: docSnap.data().createdAt?.toDate?.() ?? new Date(),
        }))
      );
    } catch (error) {
      console.error('Error loading data:', error);
      showAlert('error', 'Failed to load data');
    } finally {
      setDataLoading(false);
    }
  }, [userData?.uid]);

  useEffect(() => {
    if (userType === 'instructor' && userData?.uid) {
      loadData();
    }
  }, [userData?.uid, userType, loadData]);

  // ─── Reset student selection when course changes ──

  useEffect(() => {
    setSelectedStudents([]);
  }, [formData.courseId]);

  // ─── Helpers ─────────────────────────────────

  const showAlert = (type: 'success' | 'error', message: string, autoDismiss = true) => {
    setAlert({ type, message });
    if (autoDismiss) setTimeout(() => setAlert(null), type === 'error' ? 5000 : 3000);
  };

  const resetModal = () => {
    setFormData(INITIAL_FORM);
    setSelectedStudents([]);
    setNotificationType('course');
    setAlert(null);
  };

  const handleCloseModal = () => {
    setIsOpen(false);
    resetModal();
  };

  const handleStudentToggle = (studentId: string) => {
    setSelectedStudents(prev =>
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
    );
  };

  const handleSelectAll = () => {
    setSelectedStudents(
      selectedStudents.length === availableStudents.length
        ? []
        : availableStudents.map(s => s.userId)
    );
  };

  const getPriorityColor = (priority: string) => {
    const map: Record<string, string> = {
      low: 'bg-gray-100 text-gray-700',
      normal: 'bg-blue-100 text-blue-700',
      high: 'bg-orange-100 text-orange-700',
      urgent: 'bg-red-100 text-red-700',
    };
    return map[priority] ?? map.normal;
  };

  // ─── Submit ───────────────────────────────────

  const handleSubmit = async () => {
    // Validation
    if (!formData.title.trim()) return showAlert('error', 'Please enter a title');
    if (!formData.message.trim()) return showAlert('error', 'Please enter a message');
    if (!formData.courseId) return showAlert('error', 'Please select a course');
    if (!selectedCourse) return showAlert('error', 'Course not found');

    if (notificationType === 'individual' && selectedStudents.length === 0) {
      return showAlert('error', 'Please select at least one student');
    }

    // Determine target students
    const allEnrolled = selectedCourse.enrolledStudents ?? [];

    if (allEnrolled.length === 0) {
      return showAlert('error', 'No students enrolled in this course');
    }

    const studentsToNotify: EnrolledStudent[] =
      notificationType === 'individual'
        ? allEnrolled.filter(s => selectedStudents.includes(s.userId))
        : allEnrolled;

    const recipientType = notificationType === 'individual' ? 'selected-students' : 'course-students';

    setLoading(true);
    setAlert(null);

    try {
      // Step 1: Create instructor notification log in flat 'instructorNotifications' collection
      const logRef = await addDoc(collection(db, 'instructorNotifications'), {
        title: formData.title.trim(),
        message: formData.message.trim(),
        recipientType,
        courseId: formData.courseId,
        courseName: selectedCourse.title ?? '',
        priority: formData.priority,
        recipientCount: studentsToNotify.length,
        recipientIds: studentsToNotify.map(s => s.userId),
        selectedStudents: notificationType === 'individual' ? selectedStudents : null,
        createdAt: serverTimestamp(),
        createdBy: userData?.uid,
        createdByName: userData?.name ?? 'Instructor',
        createdByRole: 'instructor',
      });

      // Step 2: Write user notifications in batches of 499
      // FIX: Guard against Firestore's 500-op batch limit for large courses
      for (let i = 0; i < studentsToNotify.length; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        const chunk = studentsToNotify.slice(i, i + BATCH_SIZE);

        chunk.forEach(student => {
          const notifRef = doc(collection(db, 'userNotifications'));
          batch.set(notifRef, {
            userId: student.userId,
            type: 'instructor',
            sourceId: logRef.id,
            title: formData.title.trim(),
            message: formData.message.trim(),
            recipientType,
            courseId: formData.courseId,
            courseName: selectedCourse.title ?? '',
            priority: formData.priority,
            isRead: false,
            createdAt: serverTimestamp(),
            createdBy: userData?.uid,
            createdByName: userData?.name ?? 'Instructor',
            createdByRole: 'instructor',
          });
        });

        await batch.commit();
      }

      showAlert('success', `Notification sent to ${studentsToNotify.length} student${studentsToNotify.length !== 1 ? 's' : ''}`, false);

      // Close modal after brief delay, then reload logs
      setTimeout(async () => {
        handleCloseModal();
        await loadData();
      }, 1800);
    } catch (error: any) {
      console.error('Error sending notification:', error);
      showAlert('error', `Failed to send: ${error.message ?? 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // ─── Guards ───────────────────────────────────

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-green-600" />
      </div>
    );
  }

  if (userType !== 'instructor') return null;

  // ─── Render ───────────────────────────────────

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 p-6">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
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

        {/* Page-level alert */}
        {alert && !isOpen && (
          <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
            alert.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
          }`}>
            {alert.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span>{alert.message}</span>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {[
            { label: 'Notifications Sent', value: logs.length, icon: Send, color: 'blue' },
            { label: 'My Courses', value: courses.length, icon: BookOpen, color: 'green' },
            { label: 'Total Students', value: totalStudents, icon: GraduationCap, color: 'purple' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white rounded-xl shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">{label}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
                </div>
                <div className={`bg-${color}-100 p-3 rounded-lg`}>
                  <Icon className={`w-6 h-6 text-${color}-600`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Courses grid */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">My Courses</h2>
          {dataLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-green-600" />
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p>No courses assigned yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courses.map(course => (
                <div key={course.id} className="border border-gray-200 rounded-lg p-4 hover:border-green-300 transition-colors">
                  <div className="flex items-center gap-3 mb-2">
                    <BookOpen className="w-5 h-5 text-green-600" />
                    <h3 className="font-semibold text-gray-900">{course.title}</h3>
                  </div>
                  <p className="text-gray-600 text-sm mb-2">{course.description ?? 'No description available'}</p>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <GraduationCap className="w-4 h-4" />
                    <span>{course.enrolledStudents?.length ?? 0} students enrolled</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notification logs */}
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
              {logs.map(notif => {
                const course = courses.find(c => c.id === notif.courseId);
                return (
                  <div key={notif.id} className="border border-gray-200 rounded-lg p-4 hover:border-green-300 transition-colors">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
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

        {/* ── Send Notification Modal ── */}
        {isOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            {/* FIX: bg-light → bg-white (bg-light is not a valid Tailwind class) */}
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">

              {/* Modal header */}
              <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">Send Notification</h2>
                <button onClick={handleCloseModal} type="button" className="text-gray-400 hover:text-gray-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-6">

                {/* Modal-level alert */}
                {alert && (
                  <div className={`p-4 rounded-lg flex items-center gap-3 ${
                    alert.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                  }`}>
                    {alert.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                    <span>{alert.message}</span>
                  </div>
                )}

                {/* Notification type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notification Type <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {([
                      { value: 'course', icon: Users, label: 'All Students', sub: 'Send to entire course' },
                      { value: 'individual', icon: User, label: 'Specific Students', sub: 'Choose individuals' },
                    ] as const).map(({ value, icon: Icon, label, sub }) => (
                      <button
                        key={value}
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setNotificationType(value);
                          setSelectedStudents([]);
                        }}
                        className={`p-4 border-2 rounded-lg transition-all ${
                          notificationType === value
                            ? 'border-green-600 bg-green-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Icon className={`w-6 h-6 mx-auto mb-2 ${notificationType === value ? 'text-green-600' : 'text-gray-400'}`} />
                        <p className={`font-medium ${notificationType === value ? 'text-green-900' : 'text-gray-700'}`}>{label}</p>
                        <p className="text-xs text-gray-500 mt-1">{sub}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Course select */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Course <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.courseId}
                    onChange={e => setFormData(prev => ({ ...prev, courseId: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    disabled={loading}
                  >
                    <option value="">Select a course...</option>
                    {courses.map(course => {
                      const count = course.enrolledStudents?.length ?? 0;
                      return (
                        <option key={course.id} value={course.id} disabled={count === 0}>
                          {course.title} ({count} student{count !== 1 ? 's' : ''}){count === 0 ? ' — No students' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Student multi-select (individual mode only) */}
                {notificationType === 'individual' && formData.courseId && availableStudents.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Select Students <span className="text-red-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleSelectAll}
                        disabled={loading}
                        className="text-sm text-green-600 hover:text-green-700 font-medium"
                      >
                        {selectedStudents.length === availableStudents.length ? 'Deselect All' : 'Select All'}
                      </button>
                    </div>
                    <div className="border border-gray-300 rounded-lg max-h-60 overflow-y-auto">
                      {availableStudents.map(student => (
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
                            <p className="font-medium text-gray-900">{student.studentName ?? 'Unknown Student'}</p>
                            <p className="text-xs text-gray-500">{student.studentEmail ?? 'No email'}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      {selectedStudents.length} of {availableStudents.length} students selected
                    </p>
                  </div>
                )}

                {/* Priority */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Priority Level</label>
                  <select
                    value={formData.priority}
                    onChange={e => setFormData(prev => ({ ...prev, priority: e.target.value as FormData['priority'] }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    disabled={loading}
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    placeholder="e.g., Assignment Due Tomorrow"
                    disabled={loading}
                  />
                </div>

                {/* Message */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.message}
                    onChange={e => setFormData(prev => ({ ...prev, message: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 h-32 resize-none"
                    placeholder="Enter your message..."
                    disabled={loading}
                  />
                  <p className="text-xs text-gray-400 mt-1 text-right">{formData.message.length} characters</p>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    disabled={loading}
                    className="flex-1 px-6 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Send to {notificationType === 'individual'
                          ? `${selectedStudents.length} Student${selectedStudents.length !== 1 ? 's' : ''}`
                          : 'All Students'}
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


