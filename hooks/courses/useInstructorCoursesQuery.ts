import { useCallback, useEffect, useState } from 'react'
import type { ICourse } from '@/types/user'

/** The signed-in instructor's courses (replaces the Firebase realtime hook). */
export function useInstructorCourses() {
  const [courses, setCourses] = useState<ICourse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const refetch = useCallback(() => setReloadKey((k) => k + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    setIsLoading(true)
    setError(null)

    const load = async () => {
      try {
        const res = await fetch('/api/instructor/courses', { cache: 'no-store', signal: controller.signal })
        const data: { courses?: ICourse[]; error?: string } = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || `Failed to load courses (${res.status})`)
        setCourses(Array.isArray(data.courses) ? data.courses : [])
      } catch (err) {
        if (controller.signal.aborted) return
        console.error('Error fetching instructor courses:', err)
        setError(err instanceof Error ? err.message : 'Failed to load courses')
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [reloadKey])

  return { courses, isLoading, error, refetch }
}
