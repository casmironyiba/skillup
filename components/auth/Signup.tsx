'use client'

import React, { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AtSign, Lock, Mail, User } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { resetFormFields } from '@/lib/utils'
import GoogleLogin from '@/components/ui/googleLogin'
import {
  AuthField,
  AuthHeading,
  Divider,
  ErrorAlert,
  PasswordField,
  SubmitButton,
  stagger,
} from './Fields'

export default function SignUp() {
  const router = useRouter()
  const params = useSearchParams()
  const { updateUser } = useAuth()

  const isInCheckout = params.get('step') !== null
  const courseId = params.get('id')?.trim() || ''

  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      let res: Response
      try {
        res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, username, email, password }),
        })
      } catch {
        setError('Network error. Check your connection and try again.')
        return
      }

      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.user) {
        setError(data?.message || data?.error || 'Sign up failed. Try again.')
        return
      }

      localStorage.setItem('emailForVerification', email)
      updateUser(data.user) // signed in but unverified, so /emailverify is allowed
      resetFormFields({ setName, setUsername, setEmail, setPassword, setConfirmPassword })

      router.push(
        isInCheckout && courseId
          ? `/emailverify?checkout=true&step=1&id=${courseId}`
          : '/emailverify'
      )
    } catch (err) {
      console.error(err)
      setError('Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <AuthHeading title="Create your account" subtitle="Start your first course in a few minutes." />

      <ErrorAlert message={error} />

      <div className="auth-field" style={stagger(1)}>
        <GoogleLogin />
      </div>
      <Divider index={2} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          id="name"
          label="Full name"
          icon={User}
          index={3}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onFocus={() => setError('')}
          placeholder="Ada Lovelace"
          autoComplete="name"
          required
          autoFocus
        />
        <AuthField
          id="username"
          label="Username"
          icon={AtSign}
          index={4}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onFocus={() => setError('')}
          placeholder="ada_codes"
          autoComplete="username"
          required
        />
        <AuthField
          id="email"
          type="email"
          label="Email address"
          icon={Mail}
          index={5}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onFocus={() => setError('')}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
        <PasswordField
          id="password"
          label="Password"
          icon={Lock}
          index={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onFocus={() => setError('')}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <PasswordField
          id="confirmPassword"
          label="Confirm password"
          icon={Lock}
          index={7}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          onFocus={() => setError('')}
          placeholder="Repeat your password"
          autoComplete="new-password"
          required
        />
        <SubmitButton loading={loading} index={8}>
          {loading ? 'Creating account…' : 'Create account'}
        </SubmitButton>
      </form>
    </div>
  )
}
