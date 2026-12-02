'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Eye,
  Filter,
  GraduationCap,
  Layers,
  Mail,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react'
import type { IEnrollment } from '@/types/user'
import { useInstructorCourses } from '@/hooks/courses/useInstructorCoursesQuery'
import { useEnrolledCourseStudents } from '@/hooks/courses/useEnrolledCourseStudents'

interface CourseStudentReportProps {
  /** Course to open first. Falls back to the instructor's first course. */
  initialCourseId?: string
  /** Not used: the server always takes the instructor from the session. Kept so existing callers still compile. */
  instructorId?: string
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

type Health = 'completed' | 'on-track' | 'at-risk' | 'dropped'
type SortKey = 'name' | 'progress' | 'activity' | 'enrolled'

const DAY_MS = 86_400_000
const INACTIVE_DAYS = 14 // active students silent for this long count as at risk

const toTime = (iso?: string) => {
  const t = iso ? Date.parse(iso) : NaN
  return Number.isNaN(t) ? null : t
}
const fmtDate = (iso?: string) => {
  const t = toTime(iso)
  return t === null ? '—' : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
const daysSince = (iso?: string) => {
  const t = toTime(iso)
  return t === null ? null : Math.floor((Date.now() - t) / DAY_MS)
}
const pct = (n: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)))
const initials = (name?: string) =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?'

function getHealth(e: IEnrollment): Health {
  if (e.status === 'dropped') return 'dropped'
  if (e.status === 'completed' || e.progress >= 100) return 'completed'
  const idle = daysSince(e.lastAccessedAt) ?? daysSince(e.enrolledAt)
  return idle !== null && idle >= INACTIVE_DAYS ? 'at-risk' : 'on-track'
}

const HEALTH: Record<Health, { label: string; badge: string; icon: ReactNode }> = {
  completed: { label: 'Completed', badge: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: <Award className="w-4 h-4" /> },
  'on-track': { label: 'On track', badge: 'bg-blue-100 text-blue-700 border-blue-200', icon: <TrendingUp className="w-4 h-4" /> },
  'at-risk': { label: 'At risk', badge: 'bg-red-100 text-red-700 border-red-200', icon: <TrendingDown className="w-4 h-4" /> },
  dropped: { label: 'Dropped', badge: 'bg-slate-100 text-slate-600 border-slate-200', icon: <XCircle className="w-4 h-4" /> },
}

const barColor = (p: number) => (p >= 80 ? 'bg-emerald-500' : p >= 60 ? 'bg-blue-500' : p >= 40 ? 'bg-amber-500' : 'bg-red-500')

