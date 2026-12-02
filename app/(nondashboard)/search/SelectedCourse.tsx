'use client'

import React from 'react'
import Link from 'next/link'
import { Check, Users } from 'lucide-react'
import Curriculum from '@/components/course/Curriculum'
import { useAuth } from '@/context/AuthContext'
import { formatPrice } from '@/lib/utils'
import { isUserEnrolled, plural } from '@/lib/courseStats'
import { ISelectedCourseProps } from '@/types/user'

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]'

const SelectedCourse = ({ course, handleEnrollNow }: ISelectedCourseProps) => {
  const { user } = useAuth()
  const enrolled = isUserEnrolled(course, user)
  const learners = course.enrolledStudents?.length ?? 0

  return (
    <div className="flex flex-col">
      <div className="p-6 pb-4">
        <h2 className="text-xl font-semibold leading-snug text-[#F2F4FF]">{course.title}</h2>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#9AA6D6]">
          <span>By {course.instructorName}</span>
          {learners > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Users aria-hidden className="h-4 w-4 text-[#7F8BB8]" />
              {plural(learners, 'learner')}
            </span>
          )}
        </p>
        <p className="mt-4 text-sm leading-relaxed text-[#8D98C4]">{course.description}</p>
      </div>

      <div className="px-6 pb-6">
        <h3 className="mb-3 text-sm font-semibold text-[#F2F4FF]">Course content</h3>
        <Curriculum chapters={course.chapters} compact />
      </div>

      <div className="sticky bottom-0 flex items-center gap-3 border-t border-[#1C2650] bg-[#10172F] px-6 py-4">
        <span className="mr-auto text-lg font-semibold text-[#F2F4FF]">
          {course.price ? formatPrice(course.price) : 'Free'}
        </span>

        <Link
          href={`/coursepreviews/${course.id}`}
          className={`inline-flex h-10 items-center rounded-lg border border-[#243056] px-4 text-sm font-medium text-[#E8ECFF] transition-colors hover:border-[#3A4780] ${focusRing}`}
        >
          Preview
        </Link>

        {enrolled ? (
          <span className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#10261E] px-4 text-sm font-medium text-[#9BE3BE]">
            <Check aria-hidden className="h-4 w-4" />
            Enrolled
          </span>
        ) : (
          <button
            type="button"
            onClick={() => handleEnrollNow(course.id as string)}
            className={`inline-flex h-10 items-center rounded-lg bg-[#6A47F5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] ${focusRing}`}
          >
            Enroll now
          </button>
        )}
      </div>
    </div>
  )
}

export default SelectedCourse
