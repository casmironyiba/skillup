'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, Send, Star, MessageSquare, FileText, AlertCircle, CheckCircle2, X, Smile, Meh, Frown,
  Calendar, User, ChevronDown, History, Eye, Trash2, Loader2, type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import useMyCourses from '@/hooks/courses/useMyCourses'
import {
  FEEDBACK_LIMITS, type FeedbackCategoryId, type FeedbackSentiment, type FeedbackStatus,
} from '@/lib/feedbackConstants'

interface Props {
  studentName?: string
  studentEmail?: string
}

interface FeedbackItem {
  id: string
  courseId: string
  courseName: string
  category: FeedbackCategoryId
  subject: string
  message: string
  rating: number
  sentiment: FeedbackSentiment
  isAnonymous: boolean
  status: FeedbackStatus
  createdAt: string
  response: string | null
  responseAt: string | null
}

const CATEGORIES: { id: FeedbackCategoryId; label: string; icon: LucideIcon; description: string }[] = [
  { id: 'course_content', label: 'Course Content', icon: FileText, description: 'Feedback about lectures, materials, and curriculum' },
  { id: 'teaching_style', label: 'Teaching Style', icon: User, description: 'Comments on teaching methods and delivery' },
  { id: 'assignments', label: 'Assignments & Projects', icon: BookOpen, description: 'Feedback on homework, projects, and grading' },
  { id: 'general', label: 'General Feedback', icon: MessageSquare, description: 'Any other comments or suggestions' },
  { id: 'issue', label: 'Report an Issue', icon: AlertCircle, description: 'Report technical or course-related problems' },
]

const SENTIMENTS: {
  value: FeedbackSentiment; label: string; Icon: LucideIcon; active: string; hover: string; icon: string; text: string
}[] = [
  { value: 'positive', label: 'Positive', Icon: Smile, active: 'border-emerald-600 bg-emerald-50', hover: 'hover:border-emerald-300', icon: 'text-emerald-600', text: 'text-emerald-900' },
  { value: 'neutral', label: 'Neutral', Icon: Meh, active: 'border-amber-600 bg-amber-50', hover: 'hover:border-amber-300', icon: 'text-amber-600', text: 'text-amber-900' },
  { value: 'negative', label: 'Negative', Icon: Frown, active: 'border-red-600 bg-red-50', hover: 'hover:border-red-300', icon: 'text-red-600', text: 'text-red-900' },
]

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((n) => n[0].toUpperCase()).join('') || 'S'

const statusLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const getStatusColor = (status: string) => {
  if (status === 'responded') return 'bg-emerald-100 text-emerald-700 border-emerald-200'
  if (status === 'reviewed') return 'bg-blue-100 text-blue-700 border-blue-200'
  return 'bg-slate-100 text-slate-700 border-slate-200'
}

const getSentimentIcon = (sent: string) => {
  if (sent === 'positive') return <Smile className="w-5 h-5 text-emerald-600" />
  if (sent === 'negative') return <Frown className="w-5 h-5 text-red-600" />
  return <Meh className="w-5 h-5 text-amber-600" />
}

