import { useEffect, useState } from 'react'
import useUserEnrolledCourses from './courses/useUserEnrolledCourses'

// Types for student dashboard
export interface IStudentMetrics {
  coursesEnrolled: number
  coursesCompleted: number
  coursesInProgress: number
  totalLearningHours: number
  certificatesEarned: number
  averageProgress: number
  currentStreak: number
  longestStreak: number
}

export interface IEnrolledCourse {
  courseId: string
  courseTitle: string
  instructorName: string
  category: string
  progress: number
  lastAccessed?: string
  thumbnailUrl?: string
  isCompleted: boolean
  enrolledAt: string
}

export interface ILearningActivity {
  id: string
  type: 'lesson_completed' | 'quiz_completed' | 'certificate_earned' | 'course_started'
  courseTitle: string
  title: string
  time: string
  points?: number
}

export interface IWeeklyProgress {
  day: string
  hours: number
  lessons: number
}

export interface ICourseProgress {
  courseId: string
  courseTitle: string
  progress: number
  category: string
}

interface DashboardPayload {
  profile: any
  metrics: IStudentMetrics
  courseProgress: ICourseProgress[]
  recentActivity: ILearningActivity[]
  weeklyProgress: IWeeklyProgress[]
}

export function useStudentDashboardData(studentId: string) {
  const { data: courses, isLoading: coursesLoading } = useUserEnrolledCourses(studentId)
  const [data, setData] = useState<DashboardPayload | null>(null)
  const [dashLoading, setDashLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  console.log(courses)
  useEffect(() => {
    if (!studentId) return
    const controller = new AbortController()

    const load = async () => {
      setDashLoading(true)
      setError(null)
      try {
        const res = await fetch('/api/student/dashboard', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`Failed to load dashboard (${res.status})`)
        setData(await res.json())
      } catch (err: any) {
        if (err.name === 'AbortError') return
        console.error('Error loading student dashboard:', err)
        setError(err.message)
      } finally {
        if (!controller.signal.aborted) setDashLoading(false)
      }
    }

    load()
    return () => controller.abort()
  }, [studentId])

  return {
    profile: data?.profile ?? null,
    metrics: data?.metrics ?? null,
    enrolledCourses: courses,
    weeklyProgress: data?.weeklyProgress ?? [],
    courseProgress: data?.courseProgress ?? [],
    recentActivity: data?.recentActivity ?? [],
    isLoading: dashLoading || coursesLoading,
    error,
  }
}
