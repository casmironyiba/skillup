'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Lock, Mail } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { resetFormFields } from '@/lib/utils'
import { useCheckoutNavigation } from '@/hooks/useCheckoutNavigation'
import GoogleLogin from '@/components/ui/googleLogin'
import { ForgotpasswordLink } from '@/components/ui/links'
import { IUser } from '@/types/user'
import {
  AuthField,
  AuthHeading,
  Divider,
  ErrorAlert,
  Notice,
  PasswordField,
  SubmitButton,
  stagger,
} from './Fields'

function friendlyError(status?: number) {
  switch (status) {
    case 400:
      return 'Enter your email and password.'
    case 401:
      return 'Email or password is incorrect.'
    case 403:
      return 'This account has been disabled.'
    case 429:
      return 'Too many attempts. Wait a few minutes or reset your password.'
    default:
      return 'Something went wrong. Try again.'
  }
}

export default function SignIn() {
  const router = useRouter()
  const params = useSearchParams()
  const { updateUser } = useAuth()
  const { navigateToStep } = useCheckoutNavigation()

  const isInCheckout = params.get('step') !== null
  const courseId = params.get('id')?.trim() || ''

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showVerified, setShowVerified] = useState(params.get('verified') === 'true')

  useEffect(() => {
    if (!showVerified) return
    const t = setTimeout(() => setShowVerified(false), 5000)
    return () => clearTimeout(t)
  }, [showVerified])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      let res: Response
      try {
        res = await fetch('/api/auth/signin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        })
      } catch {
        setError('Network error. Check your connection and try again.')
        return
      }

      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.user) {
        setError(friendlyError(res.status))
        return
      }

      const user = data.user as IUser
      const userType = user.publicMetadata?.userType

      // Put the user into AuthContext (also sets the cookies your middleware reads)
      updateUser(user)

      // Admins sign in here too and bypass verification and checkout
      if (userType === 'admin') {
        resetFormFields({ setEmail, setPassword })
        router.push('/admin/dashboard')
        return
      }

      // Unverified: keep the session so /emailverify can detect verification, then send them there
      if (!user.isEmailVerified) {
        localStorage.setItem('emailForVerification', email)
        router.push(
          isInCheckout && courseId
            ? `/emailverify?checkout=true&step=1&id=${courseId}`
            : '/emailverify'
        )
        return
      }

      resetFormFields({ setEmail, setPassword })

      if (isInCheckout) {
        if (typeof navigateToStep === 'function') navigateToStep(2)
        else router.push(courseId ? `/checkout?step=2&id=${courseId}&showSignUp=true` : '/search')
        return
      }

      router.push(userType === 'instructor' ? '/instructor/dashboard' : '/student/dashboard')
    } catch (err) {
      console.error('Error signing in:', err)
      setError(friendlyError())
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <AuthHeading title="Welcome back" subtitle="Sign in to pick up your course where you left off." />

      {showVerified && <Notice>Email verified. Sign in to continue.</Notice>}
      <ErrorAlert message={error} />

      <div className="auth-field" style={stagger(1)}>
        <GoogleLogin />
      </div>
      <Divider index={2} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          id="email"
          type="email"
          label="Email address"
          icon={Mail}
          index={3}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onFocus={() => setError('')}
          placeholder="you@example.com"
          autoComplete="email"
          required
          autoFocus
        />
        <PasswordField
          id="password"
          label="Password"
          icon={Lock}
          index={4}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onFocus={() => setError('')}
          placeholder="Enter your password"
          autoComplete="current-password"
          required
        />
        <div className="auth-field flex justify-end text-[13px] text-[#9C86FF] hover:text-[#B8A8FF]" style={stagger(5)}>
          <ForgotpasswordLink />
        </div>
        <SubmitButton loading={loading} index={6}>
          {loading ? 'Signing in…' : 'Sign in'}
        </SubmitButton>
      </form>
    </div>
  )
}
