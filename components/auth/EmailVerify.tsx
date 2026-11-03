'use client'

import { useState } from 'react'
import { Loader2, MailCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { ErrorAlert, Notice, SecondaryButton, SubmitButton, stagger } from './Fields'
import { useCooldown } from './useCoolDown'

export default function EmailVerify() {
  const { user, loading, signOut } = useAuth()
  const [error, setError] = useState('')
  const [verified, setVerified] = useState(false)
  const [checking, setChecking] = useState(false)
  const [sent, setSent] = useState(false)
  const [cooldown, setCooldown] = useCooldown()

  // The AuthProvider polls every 3s on this page and signs out + redirects
  // once the account is verified. This handler only gives instant feedback.
  const handleCheck = async () => {
    if (!user) return
    setError('')
    setChecking(true)
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' })
      if (!res.ok) throw new Error(`me failed: ${res.status}`)
      const data = await res.json()
      if (data?.user?.isEmailVerified) {
        setVerified(true)
        await new Promise((r) => setTimeout(r, 900))
        await signOut('/signin/email')
      } else {
        setError("We haven't seen your verification yet. Open the link in your email, then try again.")
      }
    } catch (err) {
      console.error('EmailVerify: manual check failed', err)
      setError('Could not check your status. Try again.')
    } finally {
      setChecking(false)
    }
  }

  const handleResend = async () => {
    if (!user || user.isEmailVerified || cooldown > 0) return
    setError('')
    setSent(false)
    try {
      const res = await fetch('/api/auth/resend-verification', { method: 'POST' })
      if (res.status === 429) {
        setError('Too many requests. Wait a few minutes before trying again.')
        return
      }
      if (!res.ok) throw new Error(`resend failed: ${res.status}`)
      setSent(true)
      setCooldown(30)
    } catch (err) {
      console.error('EmailVerify: resend failed', err)
      setError('Could not send the email. Try again.')
    }
  }

  const handleSignOut = () => signOut('/signin/email')

  if (loading || !user) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-sm text-[#8D98C4]">
        <Loader2 aria-hidden className="h-6 w-6 animate-spin text-[#8B6DFF]" />
        Loading your account…
      </div>
    )
  }

  return (
    <div className="space-y-5 text-center">
      <div className="auth-field flex justify-center" style={stagger(0)}>
        <span className="relative grid h-14 w-14 place-items-center rounded-full bg-[#1A1F4A] text-[#8B6DFF]">
          <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-[#6A47F5]/20 motion-reduce:hidden" />
          <MailCheck aria-hidden className="relative h-6 w-6" />
        </span>
      </div>

      <div className="auth-field" style={stagger(1)}>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#F2F4FF]">
          Check your inbox
        </h1>
        <p className="mt-1.5 text-sm text-[#8D98C4]">
          We sent a verification link to the address below. Open it to activate your account.
        </p>
      </div>

      <div
        className="auth-field break-all rounded-lg border border-[#243056] bg-[#10172F] px-4 py-3 text-sm font-medium text-[#E8ECFF]"
        style={stagger(2)}
      >
        {user.email}
      </div>

      <div className="space-y-4 text-left">
        {verified && <Notice>Email verified. Taking you to sign in…</Notice>}
        {sent && !verified && <Notice>Verification email sent. Check your spam folder too.</Notice>}
        <ErrorAlert message={error} />
      </div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          handleCheck()
        }}
      >
        <SubmitButton loading={checking} index={3}>
          {checking ? 'Checking…' : "I've verified my email"}
        </SubmitButton>
        <SecondaryButton index={4} onClick={handleResend} disabled={cooldown > 0}>
          {cooldown > 0 ? `Resend available in ${cooldown}s` : 'Resend verification email'}
        </SecondaryButton>
      </form>

      <div className="auth-field" style={stagger(5)}>
        <button
          type="button"
          onClick={handleSignOut}
          className="rounded text-[13px] text-[#9C86FF] transition-colors hover:text-[#B8A8FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]"
        >
          Use a different account
        </button>
      </div>
    </div>
  )
}

