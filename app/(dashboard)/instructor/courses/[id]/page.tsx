'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import EditCourse from '@/components/EditCourseForm'
import { ICourse } from '@/types/user'

const LoadingSpinner = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
      <div className="text-center">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin mx-auto"></div>
          <div
            className="absolute inset-0 w-16 h-16 border-4 border-transparent border-r-purple-500 rounded-full animate-spin mx-auto"
            style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}
          ></div>
        </div>
        <p className="text-slate-400 mt-4 font-medium">Loading course data...</p>
        <div className="flex justify-center mt-2">
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce delay-75"></div>
            <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce delay-150"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

const EditCoursePage = () => {
  const { user, loading: authLoading } = useAuth()
  // AuthProvider replaces `user` every poll, so depend on this stable boolean.
  // Otherwise the course would reload and wipe unsaved edits.
  const isSignedIn = Boolean(user)
  const router = useRouter()
  const params = useParams()
  const courseId = (params?.courseId as string) || (params?.id as string)

  const [course, setCourse] = useState<ICourse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

    console.log(user)
  console.log(course)

  useEffect(() => {
    if (authLoading || !isSignedIn) return // AuthProvider sends signed-out users to sign in

    if (!courseId || courseId === 'undefined') {
      setError('Invalid course ID. Please check the URL.')
      setLoading(false)
      return
    }

    const controller = new AbortController()

    const fetchCourse = async () => {
      try {
        setLoading(true)
        setError(null)
        const res = await fetch(`/api/instructor/courses/${courseId}`, {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (res.status === 404) {
          setError("Course not found, or you don't have access to edit it.")
          return
        }
        if (!res.ok) throw new Error(`Request failed (${res.status})`)
        const { course } = await res.json()
        setCourse(course as ICourse)
      } catch (err: any) {
        if (err.name === 'AbortError') return
        console.error('Error fetching course:', err)
        setError('Failed to load course data. Please try again.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    fetchCourse()
    return () => controller.abort()
  }, [courseId, isSignedIn, authLoading])

  const handleSave = (updatedCourse: ICourse) => {
    setCourse(updatedCourse)
    router.push('/instructor/courses')
  }

  const handleCancel = () => router.push('/instructor/courses')

  if (authLoading || loading) return <LoadingSpinner />

  if (error || !course) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-8 max-w-md mx-auto text-center">
          <h2 className="text-xl font-semibold text-red-300 mb-2">Error</h2>
          <p className="text-red-200 mb-4">{error || 'Course not found.'}</p>
          <div className="mt-4 space-x-2">
            <button
              onClick={() => router.push('/instructor/courses')}
              className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              Back to Courses
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-lg transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  return <EditCourse course={course} onSave={handleSave} onCancel={handleCancel} />
}

export default EditCoursePage

// ... keep your LoadingSpinner component here, unchanged ...
