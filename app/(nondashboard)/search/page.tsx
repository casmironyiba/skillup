'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { MotionConfig, motion } from 'framer-motion'
import { AlertCircle, Search as SearchIcon, X } from 'lucide-react'
import { useGetCoursesQuery } from '@/hooks/courses/useGetCourseQuery'
import { Skeleton } from '@/components/ui/skeleton'
import CourseCardSearch from '@/components/CourseCardSearch'
import SelectedCourse from './SelectedCourse'
import { plural } from '@/lib/courseStats'
import { ICourse } from '@/types/user'

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1020]'

function GridSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2" aria-busy="true" aria-label="Loading courses">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-[#243056] bg-[#10172F]">
          <Skeleton className="aspect-[16/10] w-full rounded-none bg-[#1A2347]" />
          <div className="space-y-3 p-4">
            <Skeleton className="h-4 w-4/5 bg-[#1A2347]" />
            <Skeleton className="h-3 w-full bg-[#1A2347]" />
            <Skeleton className="h-8 w-full bg-[#1A2347]" />
          </div>
        </div>
      ))}
    </div>
  )
}

const Search = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const id = searchParams.get('id')
  const { courses, isLoading, error, refetch } = useGetCoursesQuery()
  console.log(courses.map((c) =>c))

  const [query, setQuery] = useState(searchParams.get('q') ?? '')

  // Keep ?q= in the URL (debounced) so searches can be shared and survive a refresh.
  useEffect(() => {
    const t = setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString())
      if (query.trim()) next.set('q', query.trim())
      else next.delete('q')
      if (next.toString() !== searchParams.toString()) {
        router.replace(next.toString() ? `/search?${next}` : '/search', { scroll: false })
      }
    }, 300)
    return () => clearTimeout(t)
  }, [query, searchParams, router])

  const approved = useMemo(() => (courses ?? []).filter((c) => c.status === 'Published'), [courses])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return approved
    return approved.filter((c) =>
      `${c.title ?? ''} ${c.description ?? ''} ${c.instructorName ?? ''}`.toLowerCase().includes(q)
    )
  }, [approved, query])

  // Derived, not stored: the selection is whatever ?id= points at, else the first result.
  const selected = results.find((c) => c.id === id) ?? results[0] ?? null

  const handleCourseSelect = (course: ICourse) => {
    // The side panel only exists on large screens; elsewhere open the full preview page.
    if (!window.matchMedia('(min-width: 1024px)').matches) {
      router.push(`/coursepreviews/${course.id}`)
      return
    }
    const next = new URLSearchParams(searchParams.toString())
    next.set('id', String(course.id))
    router.push(`/search?${next}`, { scroll: false })
  }

  const handleEnrollNow = (courseId: string) =>
    router.push(`/checkout?step=1&id=${courseId}&showSignUp=false`, { scroll: false })

  return (
    <MotionConfig reducedMotion="user">
  <div className="min-h-screen bg-[#0B1020]">
    <div className="mx-auto max-w-7xl px-4 py-10 text-[#E8ECFF] sm:px-6 lg:px-8">
             <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#F2F4FF]">
              Find your next course
            </h1>
            <p className="mt-2 text-sm text-[#8D98C4]" aria-live="polite">
              {isLoading
                ? 'Loading courses…'
                : query.trim()
                ? `${plural(results.length, 'course')} match “${query.trim()}”`
                : `${plural(approved.length, 'course')} available`}
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <SearchIcon aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F8BB8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, topic or instructor"
              aria-label="Search courses"
              className="h-11 w-full rounded-lg border border-[#243056] bg-[#10172F] pl-10 pr-10 text-sm text-[#E8ECFF] outline-none transition-colors placeholder:text-[#5F6B99] focus:border-[#8B6DFF] focus:ring-2 focus:ring-[#8B6DFF]/30 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className={`absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#7F8BB8] transition-colors hover:text-white ${focusRing}`}
              >
                <X aria-hidden className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
              <GridSkeleton />
              <Skeleton className="hidden h-[480px] rounded-2xl bg-[#1A2347] lg:block" />
            </div>
          ) : error || !courses ? (
            <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-[#5A2A3A] bg-[#2A1420] px-6 py-14 text-center">
              <AlertCircle aria-hidden className="h-6 w-6 text-[#FFB4C2]" />
              <p className="text-sm text-[#FFB4C2]">We couldn&apos;t load the courses. Check your connection and try again.</p>
              <button
                type="button"
                onClick={() => refetch()}
                className={`h-10 rounded-lg bg-[#6A47F5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] ${focusRing}`}
              >
                Try again
              </button>
            </div>
          ) : approved.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#243056] px-6 py-16 text-center">
              <h2 className="text-[15px] font-medium text-[#E8ECFF]">No courses available</h2>
              <p className="mt-1.5 text-sm text-[#8D98C4]">New courses are on the way. Check back soon.</p>
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#243056] px-6 py-16 text-center">
              <h2 className="text-[15px] font-medium text-[#E8ECFF]">No courses match your search</h2>
              <p className="mt-1.5 text-sm text-[#8D98C4]">Try different keywords, or clear the search to see everything.</p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className={`mt-5 h-10 rounded-lg border border-[#243056] px-5 text-sm font-medium text-[#E8ECFF] transition-colors hover:border-[#3A4780] ${focusRing}`}
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
              <ul className="grid gap-5 sm:grid-cols-2">
                {results.map((course) => (
                  <li key={course.id}>
                    <CourseCardSearch
                      course={course}
                      isSelected={selected?.id === course.id}
                      onClick={() => handleCourseSelect(course)}
                    />
                  </li>
                ))}
              </ul>

              {selected && (
                <motion.aside
                  key={selected.id}
                  aria-label="Selected course"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-2xl border border-[#243056] bg-[#10172F] lg:block"
                >
                  <SelectedCourse course={selected} handleEnrollNow={handleEnrollNow} />
                </motion.aside>
              )}
            </div>
          )}
        </div>
      </div>
    </MotionConfig>
  )
}

export default Search
