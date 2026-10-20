'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth'
import { Loader2, Lock } from 'lucide-react'
import { auth } from '@/lib/firebase-services/firebaseConfig'
import {
  AuthHeading,
  BackToSignIn,
  ErrorAlert,
  Notice,
  PasswordField,
  SubmitButton,
  stagger,
} from './Fields'

type Status = 'checking' | 'ready' | 'invalid' | 'done'

function friendlyError(code?: string) {
  switch (code) {
    case 'auth/weak-password':
      return 'Choose a stronger password with at least 8 characters.'
    case 'auth/expired-action-code':
    case 'auth/invalid-action-code':
      return 'This reset link has expired or was already used. Request a new one.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    default:
      return 'Could not update your password. Try again.'
  }
}

export default function ResetPassword() {
  const router = useRouter()
  const params = useSearchParams()
  const oobCode = params.get('oobCode')

  const [status, setStatus] = useState<Status>('checking')
  const [accountEmail, setAccountEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Make sure the link from the email is still valid before showing the form.
  useEffect(() => {
    if (!oobCode) {
      setStatus('invalid')
      return
    }
    let cancelled = false
    verifyPasswordResetCode(auth, oobCode)
      .then((email) => {
        if (cancelled) return
        setAccountEmail(email)
        setStatus('ready')
      })
      .catch(() => !cancelled && setStatus('invalid'))
    return () => {
      cancelled = true
    }
  }, [oobCode])

  // Send people to sign in shortly after a successful reset.
  useEffect(() => {
    if (status !== 'done') return
    const t = setTimeout(() => router.push('/signin'), 2500)
    return () => clearTimeout(t)
  }, [status, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!oobCode) return
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await confirmPasswordReset(auth, oobCode, password)
      setStatus('done')
    } catch (err: any) {
      console.error('Password reset failed:', err)
      setError(friendlyError(err?.code))
    } finally {
      setLoading(false)
    }
  }

  if (status === 'checking') {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-sm text-[#8D98C4]">
        <Loader2 aria-hidden className="h-6 w-6 animate-spin text-[#8B6DFF]" />
        Checking your reset link…
      </div>
    )
  }

  if (status === 'invalid') {
    return (
      <div className="space-y-5">
        <AuthHeading
          title="This link isn't valid"
          subtitle="Reset links expire after a while and only work once."
        />
        <div className="auth-field" style={stagger(1)}>
          <Link
            href="/forgotpassword"
            className="flex h-11 w-full items-center justify-center rounded-lg bg-[#6A47F5] text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]"
          >
            Request a new link
          </Link>
        </div>
        <BackToSignIn index={2} />
      </div>
    )
  }

  if (status === 'done') {
    return (
      <div className="space-y-5">
        <AuthHeading title="Password updated" subtitle="You can now sign in with your new password." />
        <Notice>Taking you to sign in…</Notice>
        <BackToSignIn index={2} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <AuthHeading
        title="Choose a new password"
        subtitle={accountEmail ? `Set a new password for ${accountEmail}.` : 'Set a new password for your account.'}
      />

      <ErrorAlert message={error} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordField
          id="password"
          label="New password"
          icon={Lock}
          index={1}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onFocus={() => setError('')}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          minLength={8}
          required
          autoFocus
        />
        <PasswordField
          id="confirmPassword"
          label="Confirm new password"
          icon={Lock}
          index={2}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          onFocus={() => setError('')}
          placeholder="Repeat your new password"
          autoComplete="new-password"
          required
        />
        <SubmitButton loading={loading} index={3}>
          {loading ? 'Updating…' : 'Update password'}
        </SubmitButton>
      </form>

      <BackToSignIn index={4} />
    </div>
  )
}
