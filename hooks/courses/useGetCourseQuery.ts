// hooks/courses/useGetCourseQuery.ts
'use client'

import { useQuery } from '@tanstack/react-query'
import type { ICourse } from '@/types/user'
import { getCourseById, getCourses } from '@/lib/api/courses'
import { useAuth } from '@/context/AuthContext'

type ListOpts = { category?: string; instructorId?: string; status?: string[] }

const EMPTY: ICourse[] = []
const errorMessage = (e: unknown) => (e ? (e as Error).message ?? 'Failed to fetch courses' : null)

// Single course
function useGetCourseQuery(courseId: string) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['course', courseId],
    queryFn: ({ signal }) => getCourseById(courseId, signal),
    enabled: !!courseId,
    staleTime: 60_000,
  })

  return { data: data ?? null, isLoading, error: error as Error | null, refetch }
}

// All courses. Accepts the old `category` string or an options object.
function useGetCoursesQuery(input?: string | ListOpts) {
  const opts: ListOpts = typeof input === 'string' ? { category: input } : input ?? {}

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['courses', opts.category ?? 'all', opts.instructorId ?? 'any', opts.status?.join(',') ?? 'any'],
    queryFn: () => getCourses(opts),
    staleTime: 60_000,
  })

  return { courses: data ?? EMPTY, isLoading, error: errorMessage(error), refetch }
}

// Current instructor's courses (all statuses, so drafts show up)
function useGetInstructorCoursesQuery(category?: string) {
  const { user } = useAuth()
  const instructorId = user?.uid as string | undefined // adjust to your user shape

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['courses', category ?? 'all', instructorId ?? 'none', 'any'],
    queryFn: () => getCourses({ category, instructorId }),
    enabled: !!instructorId,
    staleTime: 30_000,
  })

  return { courses: data ?? EMPTY, isLoading: !!instructorId && isLoading, error: errorMessage(error), refetch }
}

// Firestore's onSnapshot has no direct MongoDB equivalent, so this polls instead.
function useGetInstructorCoursesQueryRealtime(category?: string, intervalMs = 15_000) {
  const { user } = useAuth()
  const instructorId = user?.uid as string | undefined

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['courses', category ?? 'all', instructorId ?? 'none', 'any'],
    queryFn: () => getCourses({ category, instructorId }),
    enabled: !!instructorId,
    refetchInterval: intervalMs,
    refetchOnWindowFocus: true,
  })

  return { courses: data ?? EMPTY, isLoading: !!instructorId && isLoading, error: errorMessage(error), refetch }
}

export {
  useGetCourseQuery,
  useGetCoursesQuery,
  useGetInstructorCoursesQuery,
  useGetInstructorCoursesQueryRealtime,
}
