import { getUserEnrolledCoursesServer } from "@/actions/courses/getCoursesQuery"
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
  const [isLoading, setIsLoading] = useState(false)
  const [isError, setIsError] = useState(false)
  const [error, setError] = useState<string>()
  console.log(data)

  console.log('Hook called with userId:', userId)

  useEffect(() => {
    if (!userId) {
      setData(null)
      setIsLoading(false)
      setIsError(false)
      setError(undefined)
      return
    }

    let isCancelled = false

    const fetchCourses = async () => {
      setIsLoading(true)
      setIsError(false)
      setError(undefined)

      try {
        const courses = await getUserEnrolledCoursesServer(userId)
        console.log(courses)
        if (!isCancelled) {
          setData(courses)
        }
      } catch (err) {
        if (!isCancelled) {
          setIsError(true)
          setError(err instanceof Error ? err.message : 'Failed to fetch courses')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    fetchCourses()

    // Cleanup function to prevent state updates on unmounted component
    return () => {
      isCancelled = true
    }
  }, [userId])

  return { data, isLoading, isError, error }
}
