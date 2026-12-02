'use client'

import React, { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MotionConfig, motion } from 'framer-motion'
import { AlertCircle, ArrowRight, Code2, MonitorSmartphone, Pause, Play, Users } from 'lucide-react'
import { useCarouselControls } from '@/hooks/useCarousel'
import { useGetCoursesQuery } from '@/hooks/courses/useGetCourseQuery'
import { useAuth } from '@/context/AuthContext'
import { Skeleton } from '@/components/ui/skeleton'
import CourseCardSearch from '@/components/CourseCardSearch'

const HERO_IMAGES = ['/hero1.jpg', '/hero2.jpg', '/hero3.jpg']

// Defined outside the component so the array reference is stable across renders
const PUBLIC_STATUSES = ['Approved', 'Published']

const TOPICS = [
  { id: 'all', label: 'All topics', keywords: [] as string[] },
  { id: 'web', label: 'Web development', keywords: ['web', 'html', 'css'] },
  { id: 'js', label: 'JavaScript', keywords: ['javascript', 'typescript'] },
  { id: 'react', label: 'React and Next.js', keywords: ['react', 'next.js', 'nextjs'] },
  { id: 'backend', label: 'Backend', keywords: ['backend', 'node', 'database'] },
  { id: 'it', label: 'Enterprise IT', keywords: ['enterprise', 'cloud', 'devops', 'security', 'network'] },
]

const HIGHLIGHTS = [
  { icon: Code2, title: 'Projects in every course', body: 'Apply each concept right away by building something you can show.' },
  { icon: Users, title: 'Taught by practising instructors', body: 'Learn the way the work is actually done, not just the theory.' },
  { icon: MonitorSmartphone, title: 'Learn on any device', body: 'Pick up where you left off on your laptop, tablet or phone.' },
]

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1020]'

function CourseGridSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="Loading courses">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-[#243056] bg-[#10172F]">
          <Skeleton className="aspect-[16/10] w-full rounded-none bg-[#1A2347]" />
          <div className="space-y-3 p-4">
            <Skeleton className="h-4 w-4/5 bg-[#1A2347]" />
            <Skeleton className="h-3 w-full bg-[#1A2347]" />
            <Skeleton className="h-3 w-2/3 bg-[#1A2347]" />
            <Skeleton className="mt-4 h-8 w-full bg-[#1A2347]" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Landing() {
  const router = useRouter()
  const { user } = useAuth()
  // The API now filters by status, so drafts and rejected courses never reach the client
  const { courses, isLoading, error, refetch } = useGetCoursesQuery({ status: PUBLIC_STATUSES })

  const [topic, setTopic] = useState('all')
  const [hovering, setHovering] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const { index, goTo, reducedMotion } = useCarouselControls({
    totalImages: HERO_IMAGES.length,
    paused: hovering || userPaused,
  })

  const available = useMemo(() => courses ?? [], [courses])

  const visible = useMemo(() => {
    const keywords = TOPICS.find((t) => t.id === topic)?.keywords ?? []
    const matches = keywords.length
      ? available.filter((c) => {
          const text = `${c.title ?? ''} ${c.description ?? ''}`.toLowerCase()
          return keywords.some((k) => text.includes(k))
        })
      : available
    return matches.slice(0, 8)
  }, [available, topic])

  const handleCourseClick = (courseId: string) => router.push(`/search?id=${courseId}`, { scroll: false })

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full text-[#E8ECFF]">
        {/* Hero */}
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.05] tracking-tight text-[#F2F4FF] sm:text-5xl lg:text-[3.5rem]">
              Learn to build software that ships.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#9AA6D6] sm:text-lg">
              Hands-on courses in web development, backend and enterprise IT. Pick a course, build as you go, and
              learn at your own pace.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/search"
                scroll={false}
                className={`inline-flex h-12 items-center gap-2 rounded-lg bg-[#6A47F5] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] ${focusRing}`}
              >
                Browse courses
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  href="/signup"
                  className={`inline-flex h-12 items-center rounded-lg border border-[#243056] px-6 text-sm font-medium text-[#E8ECFF] transition-colors hover:border-[#3A4780] hover:bg-[#10172F] ${focusRing}`}
                >
                  Create an account
                </Link>
              )}
            </div>
          </motion.div>

          {/* Image stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
            onFocus={() => setHovering(true)}
            onBlur={() => setHovering(false)}
            className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-[#243056] bg-[#10172F] shadow-[0_30px_80px_-30px_rgba(106,71,245,0.5)]"
          >
            {HERO_IMAGES.map((src, i) => (
              <Image
                key={src}
                src={src}
                alt={i === index ? `Learners on codewithcasmir, image ${i + 1} of ${HERO_IMAGES.length}` : ''}
                aria-hidden={i !== index}
                fill
                priority={i === 0}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className={`object-cover transition-opacity duration-700 motion-reduce:transition-none ${
                  i === index ? 'opacity-100' : 'opacity-0'
                }`}
              />
            ))}
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0B1020]/85 to-transparent" />

            {!isLoading && available.length > 0 && (
              <div className="absolute bottom-4 left-4 rounded-full border border-white/10 bg-[#0B1020]/70 px-3.5 py-1.5 text-xs font-medium text-[#E8ECFF] backdrop-blur">
                {available.length} {available.length === 1 ? 'course' : 'courses'} ready to start
              </div>
            )}

            <div className="absolute bottom-4 right-4 flex items-center gap-2">
              {!reducedMotion && (
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}
                  className={`grid h-7 w-7 place-items-center rounded-full bg-[#0B1020]/70 text-[#E8ECFF] backdrop-blur transition-colors hover:bg-[#0B1020] ${focusRing}`}
                >
                  {userPaused ? <Play aria-hidden className="h-3 w-3" /> : <Pause aria-hidden className="h-3 w-3" />}
                </button>
              )}
              <div className="flex gap-1.5">
                {HERO_IMAGES.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`Show image ${i + 1}`}
                    aria-current={i === index ? 'true' : undefined}
                    className={`h-1.5 rounded-full transition-all ${focusRing} ${
                      i === index ? 'w-7 bg-white' : 'w-3 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </section>

        {/* Highlights */}
        <section aria-label="Why learn here" className="border-y border-[#1C2650] bg-[#0E1433]">
          <ul className="mx-auto grid max-w-7xl divide-y divide-[#1C2650] px-5 sm:px-8 md:grid-cols-3 md:divide-x md:divide-y-0">
            {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4 py-7 md:px-8 md:first:pl-0 md:last:pr-0">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#1A1F4A] text-[#8B6DFF]">
                  <Icon aria-hidden className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-[15px] font-semibold text-[#F2F4FF]">{title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#8D98C4]">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Featured courses */}
        <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#F2F4FF]">
                Featured courses
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#9AA6D6]">
                From first steps to advanced topics, choose a course that fits where you are and where you want to go.
              </p>
            </div>
            <Link
              href="/search"
              scroll={false}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded text-sm font-medium text-[#9C86FF] transition-colors hover:text-[#B8A8FF] ${focusRing}`}
            >
              View all courses
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>

          <div role="group" aria-label="Filter by topic" className="mt-8 flex flex-wrap gap-2">
            {TOPICS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTopic(t.id)}
                aria-pressed={topic === t.id}
                className={`h-9 rounded-full border px-4 text-[13px] font-medium transition-colors ${focusRing} ${
                  topic === t.id
                    ? 'border-[#6A47F5] bg-[#6A47F5] text-white'
                    : 'border-[#243056] text-[#B8C1E6] hover:border-[#3A4780] hover:text-[#E8ECFF]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-8" aria-live="polite">
            {isLoading ? (
              <CourseGridSkeleton />
            ) : error ? (
              <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-[#5A2A3A] bg-[#2A1420] px-6 py-12 text-center">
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
            ) : visible.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#243056] px-6 py-14 text-center">
                <p className="text-[15px] font-medium text-[#E8ECFF]">
                  {topic === 'all' ? 'No courses are published yet.' : 'No courses match this topic yet.'}
                </p>
                <p className="mt-1.5 text-sm text-[#8D98C4]">
                  {topic === 'all' ? 'New courses are on the way. Check back soon.' : 'Try another topic or browse everything.'}
                </p>
                {topic !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setTopic('all')}
                    className={`mt-5 h-10 rounded-lg border border-[#243056] px-5 text-sm font-medium text-[#E8ECFF] transition-colors hover:border-[#3A4780] ${focusRing}`}
                  >
                    Show all topics
                  </button>
                )}
              </div>
            ) : (
              <motion.ul
                key={topic}
                initial="hidden"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.06 } } }}
                className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
              >
                {visible.map((course) => (
                  <motion.li
                    key={course.id}
                    variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <CourseCardSearch course={course} onClick={() => handleCourseClick(course.id as string)} />
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </div>
        </section>

        {/* Closing call to action */}
        <section className="border-t border-[#1C2650] bg-[#0E1433]">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-14 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#F2F4FF]">
                {user ? 'Find your next course.' : 'Start your first course today.'}
              </h2>
              <p className="mt-2 text-[15px] text-[#9AA6D6]">
                {user
                  ? 'Browse the full catalog and keep building your skills.'
                  : 'Create an account to enroll, track your progress and pick up where you left off.'}
              </p>
            </div>
            <Link
              href={user ? '/search' : '/signup'}
              className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#6A47F5] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] ${focusRing}`}
            >
              {user ? 'Browse courses' : 'Create an account'}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </MotionConfig>
  )
}

