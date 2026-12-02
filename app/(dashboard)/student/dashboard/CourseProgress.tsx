'use client'

import React, { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  Loader2,
  PlayCircle,
  TrendingUp,
  Video,
} from 'lucide-react'
import useUserEnrolledCourses from '@/hooks/courses/useUserEnrolledCourses'
import { useAuth } from '@/context/AuthContext'
import type { EnrolledCourse, ICourseProgress } from '@/types/user'

// What the enrolled-courses hook attaches on top of the base course
type CourseView = EnrolledCourse & {
  progressData?: Partial<ICourseProgress> & { currentVideoTime?: number; completedSections?: string[] }
  completedLessons?: number
  currentChapter?: { id?: string; title: string }
  currentSection?: { id?: string; title: string }
  currentVideo?: { title: string }
}

type Filter = 'all' | 'in-progress' | 'completed'
type SortBy = 'recent' | 'progress' | 'title'

const clampPct = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)))
const progressOf = (c: CourseView) => clampPct(c.progressData?.totalProgress ?? c.progress)
const lastWatchedOf = (c: CourseView) => c.progressData?.lastWatchedAt ?? c.lastAccessed

const formatDate = (iso?: string) => {
  if (!iso) return 'N/A'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? 'N/A'
    : new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(d)
}

// Course durations are stored in seconds
const formatDuration = (seconds?: number) => {
  if (!seconds) return 'N/A'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

const getProgressColor = (p: number) =>
  p >= 75 ? 'bg-green-500' : p >= 50 ? 'bg-blue-500' : p >= 25 ? 'bg-yellow-500' : 'bg-gray-400'

const getProgressStatus = (p: number) =>
  p >= 100 ? 'Completed!' : p >= 75 ? 'Almost there!' : p >= 50 ? 'Good progress' : p >= 25 ? 'Getting started' : 'Just begun'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All Courses' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
]

