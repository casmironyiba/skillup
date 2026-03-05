'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Send,
  Star,
  MessageSquare,
  FileText,
  AlertCircle,
  CheckCircle2,
  X,
  Smile,
  Meh,
  Frown,
  Calendar,
  User,
  ChevronDown,
  History,
  Eye,
} from 'lucide-react';
import { getStudentFeedbackHistory, submitStudentFeedback } from '@/actions/studentFeedbacks';
import useUserEnrolledCourses from '@/hooks/courses/useUserEnrolledCourses';
import { ICourse} from '@/types/user';
import { IFeedbackCategory, IStudentFeedback, ISubmitFeedbackData } from '@/types/student';

interface StudentFeedbackFormProps {
  studentId: string;
  studentName: string;
  studentEmail: string;
}

const feedbackCategories: IFeedbackCategory[] = [
  {
    id: 'course_content',
    label: 'Course Content',
    icon: FileText,
    description: 'Feedback about lectures, materials, and curriculum',
  },
  {
    id: 'teaching_style',
    label: 'Teaching Style',
    icon: User,
    description: 'Comments on teaching methods and delivery',
  },
  {
    id: 'assignments',
    label: 'Assignments & Projects',
    icon: BookOpen,
    description: 'Feedback on homework, projects, and grading',
  },
  {
    id: 'general',
    label: 'General Feedback',
    icon: MessageSquare,
    description: 'Any other comments or suggestions',
  },
  {
    id: 'issue',
    label: 'Report an Issue',
    icon: AlertCircle,
    description: 'Report technical or course-related problems',
  },
];

