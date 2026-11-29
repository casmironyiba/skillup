// app/courses/[id]/cancelled/page.tsx
// A server component: it reads the course title directly, so no extra request or loading flicker.
import Link from 'next/link'
import StatusCard, { actionPrimary, actionSecondary } from '@/components/checkout/StatusCard'
import { getCourseById } from '@/lib/courses'

type Props = { params: Promise<{ id: string }> }

export default async function CancelledPage({ params }: Props) {
  const { id } = await params
  const course = await getCourseById(id).catch(() => null)

  return (
    <StatusCard
      tone="cancelled"
      title="Payment cancelled"
      actions={
        <>
          <Link href={`/courses/${id}`} className={actionPrimary}>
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


