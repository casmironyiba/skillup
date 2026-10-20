'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, BarChart3, BookOpen, Check, Clock, Play, Star, Users } from 'lucide-react'
import { getCourseByIdQuery } from '@/actions/courses/getCoursesQuery'
import { useAuth } from '@/context/AuthContext'
import { Skeleton } from '@/components/ui/skeleton'
import Curriculum from '@/components/course/Curriculum'
import { formatPrice } from '@/lib/utils'
import { formatDuration, getCourseStats, isUserEnrolled, plural } from '@/lib/courseStats'
import { ICourse } from '@/types/user'

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1020]'

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-[calc(100dvh-4rem)] bg-[#0B1020] text-[#E8ECFF]">{children}</div>
}

function PreviewSkeleton() {
  return (
    <Shell>
      <div aria-busy="true" aria-label="Loading course" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-4 w-32 bg-[#1A2347]" />
        <Skeleton className="mt-6 h-10 w-2/3 bg-[#1A2347]" />
        <Skeleton className="mt-4 h-4 w-1/2 bg-[#1A2347]" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="aspect-video w-full rounded-2xl bg-[#1A2347]" />
          <Skeleton className="h-72 w-full rounded-2xl bg-[#1A2347]" />
        </div>
      </div>
    </Shell>
  )
}

export default function CoursePreviews() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const courseId = params?.id as string

  const [course, setCourse] = useState<ICourse | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!courseId) return
    let cancelled = false
    setLoading(true)
    setFailed(false)
    getCourseByIdQuery(courseId)
      .then((data) => !cancelled && setCourse(data))
      .catch((err) => {
        console.error('Error fetching course:', err)
        if (!cancelled) setFailed(true)
      })
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [courseId])

  if (loading) return <PreviewSkeleton />

  if (failed || !course) {
    return (
      <Shell>
        <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
          <h1 className="text-xl font-semibold text-[#F2F4FF]">
            {failed ? "We couldn't load this course" : 'Course not found'}
          </h1>
          <p className="mt-2 text-sm text-[#8D98C4]">
            {failed ? 'Check your connection and try again.' : 'It may have been removed or the link is incorrect.'}
          </p>
          <Link
            href="/search"
            className={`mt-6 inline-flex h-11 items-center rounded-lg bg-[#6A47F5] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] ${focusRing}`}
          >
            Browse courses
          </Link>
        </div>
      </Shell>
    )
  }

  const stats = getCourseStats(course)
  const enrolled = isUserEnrolled(course, user)
  const learners = course.enrollmentCount ?? course.enrolledStudents?.length ?? 0
  const preview = course.coursePreview

  const handleEnroll = () =>
    router.push(`/checkout?step=1&id=${course.id ?? courseId}&showSignUp=false`, { scroll: false })

  const meta = [
    { icon: Users, text: `By ${course.instructorName}` },
    stats.seconds > 0 && { icon: Clock, text: formatDuration(stats.seconds) },
    course.level && { icon: BarChart3, text: String(course.level) },
    learners > 0 && { icon: BookOpen, text: `${plural(learners, 'learner')} enrolled` },
  ].filter(Boolean) as { icon: typeof Users; text: string }[]

  return (
    <Shell>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/search"
          scroll={false}
          className={`inline-flex items-center gap-1.5 rounded text-[13px] text-[#9C86FF] transition-colors hover:text-[#B8A8FF] ${focusRing}`}
        >
          <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
          All courses
        </Link>

        <h1 className="mt-5 max-w-3xl font-[family-name:var(--font-display)] text-3xl font-semibold leading-tight tracking-tight text-[#F2F4FF] sm:text-4xl">
          {course.title}
        </h1>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#9AA6D6]">
          {meta.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2">
              <Icon aria-hidden className="h-4 w-4 text-[#7F8BB8]" />
              {text}
            </li>
          ))}
        </ul>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Main column */}
          <div className="min-w-0 space-y-12">
            <section aria-label="Course preview">
              <div className="overflow-hidden rounded-2xl border border-[#243056] bg-black shadow-[0_30px_80px_-30px_rgba(106,71,245,0.45)]">
                {preview?.type === 'video' ? (
                  <>
                    <video
                      src={preview.url}
                      controls
                      playsInline
                      preload="metadata"
                      poster={course.image}
                      className="aspect-video w-full"
                    >
                      Your browser does not support the video tag.
                    </video>
                    {preview.title && (
                      <div className="flex items-center gap-2 border-t border-[#1C2650] bg-[#10172F] px-4 py-3 text-sm">
                        <Play aria-hidden className="h-4 w-4 text-[#8B6DFF]" />
                        <span className="font-medium text-[#F2F4FF]">{preview.title}</span>
                        {!!preview.duration && (
                          <span className="ml-auto text-xs text-[#8D98C4]">{formatDuration(preview.duration)}</span>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="relative aspect-video">
                    <Image
                      src={course.image || '/placeholder.png'}
                      alt=""
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 66vw"
                      className="object-cover opacity-60"
                    />
                    <div className="absolute inset-0 grid place-items-center">
                      <p className="rounded-full bg-[#0B1020]/80 px-4 py-2 text-sm text-[#B8C1E6] backdrop-blur">
                        No preview video yet
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section aria-labelledby="about-heading">
              <h2 id="about-heading" className="text-xl font-semibold text-[#F2F4FF]">
                About this course
              </h2>
              <p className="mt-3 max-w-3xl whitespace-pre-line text-[15px] leading-relaxed text-[#9AA6D6]">
                {course.description}
              </p>
            </section>

            <section aria-labelledby="curriculum-heading">
              <h2 id="curriculum-heading" className="mb-4 text-xl font-semibold text-[#F2F4FF]">
                Curriculum
              </h2>
              <Curriculum chapters={course.chapters} />
            </section>

            <section aria-labelledby="instructor-heading">
              <h2 id="instructor-heading" className="mb-4 text-xl font-semibold text-[#F2F4FF]">
                Your instructor
              </h2>
              <div className="flex items-center gap-4">
                <span
                  aria-hidden
                  className="grid h-14 w-14 place-items-center rounded-full bg-[#1A1F4A] text-xl font-semibold uppercase text-[#B8A8FF]"
                >
                  {course.instructorName?.charAt(0)}
                </span>
                <p className="text-base font-medium text-[#F2F4FF]">{course.instructorName}</p>
              </div>
            </section>
          </div>

          {/* Enroll card */}
          <aside className="lg:sticky lg:top-24">
            <div className="rounded-2xl border border-[#243056] bg-[#10172F] p-6">
              <p className="text-3xl font-semibold text-[#F2F4FF]">
                {course.price ? formatPrice(course.price) : 'Free'}
              </p>

              {enrolled ? (
                <>
                  <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#10261E] px-3 py-1 text-sm font-medium text-[#9BE3BE]">
                    <Check aria-hidden className="h-4 w-4" />
                    You&apos;re enrolled
                  </p>
                  <Link
                    href="/student/courses"
                    className={`mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-[#6A47F5] text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] ${focusRing}`}
                  >
                    Go to my courses
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleEnroll}
                  className={`mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-[#6A47F5] text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] ${focusRing}`}
                >
                  Enroll now
                </button>
              )}

              <ul className="mt-6 space-y-3 border-t border-[#1C2650] pt-5 text-sm text-[#B8C1E6]">
                <li className="flex items-center gap-2.5">
                  <BookOpen aria-hidden className="h-4 w-4 text-[#7F8BB8]" />
                  {plural(stats.chapters, 'chapter')}, {plural(stats.sections, 'section')}
                </li>
                {stats.seconds > 0 && (
                  <li className="flex items-center gap-2.5">
                    <Clock aria-hidden className="h-4 w-4 text-[#7F8BB8]" />
                    {formatDuration(stats.seconds)} of content
                  </li>
                )}
                {course.category && (
                  <li className="flex items-center gap-2.5">
                    <BarChart3 aria-hidden className="h-4 w-4 text-[#7F8BB8]" />
                    {course.category}
                  </li>
                )}
                {!!course.rating && (
                  <li className="flex items-center gap-2.5">
                    <Star aria-hidden className="h-4 w-4 text-[#FFB020]" />
                    {course.rating} rating
                  </li>
                )}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </Shell>
  )
}
