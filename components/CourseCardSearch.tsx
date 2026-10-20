'use client'

import Image from 'next/image'
import { ArrowRight, Check, Users } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { formatPrice } from '@/lib/utils'
import { ISearchCourseCardProps } from '@/types/user'

const CourseCardSearch = ({ course, isSelected, onClick }: ISearchCourseCardProps) => {
  const { user } = useAuth()

  const learners = course.enrolledStudents?.length ?? 0
  const isEnrolled =
    !!user && !!course.enrolledStudents?.some((student: any) => student.userId === user.uid)

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-[#10172F] transition-[border-color,box-shadow,transform] duration-300 focus-within:ring-2 focus-within:ring-[#8B6DFF] hover:border-[#3A4780] motion-safe:hover:-translate-y-1 ${
        isSelected ? 'border-[#8B6DFF] shadow-[0_0_0_1px_#8B6DFF]' : 'border-[#243056]'
      }`}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#0B1020]">
        <Image
          src={course.image || '/placeholder.png'}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
        />
        {isEnrolled && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#10261E]/90 px-2.5 py-1 text-xs font-medium text-[#9BE3BE] backdrop-blur">
            <Check aria-hidden className="h-3 w-3" />
            Enrolled
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#F2F4FF]">
          {/* The button stretches over the whole card, so the card is keyboard and screen-reader friendly. */}
          <button
            type="button"
            onClick={onClick}
            aria-current={isSelected ? 'true' : undefined}
            className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {course.title}
          </button>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#8D98C4]">{course.description}</p>

        <div className="mt-auto pt-4">
          <div className="flex items-center gap-2 text-[13px] text-[#B8C1E6]">
            <span
              aria-hidden
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#1A1F4A] text-[11px] font-semibold uppercase text-[#B8A8FF]"
            >
              {course.instructorName?.[0] ?? '?'}
            </span>
            <span className="truncate">{course.instructorName}</span>
            {learners > 0 && (
              <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs text-[#7F8BB8]">
                <Users aria-hidden className="h-3.5 w-3.5" />
                {learners}
              </span>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#1C2650] pt-3">
            <span className="text-base font-semibold text-[#F2F4FF]">
              {course.price ? formatPrice(course.price) : 'Free'}
            </span>
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#9C86FF] transition-colors group-hover:text-[#B8A8FF]">
              {isEnrolled ? 'Continue' : 'Enroll now'}
              <ArrowRight
                aria-hidden
                className="h-3.5 w-3.5 transition-transform motion-safe:group-hover:translate-x-0.5"
              />
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}

export default CourseCardSearch
