'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { retrieveSession } from '@/actions/stripe-actions'
import { getCourseById } from '@/lib/firebase-services/courses'
// import { ICourse } from '@/types/course'
import StatusCard, { actionPrimary, actionSecondary } from '@/components/checkout/StatusCard'
import { ICourse } from '@/types/user'

function formatAmount(amount: unknown, currency: unknown) {
  if (typeof amount !== 'number') return null
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: String(currency ?? 'usd').toUpperCase(),
    }).format(amount / 100)
  } catch {
    return null
  }
}

export default function SuccessPage() {
  const searchParams = useSearchParams()
  const params = useParams()
  const sessionId = searchParams.get('session_id')
  const courseId = params.id as string

  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<any>(null)
  const [course, setCourse] = useState<ICourse | null>(null)
  const [verifyFailed, setVerifyFailed] = useState(false)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const [sessionResult, courseResult] = await Promise.allSettled([
        sessionId ? retrieveSession(sessionId) : Promise.resolve(null),
        courseId ? getCourseById(courseId) : Promise.resolve(null),
      ])
      if (cancelled) return

      if (sessionResult.status === 'fulfilled') setSession(sessionResult.value)
      else {
        console.error('Error retrieving session:', sessionResult.reason)
        setVerifyFailed(true)
      }
      if (courseResult.status === 'fulfilled') setCourse(courseResult.value)
      else console.error('Error loading course:', courseResult.reason)

      setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [sessionId, courseId])

  if (loading) {
    return (
      <main className="flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center gap-3 bg-[#0B1020] text-sm text-[#8D98C4]">
        <Loader2 aria-hidden className="h-7 w-7 animate-spin text-[#8B6DFF] motion-reduce:animate-none" />
        Confirming your payment…
      </main>
    )
  }

  const status = session?.paymentStatus ?? session?.payment_status
  const notPaid = !!status && status !== 'paid'
  const amount = formatAmount(session?.amountTotal ?? session?.amount_total, session?.currency)
  const courseName = course?.title

  // Without a session we can't confirm anything, so don't claim success.
  if (!sessionId || verifyFailed || notPaid) {
    return (
      <StatusCard
        tone="pending"
        title={!sessionId ? 'Nothing to confirm here' : "We're still confirming your payment"}
        actions={
          <>
            <Link href="/student/courses" className={actionPrimary}>
              Go to my courses
            </Link>
            <Link href="/search" className={actionSecondary}>
              Browse courses
            </Link>
          </>
        }
      >
        {!sessionId
          ? 'Open this page from the checkout confirmation to see your payment details.'
          : "This can take a moment. If you were charged, the course will appear in My courses shortly. If it doesn't, contact support with your payment receipt."}
      </StatusCard>
    )
  }

  return (
    <StatusCard
      tone="success"
      title="Payment successful"
      actions={
        <>
          <Link href={`/courses/${courseId}/learn`} className={actionPrimary}>
            Start learning
          </Link>
          <Link href="/student/dashboard" className={actionSecondary}>
            Go to dashboard
          </Link>
        </>
      }
    >
      <p>
        Thank you for enrolling in{' '}
        {courseName ? <strong className="font-semibold text-[#E8ECFF]">{courseName}</strong> : 'your course'}. It&apos;s
        ready whenever you are.
      </p>
      {amount && <p className="mt-3 text-[13px] text-[#7F8BB8]">Amount paid: {amount}</p>}
    </StatusCard>
  )
}
