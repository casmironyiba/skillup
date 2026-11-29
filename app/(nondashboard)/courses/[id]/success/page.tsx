// app/courses/[id]/page.tsx
import { cache } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { CoursePurchase } from '@/components/CoursePurchase'
import { getCourseById, userHasCourseAccess } from '@/lib/courses'
import { getSessionUserId } from '@/lib/auth/session'

// One fetch shared by generateMetadata and the page.
const getCourse = cache(getCourseById)

// In Next 15, params is a Promise.
type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const course = await getCourse(id)
  if (!course) return { title: 'Course not found | codewithcasmir' }
  return {
    title: `${course.title} | codewithcasmir`,
    description: course.description?.slice(0, 160),
  }
}

export default async function CoursePage({ params }: Props) {
  const { id } = await params
  const course = await getCourse(id)

  if (!course) notFound()

  // Decide on the server whether to show "Buy" or "Start learning"
  const userId = await getSessionUserId().catch(() => null)
  const owned = userId ? await userHasCourseAccess(String(userId), course) : false

  const details = [
    { label: 'Instructor', value: course.instructorName },
    course.duration && { label: 'Duration', value: course.duration },
    course.level && { label: 'Level', value: course.level },
  ].filter(Boolean) as { label: string; value: string }[]

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-[#0B1020] text-[#E8ECFF]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/search"
          className="inline-flex items-center gap-1.5 rounded text-[13px] text-[#9C86FF] transition-colors hover:text-[#B8A8FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]"
        >
          <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
          All courses
        </Link>

        <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0">
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold leading-tight tracking-tight text-[#F2F4FF] sm:text-4xl">
              {course.title}
            </h1>

            {course.image && (
              <div className="relative mt-6 aspect-video overflow-hidden rounded-2xl border border-[#243056] bg-[#10172F]">
                {/* Needs res.cloudinary.com in images.remotePatterns in next.config */}
                <Image src={course.image} alt="" fill priority sizes="(max-width: 1024px) 100vw, 65vw" className="object-cover" />
              </div>
            )}

            <section aria-labelledby="about-heading" className="mt-8">
              <h2 id="about-heading" className="text-xl font-semibold text-[#F2F4FF]">
                About this course
              </h2>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[#9AA6D6]">{course.description}</p>
              <Link
                href={`/coursepreviews/${id}`}
                className="mt-4 inline-block rounded text-sm font-medium text-[#9C86FF] transition-colors hover:text-[#B8A8FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]"
              >
                See the full curriculum
              </Link>
            </section>

            <dl className="mt-8 grid gap-x-8 gap-y-4 border-t border-[#1C2650] pt-6 sm:grid-cols-3">
              {details.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-[13px] text-[#8D98C4]">{label}</dt>
                  <dd className="mt-1 text-sm font-medium text-[#F2F4FF]">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-2xl border border-[#243056] bg-[#10172F] p-6">
              <CoursePurchase course={{ id: course.id, title: course.title, price: course.price, currency: course.currency }} owned={owned} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}


