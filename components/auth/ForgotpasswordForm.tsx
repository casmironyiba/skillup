'use client'

import React, { useState } from 'react'
import { Mail } from 'lucide-react'
import {
  AuthField,
  AuthHeading,
  BackToSignIn,
  ErrorAlert,
  Notice,
  SubmitButton,
} from './Fields'
import { useCooldown } from './useCoolDown'

function friendlyError(code?: string, fallback?: string) {
  switch (code) {
    case 'invalid_email':
      return 'Enter a valid email address.'
    case 'rate_limited':
      return 'Too many requests. Wait a few minutes and try again.'
    default:
      return fallback || 'Could not send the reset link. Try again.'
  }
}

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [loading, setLoading] = useState(false)
  const [cooldown, setCooldown] = useCooldown()

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (cooldown > 0 || loading) return
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(friendlyError(body?.code, body?.message))
        return
      }
      // The server answers the same way whether or not an account exists,
      // so this form can't be used to discover which emails have accounts.
      setSentTo(email.trim())
      setCooldown(30)
    } catch (err) {
      console.error(err)
      setError('Network error. Check your connection and try again.')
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
          If an account exists for {sentTo}, a reset link is on its way. It works once and expires in an hour. Check your spam folder too.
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


