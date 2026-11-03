'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Infinity as InfinityIcon,
  Play,
  RefreshCw,
  Smartphone,
  Star,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Skeleton } from '@/components/ui/skeleton'
import Curriculum from '@/components/course/Curriculum'
import { formatPrice } from '@/lib/utils'
import { formatDuration, getCourseStats, isUserEnrolled, plural } from '@/lib/courseStats'
import { ICourse } from '@/types/user'

/* -------------------------------------------------------------------------- */
/*  Styling tokens                                                            */
/* -------------------------------------------------------------------------- */

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1020]'

const primaryBtn = `inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6A47F5] px-6 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgba(106,71,245,0.7)] motion-safe:transition-colors hover:bg-[#5B38E6] active:bg-[#4F2FD0] disabled:opacity-60 ${focusRing}`

/* -------------------------------------------------------------------------- */
/*  Data loading (REST instead of server actions)                             */
/* -------------------------------------------------------------------------- */

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; course: ICourse }
  | { status: 'notfound' }
  | { status: 'error' }

function useCourse(id?: string) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    setState({ status: 'loading' })

    ;(async () => {
      try {
        const res = await fetch(`/api/courses/${id}`, { signal: controller.signal })
        if (res.status === 400 || res.status === 404) {
          setState({ status: 'notfound' })
          return
        }
        if (!res.ok) throw new Error(`Request failed with ${res.status}`)
        const data = await res.json()
        if (!data?.course) {
          setState({ status: 'notfound' })
          return
        }
        setState({ status: 'ready', course: data.course as ICourse })
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        console.error('Error fetching course:', err)
        setState({ status: 'error' })
      }
    })()

    return () => controller.abort()
  }, [id, attempt])

  return { state, retry: () => setAttempt((n) => n + 1) }
}

/* -------------------------------------------------------------------------- */
/*  Small building blocks                                                     */
/* -------------------------------------------------------------------------- */

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-[calc(100dvh-4rem)] bg-[#0B1020] text-[#E8ECFF]">{children}</div>
}

function PreviewSkeleton() {
  return (
    <Shell>
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading course"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <Skeleton className="h-4 w-40 bg-[#1A2347]" />
        <Skeleton className="mt-6 h-10 w-2/3 bg-[#1A2347]" />
        <Skeleton className="mt-4 h-4 w-1/2 bg-[#1A2347]" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-8">
            <Skeleton className="aspect-video w-full rounded-2xl bg-[#1A2347]" />
            <Skeleton className="h-32 w-full rounded-2xl bg-[#1A2347]" />
            <Skeleton className="h-64 w-full rounded-2xl bg-[#1A2347]" />
          </div>
          <Skeleton className="hidden h-96 w-full rounded-2xl bg-[#1A2347] lg:block" />
        </div>
      </div>
    </Shell>
  )
}

function StateMessage({
  title,
  body,
  onRetry,
}: {
  title: string
  body: string
  onRetry?: () => void
}) {
  return (
    <Shell>
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <h1 className="text-xl font-semibold text-[#F2F4FF]">{title}</h1>
        <p className="mt-2 text-sm text-[#8D98C4]">{body}</p>
        <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#6A47F5] px-6 text-sm font-semibold text-white hover:bg-[#5B38E6] ${focusRing}`}
            >
              <RefreshCw aria-hidden className="h-4 w-4" />
              Try again
            </button>
          )}
          <Link
            href="/search"
            className={`inline-flex h-11 items-center justify-center rounded-lg border border-[#2A3869] px-6 text-sm font-semibold text-[#D6DCFF] hover:bg-[#141C3D] ${focusRing}`}
          >
            Browse courses
          </Link>
        </div>
      </div>
    </Shell>
  )
}

type PreviewSource = { url: string; title?: string; duration?: number }

const VIDEO_EXT = /\.(mp4|webm|mov|m4v|m3u8)(\?|$)/i

/**
 * Finds the best preview video for a course:
 * 1. course.coursePreview (type is optional, a video file URL is enough)
 * 2. otherwise the first free/preview lesson that has a video
 */
function resolvePreview(course: ICourse): PreviewSource | null {
  const c = course as any
  const direct = c.coursePreview
  if (direct?.url && (!direct.type || direct.type === 'video' || VIDEO_EXT.test(direct.url))) {
    return { url: direct.url, title: direct.title, duration: direct.duration }
  }

  for (const chapter of c.chapters ?? []) {
    for (const lesson of chapter.sections ?? chapter.lessons ?? []) {
      const url = lesson.video ?? lesson.videoUrl ?? lesson.url
      if (url && (lesson.isPreview || lesson.isFree || lesson.preview)) {
        return { url, title: lesson.title, duration: lesson.duration }
      }
    }
  }
  return null
}

