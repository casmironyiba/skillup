'use client'

import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { BookmarkPlus, BookOpen, MoreVertical, Play, Star, TrendingUp } from 'lucide-react'
import type { ICourse } from '@/types/user'

// Extra fields the dashboard attaches on top of the base course
export type ContinueCourse = ICourse & {
  completedLessons?: number
  timeLeft?: string
  nextLesson?: string
}

export type RecommendedCourse = ICourse & {
  reason?: string
}

const clampPct = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)))

// Course durations are stored in seconds
const formatDuration = (seconds?: number) => {
  if (!seconds) return null
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

const DIFFICULTY_COLORS: Record<ICourse['level'], string> = {
  Beginner: 'bg-green-100 text-green-800',
  Intermediate: 'bg-yellow-100 text-yellow-800',
  Advanced: 'bg-red-100 text-red-800',
}

interface StatCardProps {
  title: string
  value: ReactNode
  icon: LucideIcon
  color: string
  subtitle?: ReactNode
  trend?: ReactNode
}

const StatCard = ({ title, value, icon: Icon, color, subtitle, trend }: StatCardProps) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      {trend && (
        <div className="text-right">
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          <div className="text-xs text-green-600 flex items-center gap-1">
            <TrendingUp size={12} />
            {trend}
          </div>
        </div>
      )}
    </div>
    <div className="mt-4">
      {!trend && <h3 className="text-2xl font-bold text-gray-900">{value}</h3>}
      <p className="text-gray-600 font-medium">{title}</p>
      {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
    </div>
  </div>
)

interface CourseCardProps {
  course: ContinueCourse
  onContinue?: (course: ContinueCourse) => void
  onSave?: (course: ContinueCourse) => void
}

const CourseCard = ({ course, onContinue, onSave }: CourseCardProps) => {
  const progress = clampPct(course.progress)

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 mb-1">{course.title}</h3>
          <p className="text-sm text-gray-600 mb-2">by {course.instructorName}</p>
          <div className="flex items-center gap-3">
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${DIFFICULTY_COLORS[course.level]}`}>
              {course.level}
            </span>
            <div className="flex items-center gap-1">
              <Star size={14} className="text-yellow-400 fill-current" />
              <span className="text-sm font-medium">{Number(course.rating || 0).toFixed(1)}</span>
            </div>
          </div>
        </div>
        <button type="button" className="text-gray-400 hover:text-gray-600" aria-label="More options">
          <MoreVertical size={16} />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Progress</span>
            <span className="font-medium">{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-blue-500 h-3 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>
              {course.completedLessons ?? 0}/{course.totalLessons ?? 0} lessons
            </span>
            {course.timeLeft && <span>{course.timeLeft} left</span>}
          </div>
        </div>

        {course.nextLesson && (
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm text-gray-600 mb-1">Next lesson:</p>
            <p className="font-medium text-gray-900">{course.nextLesson}</p>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onContinue?.(course)}
            className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            <Play size={14} />
            Continue Learning
          </button>
          <button
            type="button"
            onClick={() => onSave?.(course)}
            aria-label="Save course"
            className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <BookmarkPlus size={16} className="text-gray-600" />
          </button>
        </div>
      </div>
    </div>
  )
}

interface RecommendationCardProps {
  course: RecommendedCourse
  onEnroll?: (course: RecommendedCourse) => void
}

const RecommendationCard = ({ course, onEnroll }: RecommendationCardProps) => {
  const duration = formatDuration(course.duration)

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3">
        <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
          <BookOpen size={20} className="text-gray-600" />
        </div>
        <div className="flex-1">
          <h4 className="font-semibold text-gray-900 mb-1">{course.title}</h4>
          <p className="text-sm text-gray-600 mb-2">by {course.instructorName}</p>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex items-center gap-1">
              <Star size={12} className="text-yellow-400 fill-current" />
              <span className="text-sm">{Number(course.rating || 0).toFixed(1)}</span>
            </div>
            <span className="text-sm text-gray-500">
              {(course.enrollmentCount ?? 0).toLocaleString()} students
            </span>
            {duration && <span className="text-sm text-gray-500">{duration}</span>}
          </div>
          {course.reason && <p className="text-xs text-blue-600 mb-3">{course.reason}</p>}
          <button
            type="button"
            onClick={() => onEnroll?.(course)}
            className="w-full bg-blue-600 text-white py-2 px-3 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Enroll Now
          </button>
        </div>
      </div>
    </div>
  )
}

export { StatCard, CourseCard, RecommendationCard }