export default function StudentFeedbackForm({ studentName, studentEmail }: Props) {
  const { userData } = useAuth()
  const displayName = studentName || userData?.name || 'Student'
  const displayEmail = studentEmail || (userData as any)?.email || ''

  const { courses, isLoading: coursesLoading } = useMyCourses()

  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [showCourseSelector, setShowCourseSelector] = useState(false)
  const [category, setCategory] = useState<FeedbackCategoryId | ''>('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [rating, setRating] = useState(0)
  const [sentiment, setSentiment] = useState<FeedbackSentiment | null>(null)
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const [showHistory, setShowHistory] = useState(false)
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackItem[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState('')
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [detailError, setDetailError] = useState('')

  const selectorRef = useRef<HTMLDivElement>(null)
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const courseOptions = courses.map((c: any) => ({
    id: String(c.id),
    title: c.title ?? 'Untitled course',
    code: c.code as string | undefined,
    instructorName: c.instructorName as string | undefined,
  }))
  const selectedCourse = courseOptions.find((c) => c.id === selectedCourseId) ?? null

  // Preselect the first course once the list arrives, without resetting a choice the student already made
  useEffect(() => {
    if (!selectedCourseId && courseOptions.length > 0) setSelectedCourseId(courseOptions[0].id)
  }, [courseOptions, selectedCourseId])

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true)
    setHistoryError('')
    try {
      const res = await fetch('/api/student/feedback')
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? 'Failed to load your feedback')
      setFeedbackHistory(data.feedback ?? [])
    } catch (e: any) {
      setHistoryError(e?.message ?? 'Failed to load your feedback')
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  // Close the course picker on outside click or Escape
  useEffect(() => {
    if (!showCourseSelector) return
    const onDown = (e: MouseEvent) => {
      if (!selectorRef.current?.contains(e.target as Node)) setShowCourseSelector(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setShowCourseSelector(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [showCourseSelector])

  useEffect(() => () => {
    if (successTimer.current) clearTimeout(successTimer.current)
  }, [])

  useEffect(() => {
    setConfirmDelete(false)
    setDetailError('')
  }, [selectedFeedback])

  const canSubmit =
    !!selectedCourse &&
    !!category &&
    subject.trim().length >= FEEDBACK_LIMITS.minSubject &&
    message.trim().length >= FEEDBACK_LIMITS.minMessage &&
    !loading

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit || !selectedCourse) return

    setLoading(true)
    setSubmitError('')
    try {
      const res = await fetch('/api/student/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: selectedCourse.id,
          category,
          subject,
          message,
          rating,
          sentiment: sentiment ?? 'neutral',
          isAnonymous,
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? 'Failed to submit feedback')

      setCategory('')
      setSubject('')
      setMessage('')
      setRating(0)
      setSentiment(null)
      setIsAnonymous(false)
      setSubmitted(true)
      loadHistory()
      successTimer.current = setTimeout(() => setSubmitted(false), 2500)
    } catch (err: any) {
      setSubmitError(err?.message ?? 'Failed to submit feedback')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    setDeleting(true)
    setDetailError('')
    try {
      const res = await fetch(`/api/student/feedback/${id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? 'Failed to delete feedback')
      setFeedbackHistory((h) => h.filter((f) => f.id !== id))
      setSelectedFeedback(null)
    } catch (err: any) {
      setDetailError(err?.message ?? 'Failed to delete feedback')
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Course Feedback &amp; Reports
              </h1>
              <p className="text-slate-600 mt-2">Share your thoughts, suggestions, and concerns with your instructors</p>
            </div>
            <button
              type="button"
              onClick={() => setShowHistory((s) => !s)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-slate-600 to-slate-700 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium"
            >
              <History className="w-5 h-5" />
              {showHistory ? 'New Feedback' : 'View History'}
            </button>
          </div>

          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg">
              {initials(displayName)}
            </div>
            <div>
              <div className="font-semibold text-slate-900">{displayName}</div>
              {displayEmail && <div className="text-sm text-slate-600">{displayEmail}</div>}
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {!showHistory ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8"
            >
              {!coursesLoading && courseOptions.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600 font-medium">You&apos;re not enrolled in any courses yet</p>
                  <p className="text-slate-400 text-sm mt-1">Enroll in a course to share feedback with its instructor.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {submitError && (
                    <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {/* Course */}
                  <div>
                    <label className="text-sm font-semibold text-slate-700 mb-3 block">
                      Select Course <span className="text-red-500">*</span>
                    </label>
                    <div className="relative" ref={selectorRef}>
                      <button
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={showCourseSelector}
                        disabled={coursesLoading}
                        onClick={() => setShowCourseSelector((s) => !s)}
                        className="w-full flex items-center justify-between gap-4 px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 disabled:opacity-70"
                      >
                        <div className="flex items-center gap-3">
                          {coursesLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <BookOpen className="w-5 h-5" />}
                          <div className="text-left">
                            <div className="font-semibold">
                              {coursesLoading ? 'Loading your courses…' : selectedCourse?.code || selectedCourse?.title || 'Choose a course'}
                            </div>
                            {selectedCourse?.code && <div className="text-sm text-blue-100">{selectedCourse.title}</div>}
                          </div>
                        </div>
                        <ChevronDown className={`w-5 h-5 transition-transform ${showCourseSelector ? 'rotate-180' : ''}`} />
                      </button>

                      <AnimatePresence>
                        {showCourseSelector && (
                          <motion.div
                            role="listbox"
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute z-50 mt-2 w-full max-h-72 overflow-y-auto bg-white rounded-xl shadow-2xl border border-slate-200"
                          >
                            {courseOptions.map((course) => (
                              <button
                                key={course.id}
                                type="button"
                                role="option"
                                aria-selected={selectedCourseId === course.id}
                                onClick={() => {
                                  setSelectedCourseId(course.id)
                                  setShowCourseSelector(false)
                                }}
                                className={`w-full px-6 py-4 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0 ${
                                  selectedCourseId === course.id ? 'bg-blue-50' : ''
                                }`}
                              >
                                <div className="font-semibold text-slate-900">{course.code || course.title}</div>
                                {course.code && <div className="text-sm text-slate-600">{course.title}</div>}
                                {course.instructorName && (
                                  <div className="text-xs text-slate-500 mt-1">Instructor: {course.instructorName}</div>
                                )}
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Category */}
                  <div>
                    <label className="text-sm font-semibold text-slate-700 mb-3 block">
                      Feedback Category <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {CATEGORIES.map(({ id, label, icon: Icon, description }) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={category === id}
                          onClick={() => setCategory(id)}
                          className={`p-4 rounded-xl border-2 transition-all text-left ${
                            category === id ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:border-blue-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3 mb-2">
                            <Icon className={`w-5 h-5 ${category === id ? 'text-blue-600' : 'text-slate-400'}`} />
                            <span className={`font-semibold text-sm ${category === id ? 'text-blue-900' : 'text-slate-700'}`}>{label}</span>
                          </div>
                          <p className="text-xs text-slate-500">{description}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sentiment */}
                  <div>
                    <label className="text-sm font-semibold text-slate-700 mb-3 block">Overall Sentiment (Optional)</label>
                    <div className="flex gap-3">
                      {SENTIMENTS.map(({ value, label, Icon, active, hover, icon, text }) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={sentiment === value}
                          onClick={() => setSentiment((s) => (s === value ? null : value))}
                          className={`flex-1 p-4 rounded-xl border-2 transition-all ${sentiment === value ? active : `border-slate-200 ${hover}`}`}
                        >
                          <Icon className={`w-8 h-8 mx-auto mb-2 ${sentiment === value ? icon : 'text-slate-400'}`} />
                          <div className={`text-sm font-semibold text-center ${sentiment === value ? text : 'text-slate-700'}`}>{label}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rating */}
                  <div>
                    <label className="text-sm font-semibold text-slate-700 mb-3 block">Course Rating (Optional)</label>
                    <div className="flex gap-2 items-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          aria-label={`${star} star${star > 1 ? 's' : ''}`}
                          onClick={() => setRating((r) => (r === star ? 0 : star))}
                          className="transition-transform hover:scale-110"
                        >
                          <Star className={`w-10 h-10 ${star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                        </button>
                      ))}
                      {rating > 0 && <span className="ml-4 text-slate-600">{rating} out of 5 stars</span>}
                    </div>
                  </div>

                  {/* Subject */}
                  <div>
                    <label htmlFor="fb-subject" className="text-sm font-semibold text-slate-700 mb-3 block">
                      Subject <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="fb-subject"
                      type="text"
                      value={subject}
                      maxLength={FEEDBACK_LIMITS.subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Brief summary of your feedback..."
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    />
                  </div>

                  {/* Message */}
                  <div>
                    <label htmlFor="fb-message" className="text-sm font-semibold text-slate-700 mb-3 block">
                      Your Feedback <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="fb-message"
                      value={message}
                      maxLength={FEEDBACK_LIMITS.message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Please provide detailed feedback, suggestions, or report any issues..."
                      rows={6}
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                    />
                    <div className="flex items-center justify-between mt-2 text-sm text-slate-500">
                      <span>
                        {message.trim().length < FEEDBACK_LIMITS.minMessage
                          ? `At least ${FEEDBACK_LIMITS.minMessage} characters`
                          : `${message.split(/\s+/).filter(Boolean).length} words`}
                      </span>
                      <span className="tabular-nums">{message.length}/{FEEDBACK_LIMITS.message}</span>
                    </div>
                  </div>

                  {/* Anonymous */}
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
                        <div className="text-sm text-slate-600">Your name and email will not be shared with the instructor</div>
                      </div>
                    </label>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button
                      type="submit"
                      disabled={!canSubmit}
                      className="flex-1 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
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
              )}

              {/* Success overlay */}
              <AnimatePresence>
                {submitted && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6"
                    onClick={() => setSubmitted(false)}
                  >
                    <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md text-center">
                      <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                      </div>
                      <h3 className="text-2xl font-bold text-slate-900 mb-2">Feedback Submitted!</h3>
                      <p className="text-slate-600">Thank you for your feedback. Your instructor will review it soon.</p>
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

              {historyLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                </div>
              ) : historyError ? (
                <div className="text-center py-12">
                  <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
                  <p className="text-slate-700 mb-4">{historyError}</p>
                  <button type="button" onClick={loadHistory} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50">
                    Try again
                  </button>
                </div>
              ) : feedbackHistory.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">No feedback submitted yet</p>
                  <p className="text-slate-400 text-sm mt-1">Start sharing your thoughts with your instructors</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {feedbackHistory.map((feedback) => (
                    <motion.div
                      key={feedback.id}
                      whileHover={{ scale: 1.01 }}
                      className="border border-slate-200 rounded-xl p-6 hover:shadow-lg transition-all cursor-pointer"
                      onClick={() => setSelectedFeedback(feedback)}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <span className="font-semibold text-slate-900">{feedback.courseName}</span>
                            <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor(feedback.status)}`}>
                              {statusLabel(feedback.status)}
                            </span>
                          </div>
                          <h3 className="font-semibold text-lg text-slate-800">{feedback.subject}</h3>
                          <p className="text-slate-600 text-sm mt-1 line-clamp-2">{feedback.message}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2 ml-4">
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
                          {feedback.isAnonymous && <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-600">Anonymous</span>}
                        </div>
                        <span className="text-blue-600 flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          View Details
                        </span>
                      </div>

                      {feedback.response && (
                        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
                          <div className="flex items-center gap-2 mb-2">
                            <MessageSquare className="w-4 h-4 text-blue-600" />
                            <span className="text-sm font-semibold text-blue-900">Instructor Response</span>
                          </div>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">{feedback.response}</p>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Detail modal */}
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
                role="dialog"
                aria-modal="true"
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
                      type="button"
                      aria-label="Close"
                      onClick={() => setSelectedFeedback(null)}
                      className="text-white/80 hover:text-white transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  <div className="flex items-center gap-4 text-sm text-slate-600 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(selectedFeedback.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </span>
                    <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor(selectedFeedback.status)}`}>
                      {statusLabel(selectedFeedback.status)}
                    </span>
                    {selectedFeedback.isAnonymous && (
                      <span className="px-3 py-1 bg-slate-100 rounded text-slate-600">Anonymous Submission</span>
                    )}
                  </div>

                  <div className="flex gap-4 flex-wrap">
                    {selectedFeedback.rating > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-600">Rating:</span>
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-5 h-5 ${star <= selectedFeedback.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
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

                  <div>
                    <h3 className="font-semibold text-slate-900 mb-2">Your Feedback</h3>
                    <p className="text-slate-700 whitespace-pre-wrap">{selectedFeedback.message}</p>
                  </div>

                  {selectedFeedback.response && (
                    <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
                      <div className="flex items-center gap-2 mb-3">
                        <MessageSquare className="w-5 h-5 text-blue-600" />
                        <h3 className="font-semibold text-blue-900">Instructor Response</h3>
                      </div>
                      <p className="text-slate-700 whitespace-pre-wrap">{selectedFeedback.response}</p>
                      {selectedFeedback.responseAt && (
                        <p className="text-sm text-slate-500 mt-3">
                          Responded on {new Date(selectedFeedback.responseAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  )}

                  {detailError && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                      {detailError}
                    </p>
                  )}

                  {selectedFeedback.status === 'submitted' && (
                    <div className="flex justify-end">
                      {confirmDelete ? (
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => handleDelete(selectedFeedback.id)}
                          className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                          Confirm delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(true)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete feedback
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