/** Poster first, video only loads once the learner asks for it. */
function PreviewPlayer({ course }: { course: ICourse }) {
  const preview = resolvePreview(course)
  const [playing, setPlaying] = useState(false)
  const poster = course.image || '/placeholder.png'
  const hasVideo = !!preview

  return (
    <div className="overflow-hidden rounded-2xl border border-[#243056] bg-black shadow-[0_30px_80px_-30px_rgba(106,71,245,0.45)]">
      <div className="relative aspect-video">
        {hasVideo && playing ? (
          <video
            src={preview?.url}
            poster={course.image}
            controls
            autoPlay
            playsInline
            className="absolute inset-0 h-full w-full bg-black"
          >
            Your browser does not support the video tag.
          </video>
        ) : (
          <>
            <Image
              src={poster}
              alt={`${course.title} course cover`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 66vw"
              className={hasVideo ? 'object-cover' : 'object-cover opacity-60'}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

            {hasVideo ? (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                aria-label={`Play preview${preview?.title ? `: ${preview.title}` : ''}`}
                className={`group absolute inset-0 grid place-items-center ${focusRing}`}
              >
                <span className="grid h-20 w-20 place-items-center rounded-full bg-white/95 text-[#6A47F5] shadow-2xl motion-safe:transition-transform motion-safe:group-hover:scale-105">
                  <Play aria-hidden className="ml-1 h-8 w-8 fill-current" />
                </span>
                <span className="absolute bottom-4 left-4 rounded-full bg-black/60 px-3 py-1.5 text-sm font-medium text-white backdrop-blur">
                  Preview this course
                  {!!preview?.duration && ` (${formatDuration(preview.duration)})`}
                </span>
              </button>
            ) : (
              <div className="absolute inset-0 grid place-items-center">
                <p className="rounded-full bg-[#0B1020]/80 px-4 py-2 text-sm text-[#B8C1E6] backdrop-blur">
                  No preview video yet
                </p>
              </div>
            )}
          </>
        )}
      </div>
      {hasVideo && preview?.title && (
        <div className="flex items-center gap-2 border-t border-[#1C2650] bg-[#10172F] px-4 py-3 text-sm">
          <Play aria-hidden className="h-4 w-4 text-[#8B6DFF]" />
          <span className="font-medium text-[#F2F4FF]">{preview.title}</span>
        </div>
      )}
    </div>
  )
}

function About({ text }: { text?: string }) {
  const [open, setOpen] = useState(false)
  if (!text) return null
  const long = text.length > 420

  return (
    <section aria-labelledby="about-heading">
      <h2 id="about-heading" className="text-xl font-semibold text-[#F2F4FF]">
        About this course
      </h2>
      <p
        className={`mt-3 max-w-3xl whitespace-pre-line text-[15px] leading-relaxed text-[#9AA6D6] ${
          long && !open ? 'line-clamp-6' : ''
        }`}
      >
        {text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={`mt-2 rounded text-sm font-medium text-[#9C86FF] hover:text-[#B8A8FF] ${focusRing}`}
        >
          {open ? 'Show less' : 'Show more'}
        </button>
      )}
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function CoursePreviews() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { user } = useAuth()
  const courseId = params?.id
  const { state, retry } = useCourse(courseId)
  const [navigating, setNavigating] = useState(false)

  if (state.status === 'loading') return <PreviewSkeleton />

  if (state.status === 'error') {
    return (
      <StateMessage
        title="We couldn't load this course"
        body="Check your connection and try again."
        onRetry={retry}
      />
    )
  }

  if (state.status === 'notfound') {
    return (
      <StateMessage
        title="Course not found"
        body="It may have been removed, or the link is incorrect."
      />
    )
  }

  const { course } = state
  const stats = getCourseStats(course)
  const enrolled = isUserEnrolled(course, user)
  const learners = course.enrollmentCount ?? course.enrolledStudents?.length ?? 0
  const isFree = !course.price

  const handleEnroll = () => {
    setNavigating(true)
    router.push(`/checkout?step=1&id=${course.id ?? courseId}&showSignUp=${user ? 'false' : 'true'}`, {
      scroll: false,
    })
  }

  const meta = [
    { icon: Users, text: `By ${course.instructorName}` },
    stats.seconds > 0 && { icon: Clock, text: formatDuration(stats.seconds) },
    course.level && { icon: BarChart3, text: String(course.level) },
    learners > 0 && { icon: BookOpen, text: `${plural(learners, 'learner')} enrolled` },
  ].filter(Boolean) as { icon: typeof Users; text: string }[]

  const cta = enrolled ? (
    <Link href="/student/courses" className={primaryBtn}>
      Go to my courses
    </Link>
  ) : (
    <button type="button" onClick={handleEnroll} disabled={navigating} className={primaryBtn}>
      {navigating ? 'Opening checkout...' : isFree ? 'Enroll for free' : 'Enroll now'}
    </button>
  )

  const includes = [
    { icon: BookOpen, text: `${plural(stats.chapters, 'chapter')}, ${plural(stats.sections, 'lesson')}` },
    stats.seconds > 0 && { icon: Clock, text: `${formatDuration(stats.seconds)} of video` },
    { icon: InfinityIcon, text: 'Full lifetime access' },
    { icon: Smartphone, text: 'Learn on any device' },
  ].filter(Boolean) as { icon: typeof Users; text: string }[]

  return (
    <Shell>
      <div className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6 lg:px-8 lg:pb-16">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#8D98C4]">
          <Link
            href="/search"
            scroll={false}
            className={`inline-flex items-center gap-1.5 rounded text-[#9C86FF] hover:text-[#B8A8FF] ${focusRing}`}
          >
            <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
            All courses
          </Link>
          {course.category && (
            <>
              <ChevronRight aria-hidden className="h-3.5 w-3.5 text-[#4B5688]" />
              <Link
                href={`/search?category=${encodeURIComponent(course.category)}`}
                className={`rounded hover:text-[#B8C1E6] ${focusRing}`}
              >
                {course.category}
              </Link>
            </>
          )}
        </nav>

        {/* Header */}
        <header className="mt-5">
          <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-3xl font-semibold leading-tight tracking-tight text-[#F2F4FF] sm:text-4xl lg:text-[2.75rem]">
            {course.title}
          </h1>

          <ul className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#9AA6D6]">
            {!!course.rating && (
              <li className="flex items-center gap-1.5 font-medium text-[#F2F4FF]">
                <Star aria-hidden className="h-4 w-4 fill-[#FFB020] text-[#FFB020]" />
                {Number(course.rating).toFixed(1)}
                <span className="sr-only"> out of 5</span>
              </li>
            )}
            {meta.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon aria-hidden className="h-4 w-4 text-[#7F8BB8]" />
                {text}
              </li>
            ))}
          </ul>
        </header>

        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Main column */}
          <div className="min-w-0 space-y-12">
            <section aria-label="Course preview">
              <PreviewPlayer course={course} />
            </section>

            <About text={course.description} />

            <section aria-labelledby="curriculum-heading">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="curriculum-heading" className="text-xl font-semibold text-[#F2F4FF]">
                  Curriculum
                </h2>
                <p className="text-sm text-[#8D98C4]">
                  {plural(stats.chapters, 'chapter')}, {plural(stats.sections, 'lesson')}
                  {stats.seconds > 0 && `, ${formatDuration(stats.seconds)}`}
                </p>
              </div>
              <Curriculum chapters={course.chapters} />
            </section>

            <section aria-labelledby="instructor-heading">
              <h2 id="instructor-heading" className="mb-4 text-xl font-semibold text-[#F2F4FF]">
                Your instructor
              </h2>
              <div className="flex items-center gap-4 rounded-2xl border border-[#1C2650] bg-[#10172F] p-5">
                {course.instructorAvatar ? (
                  <Image
                    src={course.instructorAvatar}
                    alt=""
                    width={56}
                    height={56}
                    className="h-14 w-14 rounded-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="grid h-14 w-14 place-items-center rounded-full bg-[#1A1F4A] text-xl font-semibold uppercase text-[#B8A8FF]"
                  >
                    {course.instructorName?.charAt(0)}
                  </span>
                )}
                <p className="text-base font-medium text-[#F2F4FF]">{course.instructorName}</p>
              </div>
            </section>
          </div>

          {/* Enroll card (desktop) */}
          <aside className="hidden lg:sticky lg:top-24 lg:block">
            <div className="rounded-2xl border border-[#243056] bg-[#10172F] p-6">
              <p className="text-3xl font-semibold text-[#F2F4FF]">
                {isFree ? 'Free' : formatPrice(course.price)}
              </p>

              {enrolled && (
                <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#10261E] px-3 py-1 text-sm font-medium text-[#9BE3BE]">
                  <Check aria-hidden className="h-4 w-4" />
                  You&apos;re enrolled
                </p>
              )}

              <div className="mt-4">{cta}</div>

              <h3 className="mt-6 border-t border-[#1C2650] pt-5 text-sm font-semibold text-[#F2F4FF]">
                This course includes
              </h3>
              <ul className="mt-3 space-y-3 text-sm text-[#B8C1E6]">
                {includes.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2.5">
                    <Icon aria-hidden className="h-4 w-4 text-[#7F8BB8]" />
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {/* Enroll bar (mobile / tablet) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#243056] bg-[#0B1020]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-4">
          <p className="text-xl font-semibold text-[#F2F4FF]">{isFree ? 'Free' : formatPrice(course.price)}</p>
          <div className="flex-1">{cta}</div>
        </div>
      </div>
    </Shell>
  )
}