// Stops spreadsheet apps from running a student's name or email as a formula
const csvCell = (v: string | number) => {
  const s = String(v)
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`
}

const HealthBadge = ({ health }: { health: Health }) => (
  <span
    title={health === 'at-risk' ? `No activity for ${INACTIVE_DAYS}+ days` : undefined}
    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${HEALTH[health].badge}`}
  >
    {HEALTH[health].icon}
    {HEALTH[health].label}
  </span>
)

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function CourseStudentReportDashboard({ initialCourseId }: CourseStudentReportProps) {
  const { courses, isLoading: coursesLoading, error: coursesError, refetch } = useInstructorCourses()

  const [selectedId, setSelectedId] = useState<string | undefined>(initialCourseId)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterHealth, setFilterHealth] = useState<'all' | Health>('all')
  const [sortBy, setSortBy] = useState<SortKey>('name')
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [showCourseSelector, setShowCourseSelector] = useState(false)

  // Derived, so there is no effect to keep in sync: the chosen course, else the first one
  const selectedCourse = courses.find((c) => c.id === selectedId) ?? courses[0] ?? null

  const { students, loading: studentsLoading, error: studentsError } = useEnrolledCourseStudents(selectedCourse?.id)

  const selectedStudent = students.find((s) => s.userId === selectedUserId) ?? null

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = students.filter((s) => {
      const matchesSearch = !q || (s.studentName || '').toLowerCase().includes(q) || (s.studentEmail || '').toLowerCase().includes(q)
      return matchesSearch && (filterHealth === 'all' || getHealth(s) === filterHealth)
    })
    return list.sort((a, b) => {
      switch (sortBy) {
        case 'progress':
          return b.progress - a.progress
        case 'activity':
          return (toTime(b.lastAccessedAt) ?? 0) - (toTime(a.lastAccessedAt) ?? 0)
        case 'enrolled':
          return (toTime(b.enrolledAt) ?? 0) - (toTime(a.enrolledAt) ?? 0)
        default:
          return (a.studentName || '').localeCompare(b.studentName || '')
      }
    })
  }, [students, searchQuery, filterHealth, sortBy])

  const stats = useMemo(() => {
    const total = students.length
    return {
      total,
      averageProgress: total ? students.reduce((sum, s) => sum + pct(s.progress), 0) / total : 0,
      completed: students.filter((s) => getHealth(s) === 'completed').length,
      atRisk: students.filter((s) => getHealth(s) === 'at-risk').length,
    }
  }, [students])

  const totalLessons = (selectedCourse?.chapters ?? []).reduce((n, c) => n + (c.sections?.length ?? 0), 0)

  const handleCourseSelect = (id: string) => {
    setSelectedId(id)
    setShowCourseSelector(false)
    setSelectedUserId(null)
    setSearchQuery('')
    setFilterHealth('all')
  }

  const exportCsv = () => {
    if (!selectedCourse || filteredStudents.length === 0) return
    const rows: (string | number)[][] = [
      ['Name', 'Email', 'Status', 'Progress %', 'Lessons completed', 'Enrolled', 'Last active'],
      ...filteredStudents.map((s) => [
        s.studentName,
        s.studentEmail,
        HEALTH[getHealth(s)].label,
        pct(s.progress),
        s.completedLessons,
        fmtDate(s.enrolledAt),
        fmtDate(s.lastAccessedAt),
      ]),
    ]
    const blob = new Blob([rows.map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${selectedCourse.code}-students-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  /* ------------------------------ states -------------------------------- */
  if (coursesLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Loading courses...</p>
        </div>
      </div>
    )
  }

  if (coursesError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-slate-900 font-semibold">Couldn’t load your courses</p>
          <p className="text-slate-600 text-sm mt-1">{coursesError}</p>
          <button onClick={refetch} className="mt-5 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            Try again
          </button>
        </div>
      </div>
    )
  }

  if (!selectedCourse) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center p-6">
        <div className="text-center">
          <BookOpen className="w-14 h-14 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-700 font-semibold">You haven’t created a course yet</p>
          <p className="text-slate-500 text-sm mt-1">Student reports appear here once you have a course.</p>
        </div>
      </div>
    )
  }

  /* ------------------------------ render -------------------------------- */
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
          {/* Course selector */}
          <div className="mb-6">
            <label className="text-sm font-medium text-slate-600 mb-2 block">Select Course</label>
            <div className="relative">
              <button
                onClick={() => setShowCourseSelector((o) => !o)}
                aria-expanded={showCourseSelector}
                className="w-full md:w-auto min-w-[400px] flex items-center justify-between gap-4 px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200"
              >
                <div className="flex items-center gap-3">
                  <BookOpen className="w-6 h-6" />
                  <div className="text-left">
                    <div className="font-semibold text-lg">{selectedCourse.code}</div>
                    <div className="text-sm text-blue-100">{selectedCourse.title}</div>
                  </div>
                </div>
                <ChevronDown className={`w-5 h-5 transition-transform ${showCourseSelector ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {showCourseSelector && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowCourseSelector(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute z-50 mt-2 w-full md:w-auto min-w-[400px] max-h-96 overflow-y-auto bg-white rounded-xl shadow-2xl border border-slate-200"
                    >
                      {courses.map((course) => (
                        <button
                          key={course.id}
                          onClick={() => handleCourseSelect(course.id)}
                          className={`w-full px-6 py-4 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0 ${
                            selectedCourse.id === course.id ? 'bg-blue-50' : ''
                          }`}
                        >
                          <div className="font-semibold text-slate-900">{course.code}</div>
                          <div className="text-sm text-slate-600">{course.title}</div>
                          {course.description && <div className="text-xs text-slate-500 mt-1 line-clamp-1">{course.description}</div>}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Course info */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100 mb-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { icon: <Layers className="w-6 h-6 text-blue-600" />, value: selectedCourse.chapters?.length ?? 0, label: 'Chapters' },
                { icon: <GraduationCap className="w-6 h-6 text-emerald-600" />, value: totalLessons, label: 'Lessons' },
                { icon: <Users className="w-6 h-6 text-violet-600" />, value: selectedCourse.enrollmentCount ?? 0, label: 'Enrolled' },
                { icon: <BarChart3 className="w-6 h-6 text-amber-600" />, value: selectedCourse.level, label: selectedCourse.status },
              ].map((tile) => (
                <div key={tile.label} className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">{tile.icon}</div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">{tile.value}</div>
                    <div className="text-sm text-slate-600">{tile.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Header */}
          <div className="flex items-center justify-between mb-6 gap-4">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Student Progress Report
              </h1>
              <p className="text-slate-600 mt-2">Track enrollment and progress for {selectedCourse.code}</p>
            </div>
            <button
              onClick={exportCsv}
              disabled={filteredStudents.length === 0}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-5 h-5" />
              Export CSV
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <motion.div whileHover={{ scale: 1.02 }} className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <Users className="w-8 h-8 opacity-80" />
                <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Total</div>
              </div>
              <div className="text-3xl font-bold mb-1">{stats.total}</div>
              <div className="text-blue-100 text-sm">Enrolled Students</div>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} className="bg-gradient-to-br from-violet-500 to-violet-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <BarChart3 className="w-8 h-8 opacity-80" />
                <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Average</div>
              </div>
              <div className="text-3xl font-bold mb-1">{stats.averageProgress.toFixed(1)}%</div>
              <div className="text-violet-100 text-sm">Course Progress</div>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <Award className="w-8 h-8 opacity-80" />
                <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Done</div>
              </div>
              <div className="text-3xl font-bold mb-1">{stats.completed}</div>
              <div className="text-emerald-100 text-sm">Completed the Course</div>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <AlertCircle className="w-8 h-8 opacity-80" />
                <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Alert</div>
              </div>
              <div className="text-3xl font-bold mb-1">{stats.atRisk}</div>
              <div className="text-red-100 text-sm">Inactive {INACTIVE_DAYS}+ Days</div>
            </motion.div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>

            <div className="relative">
              <select
                value={filterHealth}
                onChange={(e) => setFilterHealth(e.target.value as 'all' | Health)}
                aria-label="Filter by status"
                className="appearance-none px-6 py-3 pr-12 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white cursor-pointer min-w-[200px]"
              >
                <option value="all">All Students</option>
                <option value="on-track">On track</option>
                <option value="completed">Completed</option>
                <option value="at-risk">At risk</option>
                <option value="dropped">Dropped</option>
              </select>
              <Filter className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sort students"
                className="appearance-none px-6 py-3 pr-12 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white cursor-pointer min-w-[180px]"
              >
                <option value="name">Sort by Name</option>
                <option value="progress">Sort by Progress</option>
                <option value="activity">Sort by Last Active</option>
                <option value="enrolled">Sort by Enrolled Date</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Students */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          {studentsLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-slate-500 text-sm">Loading students...</p>
              </div>
            </div>
          ) : studentsError ? (
            <div className="text-center py-12">
              <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
              <p className="text-slate-700 font-medium">Couldn’t load the students</p>
              <p className="text-slate-500 text-sm mt-1">{studentsError}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                  <tr>
                    {['Student', 'Status', 'Progress', 'Lessons', 'Enrolled', 'Last active', 'Actions'].map((h) => (
                      <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <AnimatePresence>
                    {filteredStudents.map((student, index) => {
                      const progress = pct(student.progress)
                      return (
                        <motion.tr
                          key={student.userId}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ delay: Math.min(index, 10) * 0.04 }}
                          className="hover:bg-slate-50 transition-colors cursor-pointer"
                          onClick={() => setSelectedUserId(student.userId)}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold">
                                {initials(student.studentName)}
                              </div>
                              <div>
                                <div className="font-semibold text-slate-900">{student.studentName || 'Unknown student'}</div>
                                <div className="text-sm text-slate-500">{student.studentEmail}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <HealthBadge health={getHealth(student)} />
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-1">
                              <span className="text-sm font-medium text-slate-700">{progress}%</span>
                              <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${progress}%` }}
                                  transition={{ duration: 1, delay: Math.min(index, 10) * 0.05 }}
                                  className={`h-full rounded-full ${barColor(progress)}`}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-sm text-slate-700">
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                              {totalLessons > 0 ? `${student.completedLessons}/${totalLessons}` : student.completedLessons}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-600">{fmtDate(student.enrolledAt)}</td>
                          <td className="px-6 py-4 text-sm text-slate-600">{fmtDate(student.lastAccessedAt)}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setSelectedUserId(student.userId)
                                }}
                                className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
                                title="View details"
                              >
                                <Eye className="w-5 h-5 text-slate-400 group-hover:text-blue-600" />
                              </button>
                              <a
                                href={`mailto:${student.studentEmail}`}
                                onClick={(e) => e.stopPropagation()}
                                className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
                                title="Send email"
                              >
                                <Mail className="w-5 h-5 text-slate-400 group-hover:text-blue-600" />
                              </a>
                            </div>
                          </td>
                        </motion.tr>
                      )
                    })}
                  </AnimatePresence>
                </tbody>
              </table>

              {filteredStudents.length === 0 && (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">No students found</p>
                  <p className="text-slate-400 text-sm mt-1">
                    {students.length === 0 ? 'No students are enrolled in this course yet.' : 'Try adjusting your search or filters.'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Student detail */}
      <AnimatePresence>
        {selectedStudent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6"
            onClick={() => setSelectedUserId(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Student details"
            >
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold">
                      {initials(selectedStudent.studentName)}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold">{selectedStudent.studentName || 'Unknown student'}</h2>
                      <p className="text-blue-100 mt-1">{selectedStudent.studentEmail}</p>
                      <div className="flex items-center gap-2 mt-2 text-sm bg-white/20 px-3 py-1 rounded-lg w-fit">
                        <BookOpen className="w-4 h-4" />
                        <span>
                          {selectedCourse.code} - {selectedCourse.title}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 mt-3 text-sm">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Enrolled: {fmtDate(selectedStudent.enrolledAt)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          Last active: {fmtDate(selectedStudent.lastAccessedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setSelectedUserId(null)} className="text-white/80 hover:text-white transition-colors" aria-label="Close">
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>
              </div>

              <div className="p-8 space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
                    <div className="text-blue-600 text-sm font-medium mb-1">Progress</div>
                    <div className="text-3xl font-bold text-blue-700">{pct(selectedStudent.progress)}%</div>
                  </div>
                  <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-4 border border-emerald-200">
                    <div className="text-emerald-600 text-sm font-medium mb-1">Lessons done</div>
                    <div className="text-3xl font-bold text-emerald-700">
                      {totalLessons > 0 ? `${selectedStudent.completedLessons}/${totalLessons}` : selectedStudent.completedLessons}
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-violet-50 to-violet-100 rounded-xl p-4 border border-violet-200">
                    <div className="text-violet-600 text-sm font-medium mb-2">Status</div>
                    <HealthBadge health={getHealth(selectedStudent)} />
                  </div>
                </div>

                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${barColor(pct(selectedStudent.progress))}`} style={{ width: `${pct(selectedStudent.progress)}%` }} />
                </div>

                <div className="flex gap-3 pt-2">
                  <a
                    href={`mailto:${selectedStudent.studentEmail}`}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium flex items-center justify-center gap-2"
                  >
                    <Mail className="w-5 h-5" /> Send Email
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

