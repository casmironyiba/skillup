'use client'
import { useCallback, useEffect, useState } from 'react'
import type { ICourse } from '@/types/user'

export type EnrolledCourse = ICourse & {
  progress: number
  completedSections: number
  totalSections: number
  lastActivityAt: string | null
}

export interface MyCourseStats {
  totalCourses: number
  completedCourses: number
  learningHours: number
  averageProgress: number
}

const EMPTY_STATS: MyCourseStats = { totalCourses: 0, completedCourses: 0, learningHours: 0, averageProgress: 0 }

export default function useMyCourses() {
  const [courses, setCourses] = useState<EnrolledCourse[]>([])
  const [stats, setStats] = useState<MyCourseStats>(EMPTY_STATS)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [unauthorized, setUnauthorized] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setIsLoading(true)
    setError(null)

    ;(async () => {
      try {
        const res = await fetch('/api/users/me/courses', { signal: controller.signal })
        const data = await res.json().catch(() => null)
        if (res.status === 401) {
          setUnauthorized(true)
          return
        }
        if (!res.ok) throw new Error(data?.error ?? 'Failed to load your courses')
        setUnauthorized(false)
        setCourses(data.courses ?? [])
        setStats(data.stats ?? EMPTY_STATS)
      } catch (e: any) {
        if (e?.name !== 'AbortError') setError(e?.message ?? 'Failed to load your courses')
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    })()

    return () => controller.abort()
  }, [reloadKey])

  const refetch = useCallback(() => setReloadKey((k) => k + 1), [])

  return { courses, stats, isLoading, error, unauthorized, refetch }
}
