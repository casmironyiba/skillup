'use client'

import React, { useState } from 'react'
import { sendPasswordResetEmail } from 'firebase/auth'
import { Mail } from 'lucide-react'
import { auth } from '@/lib/firebase-services/firebaseConfig'
import {
  AuthField,
  AuthHeading,
  BackToSignIn,
  ErrorAlert,
  Notice,
  SubmitButton,
} from './Fields'
import { useCooldown } from './useCoolDown'

function friendlyError(code?: string) {
  switch (code) {
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/too-many-requests':
      return 'Too many requests. Wait a few minutes and try again.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    default:
      return 'Could not send the reset link. Try again.'
  }
}

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [loading, setLoading] = useState(false)
  const [cooldown, setCooldown] = useCooldown()

  const markSent = () => {
    setSentTo(email)
    setCooldown(30)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (cooldown > 0) return
    setError('')
    setLoading(true)

    try {
      await sendPasswordResetEmail(auth, email)
      markSent()
    } catch (err: any) {
      // Treat "no such user" like success so the form can't be used to
      // discover which emails have accounts.
      if (err?.code === 'auth/user-not-found') {
        markSent()
      } else {
        console.error(err)
        setError(friendlyError(err?.code))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <AuthHeading
        title="Reset your password"
        subtitle="Enter the email you signed up with and we'll send you a reset link."
      />

      {sentTo && (
        <Notice>
          If an account exists for {sentTo}, a reset link is on its way. Check your spam folder too.
        </Notice>
      )}
      <ErrorAlert message={error} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          id="email"
          type="email"
          label="Email address"
          icon={Mail}
          index={1}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onFocus={() => setError('')}
          placeholder="you@example.com"
          autoComplete="email"
          required
          autoFocus
        />
        <SubmitButton loading={loading} disabled={cooldown > 0} index={2}>
          {loading
            ? 'Sending…'
            : cooldown > 0
            ? `Send again in ${cooldown}s`
            : sentTo
            ? 'Send again'
            : 'Send reset link'}
        </SubmitButton>
      </form>

      <BackToSignIn index={3} />
    </div>
  )
}
