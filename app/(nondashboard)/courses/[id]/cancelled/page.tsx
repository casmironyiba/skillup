'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { getCourseById } from '@/lib/firebase-services/courses'
// import { ICourse } from '@/types/course'
import StatusCard, { actionPrimary, actionSecondary } from '@/components/checkout/StatusCard'
import { ICourse } from '@/types/user'

export default function CancelledPage() {
  const params = useParams()
  const courseId = params.id as string
  const [course, setCourse] = useState<ICourse | null>(null)

  useEffect(() => {
    if (!courseId) return
    let cancelled = false
    getCourseById(courseId)
      .then((data) => !cancelled && setCourse(data))
      .catch((err) => console.error('Error loading course:', err))
    return () => {
      cancelled = true
    }
  }, [courseId])

  return (
    <StatusCard
      tone="cancelled"
      title="Payment cancelled"
      actions={
        <>
          <Link href={`/courses/${courseId}`} className={actionPrimary}>
            Try again
          </Link>
          <Link href="/search" className={actionSecondary}>
            Browse courses
          </Link>
        </>
      }
    >
      No payment was taken for{' '}
      {course?.title ? <strong className="font-semibold text-[#E8ECFF]">{course.title}</strong> : 'this course'}. You can
      come back and enroll whenever you&apos;re ready.
    </StatusCard>
  )
}
