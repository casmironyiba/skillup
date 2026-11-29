'use client'

// components/CoursePurchase.tsx
import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Loader2, Lock } from 'lucide-react'

const SIGN_IN_PATH = '/auth/signin/email' // adjust to your sign-in route

interface Props {
  course: { id: string; title: string; price?: number; currency?: string }
  owned?: boolean // true when the student already paid for (or teaches) the course; the page works this out on the server
}

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}

export function CoursePurchase({ course, owned = false }: Props) {
  const currency = (course.currency || 'USD').toUpperCase()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const buy = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: course.id }),
      })
      const body = await res.json().catch(() => ({}))
      if (res.status === 401) {
        window.location.href = `${SIGN_IN_PATH}?next=${encodeURIComponent(`/courses/${course.id}`)}`
        return
      }
      if (!res.ok || !body?.url) throw new Error(body?.message || 'We couldn’t start the payment. Try again.')
      window.location.href = body.url // Stripe's secure payment page
    } catch (e: any) {
      setError(e?.message || 'We couldn’t start the payment. Try again.')
      setLoading(false)
    }
  }

  const linkClass =
    'inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#7B5BFF] to-[#5B38E6] text-[15px] font-semibold text-white transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#10172F]'

  if (owned) {
    return (
      <div className="space-y-4">
        <p className="flex items-center gap-2 text-sm font-medium text-[#9BE3BE]">
          <CheckCircle2 aria-hidden className="h-4 w-4" /> You have access to this course
        </p>
        <Link href={`/courses/${course.id}/learn`} className={linkClass}>
          Start learning
        </Link>
      </div>
    )
  }

  // A missing price is a data problem, not a free course, so never offer free access because of it
  if (typeof course.price !== 'number' || Number.isNaN(course.price)) {
    return <p className="text-sm text-[#9AA6D6]">This course isn’t available to buy right now.</p>
  }

  // Free courses skip payment. Wire your own enrollment step here if learners must enroll first.
  if (course.price === 0) {
    return (
      <div className="space-y-4">
        <p className="text-3xl font-semibold text-[#F2F4FF]">Free</p>
        <Link href={`/courses/${course.id}/learn`} className={linkClass}>
          Start learning
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-3xl font-semibold tracking-tight text-[#F2F4FF]">{money(course.price, currency)}</p>

      <button onClick={buy} disabled={loading} className={`${linkClass} disabled:cursor-not-allowed disabled:opacity-60`}>
        {loading ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Lock aria-hidden className="h-4 w-4" />}
        {loading ? 'Redirecting to payment…' : 'Buy now'}
      </button>

      {error && (
        <p role="alert" className="rounded-lg border border-[#5A2A3A] bg-[#2A1420]/80 px-3 py-2 text-sm text-[#FFB4C2]">
          {error}
        </p>
      )}

      <p className="text-center text-xs text-[#7F8BB8]">Secure payment by Stripe. You’ll get a receipt in Billing.</p>
    </div>
  )
}

