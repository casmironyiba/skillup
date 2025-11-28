import React, { FC, useState } from 'react'
import { Download, FileText, MessageSquare, TrendingUp, Video, X, Send, Users } from 'lucide-react'
import { Quiz } from '@mui/icons-material'
import { ICourse } from '@/types/user';
import Linker from '@/components/ui/linker';
import { useEnrolledCourseStudents } from '@/hooks/courses/useEnrolledCourseStudents';
import { collection, addDoc, doc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig';

interface IStudent {
  id?: string;
  userId?: string;
  name?: string;
  email?: string;
  profileImage?: string;
  enrolledAt?: string;
  progress?: number;
  completedLessons?: number;
  lastAccessedAt?: string;
}

interface CourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  courses: ICourse[];
  loading: boolean;
  onSelectCourse: (courseId: string) => void;
  title?: string;
}

const CourseModal: FC<CourseModalProps> = ({ 
  isOpen, 
  onClose, 
  courses, 
  loading, 
  onSelectCourse,
  title = "Select a Course" 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(80vh-120px)]">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              <span className="ml-3 text-gray-600">Loading courses...</span>
            </div>
          ) : courses?.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-2">
                <FileText size={48} className="mx-auto" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No courses found</h3>
              <p className="text-gray-600">Create your first course to get started.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {courses.map((course) => (
                <button
                  key={course?.id}
                  onClick={() => onSelectCourse(course?.id as string)}
                  className="flex items-start p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-sm transition-all text-left group w-full"
                >
                  <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mr-4">
                    <Video size={24} className="text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-medium text-gray-900 group-hover:text-blue-600 transition-colors">
                      {course.title}
                    </h3>
                    {course.description && (
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                        {course.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-2">
                      <span className="text-xs text-gray-500">
                        Students: {course.enrolledStudents?.length || 0}
                      </span>
                      <span className="text-xs text-gray-500 capitalize">
                        Status: {course.status || 'Draft'}
                      </span>
                    </div>
                  </div>
                  <div className="flex-shrink-0 ml-4">
                    <div className="w-6 h-6 border border-gray-300 rounded group-hover:border-blue-500 group-hover:bg-blue-50 transition-colors flex items-center justify-center">
                      <div className="w-2 h-2 bg-blue-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Student Selection Modal Component
const StudentsModal: FC<{
  isOpen: boolean;
  onClose: () => void;
  students: IStudent[];
  loading: boolean;
  onSelectStudent: (student: IStudent) => void;
  onMessageAll: () => void;
  courseName?: string;
}> = ({ isOpen, onClose, students, loading, onSelectStudent, onMessageAll, courseName }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold">Select Students to Message</h2>
            {courseName && (
              <p className="text-sm text-gray-600 mt-1">Course: {courseName}</p>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6">
          {/* Message All Button */}
          <button
            onClick={onMessageAll}
            className="w-full flex items-center justify-center gap-2 p-3 mb-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
            disabled={students.length === 0}
          >
            <Users size={20} />
            Message All Students ({students.length})
          </button>
          
          {/* Students List */}
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                <p className="mt-2 text-gray-600">Loading students...</p>
              </div>
            ) : students.length === 0 ? (
              <div className="text-center py-8 text-gray-600">
                <Users size={48} className="mx-auto mb-2 text-gray-400" />
                <p>No enrolled students found</p>
              </div>
            ) : (
              students.map((student) => (
                <button
                  key={student.id}
                  onClick={() => onSelectStudent(student)}
                  className="w-full flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                    {student.profileImage ? (
                      <img
                        src={student.profileImage}
                        alt={student.name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-medium text-gray-700">
                        {student.name?.charAt(0).toUpperCase() || 'S'}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">{student.name || 'Unknown Student'}</p>
                    <p className="text-sm text-gray-600 truncate">{student.email}</p>
                    <p className="text-xs text-gray-500">
                      Progress: {student.progress || 0}% • Enrolled: {student.enrolledAt ? new Date(student.enrolledAt).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Message Modal Component
const MessageModal: FC<{
  isOpen: boolean;
  onClose: () => void;
  recipient: IStudent | 'all';
  students: IStudent[];
  onSendMessage: (message: string, recipient: IStudent | 'all') => void;
  sending: boolean;
  courseName?: string;
}> = ({ isOpen, onClose, recipient, students, onSendMessage, sending, courseName }) => {
  const [message, setMessage] = useState('');

  if (!isOpen) return null;

  const handleSend = () => {
    if (message.trim()) {
      onSendMessage(message.trim(), recipient);
      setMessage('');
    }
  };

  const recipientText = recipient === 'all' 
    ? `All Students (${students.length})` 
    : recipient.name || 'Unknown Student';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold">Send Message</h2>
            {courseName && (
              <p className="text-sm text-gray-600">Course: {courseName}</p>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6">
          <div className="mb-4">
            <p className="text-sm text-gray-600">Sending to:</p>
            <p className="font-medium text-gray-900">{recipientText}</p>
          </div>
          
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type your message here..."
            className="w-full h-32 p-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={sending}
          />
          
          <div className="flex gap-2 mt-4">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={sending}
            >
              Cancel
            </button>
            <button
              onClick={handleSend}
              disabled={!message.trim() || sending}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {sending ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <Send size={16} />
              )}
              {sending ? 'Sending...' : 'Send'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface QuickActionProps {
  courses: ICourse[]
  loading: boolean
}

const QuickAction: FC<QuickActionProps> = ({ courses, loading }) => {
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<ICourse | null>(null);
  const [messageRecipient, setMessageRecipient] = useState<IStudent | 'all' | null>(null);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [currentAction, setCurrentAction] = useState<string>('');

  // Get students for the selected course
  const { students, loading: studentsLoading, error } = useEnrolledCourseStudents(
    selectedCourse?.id
  );

  const handleActionClick = (actionLabel: string) => {
    setCurrentAction(actionLabel);

    if (actionLabel === 'Message Students') {
      // For messaging, we need to first show course selection, then students
      if (courses.length === 1) {
        // If only one course, skip course selection
        setSelectedCourse(courses[0]);
        setShowStudentsModal(true);
      } else {
        // Show course selection modal first
        setShowCourseModal(true);
      }
    } else if (['Upload Video', 'Create Quiz', 'Add Assignment'].includes(actionLabel)) {
      setShowCourseModal(true);
    } else {
      console.log(`Clicked: ${actionLabel}`);
    }
  };

  const handleSelectCourse = (courseId: string) => {
    const course = courses.find(c => c.id === courseId);
    if (course) {
      setSelectedCourse(course);
      setShowCourseModal(false);

      if (currentAction === 'Message Students') {
        // Open students modal for messaging
        setShowStudentsModal(true);
      } else {
        // For other actions, navigate or handle accordingly
        console.log(`Navigating to /instructor/courses/${courseId} for ${currentAction}`);
        // router.push(`/instructor/courses/${courseId}`);
      }
    }
  };

  const handleSelectStudent = (student: IStudent) => {
    setMessageRecipient(student);
    setShowStudentsModal(false);
    setShowMessageModal(true);
  };

  const handleMessageAll = () => {
    setMessageRecipient('all');
    setShowStudentsModal(false);
    setShowMessageModal(true);
  };

  const handleSendMessage = async (message: string, recipient: IStudent | 'all') => {
    setSendingMessage(true);
    
    try {
      if (recipient === 'all') {
        // Send to all students
        await sendMessageToAllStudents(selectedCourse?.id || '', students, message);
      } else {
        // Send to individual student
        await sendMessageToStudent(recipient, message, selectedCourse?.id || '');
      }
      
      // Success handling
      console.log('Message sent successfully');
      closeAllModals();
      
      // You could add a success toast here
      alert('Message sent successfully!');
      
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Error sending message. Please try again.');
    } finally {
      setSendingMessage(false);
    }
  };

  const closeAllModals = () => {
    setShowCourseModal(false);
    setShowStudentsModal(false);
    setShowMessageModal(false);
    setSelectedCourse(null);
    setMessageRecipient(null);
    setCurrentAction('');
  };

  return (
    <>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[
            { label: 'Upload Video', icon: Video, color: 'bg-red-500' },
            { label: 'Create Quiz', icon: Quiz, color: 'bg-blue-500' },
            { label: 'Add Assignment', icon: FileText, color: 'bg-green-500' },
            { label: 'Message Students', icon: MessageSquare, color: 'bg-purple-500' },
            { label: 'View Analytics', icon: TrendingUp, color: 'bg-orange-500' },
            { label: 'Export Data', icon: Download, color: 'bg-gray-500' }
          ].map((action, index) => (
            <button
              key={index}
              onClick={() => handleActionClick(action.label)}
              className="flex flex-col items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all"
            >
              <div className={`p-3 rounded-lg ${action.color}`}>
                <action.icon size={20} className="text-white" />
              </div>
              <span className="text-sm font-medium text-gray-700">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Course Selection Modal */}
      <CourseModal
        isOpen={showCourseModal}
        onClose={closeAllModals}
        courses={courses}
        loading={loading}
        onSelectCourse={handleSelectCourse}
        title={currentAction === 'Message Students' ? 'Select Course to Message Students' : 'Select a Course'}
      />

      {/* Students Selection Modal */}
      <StudentsModal
        isOpen={showStudentsModal}
        onClose={closeAllModals}
        students={students}
        loading={studentsLoading}
        onSelectStudent={handleSelectStudent}
        onMessageAll={handleMessageAll}
        courseName={selectedCourse?.title}
      />

      {/* Message Modal */}
      <MessageModal
        isOpen={showMessageModal}
        onClose={closeAllModals}
        recipient={messageRecipient}
        students={students}
        onSendMessage={handleSendMessage}
        sending={sendingMessage}
        courseName={selectedCourse?.title}
      />
    </>
  );
}

// Firebase functions for sending messages
async function sendMessageToStudent(student: IStudent, message: string, courseId: string) {
  try {
    // Add to messages collection
    const messagesRef = collection(db, 'messages');
    await addDoc(messagesRef, {
      recipientId: student.userId,
      recipientName: student.name,
      recipientEmail: student.email,
      message: message,
      courseId: courseId,
      sentAt: new Date(),
      type: 'individual',
      read: false
    });

    // Add notification
    const notificationsRef = collection(db, 'notifications');
    await addDoc(notificationsRef, {
      userId: student.userId,
      title: 'New Message from Instructor',
      message: message.substring(0, 100) + (message.length > 100 ? '...' : ''),
      courseId: courseId,
      createdAt: new Date(),
      read: false,
      type: 'message'
    });

    console.log('Message sent to student:', student.name);
  } catch (error) {
    console.error('Error sending message to student:', error);
    throw error;
  }
}

async function sendMessageToAllStudents(courseId: string, students: IStudent[], message: string) {
  try {
    const batch = writeBatch(db);
    
    // Create individual messages for each student
    students.forEach((student) => {
      // Add message
      const messageRef = doc(collection(db, 'messages'));
      batch.set(messageRef, {
        recipientId: student.userId,
        recipientName: student.name,
        recipientEmail: student.email,
        message: message,
        courseId: courseId,
        sentAt: new Date(),
        type: 'broadcast',
        read: false
      });

      // Add notification
      const notificationRef = doc(collection(db, 'notifications'));
      batch.set(notificationRef, {
        userId: student.userId,
        title: 'New Message from Instructor',
        message: message.substring(0, 100) + (message.length > 100 ? '...' : ''),
        courseId: courseId,
        createdAt: new Date(),
        read: false,
        type: 'message'
      });
    });

    await batch.commit();
    console.log(`Message sent to ${students.length} students`);
  } catch (error) {
    console.error('Error sending message to all students:', error);
    throw error;
  }
}

export default QuickAction;
