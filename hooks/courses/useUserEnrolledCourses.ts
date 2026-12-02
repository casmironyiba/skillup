import { ICourse } from "@/types/user"
import { useEffect, useState } from "react"

interface UseUserEnrolledCoursesReturn {
  data: ICourse[] | null
  isLoading: boolean
  isError: boolean
  error?: string
}

export default function useUserEnrolledCourses(userId?: string): UseUserEnrolledCoursesReturn {
  const [data, setData] = useState<ICourse[] | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(userId))
  const [isError, setIsError] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!userId) {
      setData(null)
      setIsLoading(false)
      setIsError(false)
      setError(undefined)
      return
    }

    const controller = new AbortController()

    const fetchCourses = async () => {
      setIsLoading(true)
      setIsError(false)
      setError(undefined)

      try {
        // The server identifies the student from the session cookie
        const res = await fetch('/api/student/enrolled-courses', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`Failed to fetch courses (${res.status})`)
        const { courses } = await res.json()
        setData(courses as ICourse[])
      } catch (err) {
        if (controller.signal.aborted) return
        setIsError(true)
        setError(err instanceof Error ? err.message : 'Failed to fetch courses')
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    fetchCourses()
    return () => controller.abort()
  }, [userId])

  return { data, isLoading, isError, error }
}