export default function StudentFeedbackForm({
  studentId,
  studentName,
  studentEmail,
}: StudentFeedbackFormProps) {
  const [enrolledCourses, setEnrolledCourses] = useState<ICourse[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<ICourse | null>(null);
  const [showCourseSelector, setShowCourseSelector] = useState(false);
  const [category, setCategory] = useState<string>('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(0);
  const [sentiment, setSentiment] = useState<'positive' | 'neutral' | 'negative' | null>(null);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [feedbackHistory, setFeedbackHistory] = useState<IStudentFeedback[]>([]);
  const [selectedFeedback, setSelectedFeedback] = useState<IStudentFeedback | null>(null);

  const { data: courses } = useUserEnrolledCourses(studentId);

  useEffect(() => {
    // fetchEnrolledCourses();
    setEnrolledCourses(courses as ICourse[]);

    if (courses?.length > 0) {
      setSelectedCourse(courses[0]);
    }
    fetchFeedbackHistory();
  }, [studentId, courses]);

  console.log(enrolledCourses)

  // const fetchEnrolledCourses = async () => {
  //   try {
  // Call your Firebase server action here
  // const data = await getStudentEnrolledCourses(studentId);
  // console.log(data)

  // Mock data
  // const mockCourses: Course[] = [
  //   {
  //     id: 'CS101',
  //     title: 'Introduction to Computer Science',
  //     code: 'CS 101',
  //     instructorName: 'Dr. Sarah Johnson',
  //   },
  //   {
  //     id: 'CS201',
  //     title: 'Data Structures and Algorithms',
  //     code: 'CS 201',
  //     instructorName: 'Prof. Michael Chen',
  //   },
  //   {
  //     id: 'CS301',
  //     title: 'Database Systems',
  //     code: 'CS 301',
  //     instructorName: 'Dr. Emily Rodriguez',
  //   },
  // ];

  //   if (data.length > 0) {
  //     setSelectedCourse(data[0]);
  //   }
  // } catch (error) {
  //   console.error('Error fetching courses:', error);
  // }
  // };

  const fetchFeedbackHistory = async () => {
    try {
      // Call your Firebase server action here
      const data = await getStudentFeedbackHistory(studentId);

      // Mock data
      // const mockHistory: StudentFeedback[] = [
      //   {
      //     id: '1',
      //     courseId: 'CS101',
      //     courseName: 'CS 101 - Introduction to Computer Science',
      //     category: 'course_content',
      //     subject: 'More practical examples needed',
      //     message: 'The course would benefit from more real-world examples in the lectures.',
      //     rating: 4,
      //     sentiment: 'neutral',
      //     isAnonymous: false,
      //     status: 'responded',
      //     createdAt: '2024-02-10T10:30:00Z',
      //     response: 'Thank you for your feedback! I will incorporate more practical examples in upcoming lectures.',
      //     responseAt: '2024-02-11T14:20:00Z',
      //   },
      //   {
      //     id: '2',
      //     courseId: 'CS201',
      //     courseName: 'CS 201 - Data Structures',
      //     category: 'assignments',
      //     subject: 'Assignment deadline extension request',
      //     message: 'Could we have an extra day for the tree implementation assignment?',
      //     rating: 5,
      //     sentiment: 'positive',
      //     isAnonymous: false,
      //     status: 'reviewed',
      //     createdAt: '2024-02-08T16:45:00Z',
      //   },
      // ];

      setFeedbackHistory(data);
    } catch (error) {
      console.error('Error fetching feedback history:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCourse || !category || !subject || !message) {
      return;
    }

    setLoading(true);

    try {
      // Call your Firebase server action here
      await submitStudentFeedback({
        studentId,
        studentName,
        studentEmail,
        courseId: selectedCourse.id as string,
        category,
        subject,
        message,
        rating,
        sentiment,
        isAnonymous,
      } as ISubmitFeedbackData);

      setSubmitted(true);

      // Reset form after 3 seconds
      setTimeout(() => {
        setSubmitted(false);
        setCategory('');
        setSubject('');
        setMessage('');
        setRating(0);
        setSentiment(null);
        setIsAnonymous(false);
        fetchFeedbackHistory();
      }, 3000);
    } catch (error) {
      console.error('Error submitting feedback:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSentimentIcon = (sent: string) => {
    if (sent === 'positive') return <Smile className="w-5 h-5 text-emerald-600" />;
    if (sent === 'negative') return <Frown className="w-5 h-5 text-red-600" />;
    return <Meh className="w-5 h-5 text-amber-600" />;
  };

  const getStatusColor = (status: string) => {
    if (status === 'responded') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    if (status === 'reviewed') return 'bg-blue-100 text-blue-700 border-blue-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Course Feedback & Reports
              </h1>
              <p className="text-slate-600 mt-2">Share your thoughts, suggestions, and concerns with your instructors</p>
            </div>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-slate-600 to-slate-700 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium"
            >
              <History className="w-5 h-5" />
              {showHistory ? 'New Feedback' : 'View History'}
            </button>
          </div>

          {/* Student Info */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg">
              {studentName.split(' ').map(n => n[0]).join('')}
            </div>
            <div>
              <div className="font-semibold text-slate-900">{studentName}</div>
              <div className="text-sm text-slate-600">{studentEmail}</div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <AnimatePresence mode="wait">
          {!showHistory ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8"
            >
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Course Selection */}
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-3 block">
                    Select Course <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowCourseSelector(!showCourseSelector)}
                      className="w-full flex items-center justify-between gap-4 px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200"
                    >
                      <div className="flex items-center gap-3">
                        <BookOpen className="w-5 h-5" />
                        <div className="text-left">
                          <div className="font-semibold">{selectedCourse?.code}</div>
                          <div className="text-sm text-blue-100">{selectedCourse?.title}</div>
                        </div>
                      </div>
                      <ChevronDown className={`w-5 h-5 transition-transform ${showCourseSelector ? 'rotate-180' : ''}`} />
                    </button>

                    <AnimatePresence>
                      {showCourseSelector && (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="absolute z-50 mt-2 w-full bg-red-500 rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
                        >
                          {enrolledCourses.map((course) => (
                            <button
                              key={course.id}
                              type="button"
                              onClick={() => {
                                setSelectedCourse(course);
                                setShowCourseSelector(false);
                              }}
                              className={`w-full px-6 py-4 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0 ${selectedCourse?.id === course.id ? 'bg-blue-50' : ''
                                }`}
                            >
                              <div className="font-semibold text-slate-900">{course.code}</div>
                              <div className="text-sm text-slate-600">{course.title}</div>
                              <div className="text-xs text-slate-500 mt-1">Instructor: {course.instructorName}</div>
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Feedback Category */}
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-3 block">
                    Feedback Category <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {feedbackCategories.map((cat) => {
                      const Icon = cat.icon;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategory(cat.id)}
                          className={`p-4 rounded-xl border-2 transition-all text-left ${category === cat.id
                              ? 'border-blue-600 bg-blue-50'
                              : 'border-slate-200 hover:border-blue-300 bg-white'
                            }`}
                        >
                          <div className="flex items-center gap-3 mb-2">
                            <Icon className={`w-5 h-5 ${category === cat.id ? 'text-blue-600' : 'text-slate-400'}`} />
                            <span className={`font-semibold text-sm ${category === cat.id ? 'text-blue-900' : 'text-slate-700'}`}>
                              {cat.label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">{cat.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sentiment */}
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-3 block">
                    Overall Sentiment (Optional)
                  </label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setSentiment('positive')}
                      className={`flex-1 p-4 rounded-xl border-2 transition-all ${sentiment === 'positive'
                          ? 'border-emerald-600 bg-emerald-50'
                          : 'border-slate-200 hover:border-emerald-300'
                        }`}
                    >
                      <Smile className={`w-8 h-8 mx-auto mb-2 ${sentiment === 'positive' ? 'text-emerald-600' : 'text-slate-400'}`} />
                      <div className={`text-sm font-semibold text-center ${sentiment === 'positive' ? 'text-emerald-900' : 'text-slate-700'}`}>
                        Positive
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSentiment('neutral')}
                      className={`flex-1 p-4 rounded-xl border-2 transition-all ${sentiment === 'neutral'
                          ? 'border-amber-600 bg-amber-50'
                          : 'border-slate-200 hover:border-amber-300'
                        }`}
                    >
                      <Meh className={`w-8 h-8 mx-auto mb-2 ${sentiment === 'neutral' ? 'text-amber-600' : 'text-slate-400'}`} />
                      <div className={`text-sm font-semibold text-center ${sentiment === 'neutral' ? 'text-amber-900' : 'text-slate-700'}`}>
                        Neutral
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSentiment('negative')}
                      className={`flex-1 p-4 rounded-xl border-2 transition-all ${sentiment === 'negative'
                          ? 'border-red-600 bg-red-50'
                          : 'border-slate-200 hover:border-red-300'
                        }`}
                    >
                      <Frown className={`w-8 h-8 mx-auto mb-2 ${sentiment === 'negative' ? 'text-red-600' : 'text-slate-400'}`} />
                      <div className={`text-sm font-semibold text-center ${sentiment === 'negative' ? 'text-red-900' : 'text-slate-700'}`}>
                        Negative
                      </div>
                    </button>
                  </div>
                </div>

                {/* Rating */}
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-3 block">
                    Course Rating (Optional)
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-10 h-10 ${star <= rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                            }`}
                        />
                      </button>
                    ))}
                    {rating > 0 && (
                      <span className="ml-4 text-slate-600 flex items-center">
                        {rating} out of 5 stars
                      </span>
                    )}
                  </div>
                </div>

                {/* Subject */}
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-3 block">
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of your feedback..."
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    required
                  />
                </div>

                {/* Message */}
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-3 block">
                    Your Feedback <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Please provide detailed feedback, suggestions, or report any issues..."
                    rows={6}
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                    required
                  />
                  <div className="flex items-center justify-between mt-2 text-sm text-slate-500">
                    <span>{message.length} characters</span>
                    <span>{message.split(/\s+/).filter(w => w).length} words</span>
                  </div>
                </div>

                {/* Anonymous Option */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                      className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <div className="font-semibold text-slate-900">Submit Anonymously</div>
                      <div className="text-sm text-slate-600">
                        Your identity will not be shared with the instructor
                      </div>
                    </div>
                  </label>
                </div>

                {/* Submit Button */}
                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    disabled={loading || !selectedCourse || !category || !subject || !message}
                    className="flex-1 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Submit Feedback
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Success Message */}
              <AnimatePresence>
                {submitted && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="fixed inset-0 bg-grey-500 backdrop-blur-sm z-50 flex items-center justify-center p-6"
                  >
                    <div className="bg-white-50 rounded-2xl shadow-2xl p-8 max-w-md text-center">
                      <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                      </div>
                      <h3 className="text-2xl font-bold text-slate-900 mb-2">Feedback Submitted!</h3>
                      <p className="text-slate-600">
                        Thank you for your feedback. Your instructor will review it soon.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8"
            >
              <h2 className="text-2xl font-bold text-slate-900 mb-6">Feedback History</h2>

              <div className="space-y-4">
                {feedbackHistory.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageSquare className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500 font-medium">No feedback submitted yet</p>
                    <p className="text-slate-400 text-sm mt-1">Start sharing your thoughts with your instructors</p>
                  </div>
                ) : (
                  feedbackHistory.map((feedback) => (
                    <motion.div
                      key={feedback.id}
                      whileHover={{ scale: 1.01 }}
                      className="border border-slate-200 rounded-xl p-6 hover:shadow-lg transition-all cursor-pointer"
                      onClick={() => setSelectedFeedback(feedback)}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-semibold text-slate-900">{feedback.courseName}</span>
                            <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor(feedback.status)}`}>
                              {feedback.status.charAt(0).toUpperCase() + feedback.status.slice(1)}
                            </span>
                          </div>
                          <h3 className="font-semibold text-lg text-slate-800">{feedback.subject}</h3>
                          <p className="text-slate-600 text-sm mt-1 line-clamp-2">{feedback.message}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {getSentimentIcon(feedback.sentiment)}
                          {feedback.rating > 0 && (
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                              <span className="text-sm font-medium text-slate-600">{feedback.rating}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <div className="flex items-center gap-4">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(feedback.createdAt).toLocaleDateString()}
                          </span>
                          {feedback.isAnonymous && (
                            <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-600">Anonymous</span>
                          )}
                        </div>
                        <button className="text-blue-600 hover:text-blue-700 flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          View Details
                        </button>
                      </div>

                      {feedback.response && (
                        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
                          <div className="flex items-center gap-2 mb-2">
                            <MessageSquare className="w-4 h-4 text-blue-600" />
                            <span className="text-sm font-semibold text-blue-900">Instructor Response</span>
                          </div>
                          <p className="text-sm text-slate-700">{feedback.response}</p>
                        </div>
                      )}
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Feedback Detail Modal */}
        <AnimatePresence>
          {selectedFeedback && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6"
              onClick={() => setSelectedFeedback(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-2xl font-bold">{selectedFeedback.subject}</h2>
                      <p className="text-blue-100 mt-1">{selectedFeedback.courseName}</p>
                    </div>
                    <button
                      onClick={() => setSelectedFeedback(null)}
                      className="text-white/80 hover:text-white transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  {/* Metadata */}
                  <div className="flex items-center gap-4 text-sm text-slate-600">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(selectedFeedback.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </span>
                    <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor(selectedFeedback.status)}`}>
                      {selectedFeedback.status.charAt(0).toUpperCase() + selectedFeedback.status.slice(1)}
                    </span>
                    {selectedFeedback.isAnonymous && (
                      <span className="px-3 py-1 bg-slate-100 rounded text-slate-600">Anonymous Submission</span>
                    )}
                  </div>

                  {/* Rating & Sentiment */}
                  <div className="flex gap-4">
                    {selectedFeedback.rating > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-600">Rating:</span>
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-5 h-5 ${star <= selectedFeedback.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300'
                                }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-600">Sentiment:</span>
                      {getSentimentIcon(selectedFeedback.sentiment)}
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-2">Your Feedback</h3>
                    <p className="text-slate-700 whitespace-pre-wrap">{selectedFeedback.message}</p>
                  </div>

                  {/* Instructor Response */}
                  {selectedFeedback.response && (
                    <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
                      <div className="flex items-center gap-2 mb-3">
                        <MessageSquare className="w-5 h-5 text-blue-600" />
                        <h3 className="font-semibold text-blue-900">Instructor Response</h3>
                      </div>
                      <p className="text-slate-700 whitespace-pre-wrap">{selectedFeedback.response}</p>
                      <p className="text-sm text-slate-500 mt-3">
                        Responded on {new Date(selectedFeedback.responseAt!).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