const CourseProgressPage = () => {
  const { user } = useAuth()
  const { data, isLoading, isError } = useUserEnrolledCourses(user?.id)
  const [filter, setFilter] = useState<Filter>('all')
  const [sortBy, setSortBy] = useState<SortBy>('recent')
  const router = useRouter()

  const courses = useMemo(() => (data ?? []) as CourseView[], [data])

  const stats = useMemo(() => {
    const total = courses.length
    const values = courses.map(progressOf)
    return {
      totalCourses: total,
      avgProgress: total ? Math.round(values.reduce((a, b) => a + b, 0) / total) : 0,
      completed: values.filter((p) => p >= 100).length,
      inProgress: values.filter((p) => p > 0 && p < 100).length,
    }
  }, [courses])

  const filteredCourses = useMemo(() => {
    const list = courses.filter((c) => {
      const p = progressOf(c)
      if (filter === 'in-progress') return p > 0 && p < 100
      if (filter === 'completed') return p >= 100
      return true
    })
    return list.sort((a, b) => {
      if (sortBy === 'progress') return progressOf(b) - progressOf(a)
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '')
      const ta = new Date(lastWatchedOf(a) ?? 0).getTime() || 0
      const tb = new Date(lastWatchedOf(b) ?? 0).getTime() || 0
      return tb - ta
    })
  }, [courses, filter, sortBy])

  const handleContinueCourse = (course: CourseView) => {
    // Resume in the chapter the student was last in, else the first chapter
    const chapterId = course.currentChapter?.id ?? course.chapters?.[0]?.id
    router.push(
      chapterId ? `/student/courses/${course.id}/chapters/${chapterId}` : `/student/courses/${course.id}`,
      { scroll: false }
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading your courses...</p>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️</div>
          <p className="text-slate-800 font-semibold mb-2">Error loading courses</p>
          <p className="text-slate-600">Please try refreshing the page</p>
        </div>
      </div>
    )
  }

  const statCards = [
    { label: 'Total Courses', value: stats.totalCourses, icon: BookOpen, color: 'text-blue-500' },
    { label: 'Avg Progress', value: `${stats.avgProgress}%`, icon: TrendingUp, color: 'text-green-500' },
    { label: 'Completed', value: stats.completed, icon: Award, color: 'text-yellow-500' },
    { label: 'In Progress', value: stats.inProgress, icon: PlayCircle, color: 'text-purple-500' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-800 mb-2">My Learning Progress</h1>
          <p className="text-slate-600">Track your progress across all enrolled courses</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {statCards.map((card) => (
            <div key={card.label} className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">{card.label}</p>
                  <p className="text-3xl font-bold text-slate-800">{card.value}</p>
                </div>
                <card.icon className={`w-10 h-10 ${card.color} opacity-20`} />
              </div>
            </div>
          ))}
        </div>

        {/* Filters: shown whenever the student has courses, so an empty filter result can't hide them */}
        {courses.length > 0 && (
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 mb-6">
            <div className="flex flex-wrap gap-4 items-center justify-between">
              <div className="flex gap-2">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      filter === f.key
                        ? 'bg-blue-500 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortBy)}
                aria-label="Sort courses"
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="recent">Recently Accessed</option>
                <option value="progress">Progress</option>
                <option value="title">Title</option>
              </select>
            </div>
          </div>
        )}

        {/* Course cards */}
        {filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredCourses.map((course) => {
              const progress = progressOf(course)
              const completedSections = course.progressData?.completedSections?.length ?? course.completedLessons ?? 0
              const totalSections =
                course.chapters?.reduce((acc, ch) => acc + (ch.sections?.length ?? 0), 0) || course.totalLessons || 0
              const thumb = course.image || course.thumbnails?.[0]
              const resumeAt = course.progressData?.currentVideoTime ?? 0
              const currentTitle = course.currentVideo?.title ?? course.currentSection?.title

              return (
                <div
                  key={course.id}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow"
                >
                  {/* Header with thumbnail */}
                  <div className="relative h-48 bg-gradient-to-br from-blue-500 to-purple-600">
                    {thumb && (
                      <>
                        <Image
                          src={thumb}
                          alt={course.title || 'Course'}
                          fill
                          unoptimized
                          sizes="(min-width: 1024px) 50vw, 100vw"
                          className="object-cover opacity-50"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      </>
                    )}
                    <div className="absolute bottom-4 left-4 right-4">
                      <h3 className="text-xl font-bold text-white mb-1">{course.title || 'Untitled Course'}</h3>
                      <p className="text-sm text-white/80">by {course.instructorName || 'Unknown Instructor'}</p>
                    </div>
                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full">
                      <span className="text-sm font-bold text-slate-800">{progress}%</span>
                    </div>
                  </div>

                  <div className="p-6">
                    {/* Progress bar */}
                    <div className="mb-6">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium text-slate-700">Overall Progress</span>
                        <span className="text-xs text-slate-500">{getProgressStatus(progress)}</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full ${getProgressColor(progress)} transition-all duration-500 rounded-full`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Current section */}
                    {(currentTitle || course.currentChapter) && (
                      <div className="bg-blue-50 rounded-lg p-4 mb-4 border border-blue-100">
                        <div className="flex items-start gap-3">
                          <Video className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-blue-600 font-medium mb-1">CURRENTLY WATCHING</p>
                            <p className="text-sm font-semibold text-slate-800 truncate">
                              {currentTitle || 'Continue where you left off'}
                            </p>
                            {course.currentChapter && (
                              <p className="text-xs text-slate-600 mt-1">
                                {course.currentChapter.title}
                                {course.currentSection && ` • ${course.currentSection.title}`}
                              </p>
                            )}
                            {resumeAt > 0 && (
                              <p className="text-xs text-slate-500 mt-2">Resume at {formatTime(resumeAt)}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Stats grid */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <div>
                          <p className="text-xs text-slate-600">Completed</p>
                          <p className="text-sm font-semibold text-slate-800">
                            {completedSections}/{totalSections} sections
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-blue-500" />
                        <div>
                          <p className="text-xs text-slate-600">Duration</p>
                          <p className="text-sm font-semibold text-slate-800">{formatDuration(course.duration)}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-purple-500" />
                        <div>
                          <p className="text-xs text-slate-600">Last Watched</p>
                          <p className="text-sm font-semibold text-slate-800">{formatDate(lastWatchedOf(course))}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-orange-500" />
                        <div>
                          <p className="text-xs text-slate-600">Level</p>
                          <p className="text-sm font-semibold text-slate-800">{course.level || 'N/A'}</p>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleContinueCourse(course)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <PlayCircle className="w-5 h-5" />
                      {progress === 0 ? 'Start Course' : progress >= 100 ? 'Review Course' : 'Continue Learning'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200">
            <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-800 mb-2">
              {filter === 'all' ? 'No courses yet' : `No ${filter.replace('-', ' ')} courses`}
            </h3>
            <p className="text-slate-600 mb-6">
              {filter === 'all'
                ? 'Start your learning journey by enrolling in a course'
                : `You don't have any ${filter.replace('-', ' ')} courses yet`}
            </p>
            <button
              onClick={() => (filter === 'all' ? router.push('/courses') : setFilter('all'))}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
            >
              {filter === 'all' ? 'Browse Courses' : 'View All Courses'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default CourseProgressPage

