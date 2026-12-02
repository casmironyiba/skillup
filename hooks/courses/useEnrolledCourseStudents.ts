import { useEffect, useState } from 'react'
import type { IEnrollment } from '@/types/user'

/** Students enrolled in one of the signed-in instructor's courses. */
export function useEnrolledCourseStudents(courseId?: string | null) {
  const [students, setStudents] = useState<IEnrollment[]>([])
  const [loading, setLoading] = useState(Boolean(courseId))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // No course selected: nothing to load, and nothing stale to show
    if (!courseId) {
      setStudents([])
      setError(null)
      setLoading(false)
      return undefined
    }

    const controller = new AbortController()
    setStudents([]) // don't show the previous course's students while this one loads
    setLoading(true)
    setError(null)

    const load = async () => {
      try {
        // The server checks that the signed-in user is this course's instructor
        const res = await fetch(`/api/instructor/courses/${encodeURIComponent(courseId)}/students`, {
          cache: 'no-store',
          signal: controller.signal,
        })
        const data: { students?: IEnrollment[]; error?: string } = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || `Failed to fetch enrolled students (${res.status})`)
        setStudents(Array.isArray(data.students) ? data.students : [])
      } catch (err) {
        if (controller.signal.aborted) return
        console.error('Error fetching enrolled students:', err)
        setError(err instanceof Error ? err.message : 'Failed to fetch enrolled students')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [courseId])

  return { students, loading, error }
}

