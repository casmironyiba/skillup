'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { Lock, Mail } from 'lucide-react'
import { auth } from '@/lib/firebase-services/firebaseConfig'
import { setSession } from '@/actions/setSession'
import { getData } from '@/lib/firebase-services/users'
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

function friendlyError(code?: string) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password is incorrect.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes or reset your password.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    case 'auth/user-disabled':
      return 'This account has been disabled.'
    default:
      return 'Something went wrong. Try again.'
  }
}

// NOTE: this downloads the whole users collection. Replace it with a lookup of
// the signed-in user's own document (by uid) or a custom claim.
async function getUserType(email: string) {
  try {
    const users = (await getData('users')) as IUser[]
    return users?.find((u) => u.email === email)?.publicMetadata?.userType
  } catch (err) {
    console.error('Failed to load user role:', err)
    return undefined
  }
}

export default function SignIn() {
  const router = useRouter()
  const params = useSearchParams()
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
      const { user: firebaseUser } = await signInWithEmailAndPassword(auth, email, password)
      await firebaseUser.reload()

      if (!firebaseUser.emailVerified) {
        await auth.signOut()
        localStorage.setItem('emailForVerification', email)
        router.push(
          isInCheckout && courseId
            ? `/emailverify?checkout=true&step=1&id=${courseId}`
            : '/emailverify'
        )
        return
      }

      const token = await firebaseUser.getIdToken(true)
      const res = await setSession(token)
      if (!res?.success) {
        setError('Could not start your session. Try again.')
        return
      }

      document.cookie = 'emailVerified=true; path=/'
      resetFormFields({ setEmail, setPassword })

      if (isInCheckout) {
        if (typeof navigateToStep === 'function') navigateToStep(2)
        else router.push(courseId ? `/checkout?step=2&id=${courseId}&showSignUp=true` : '/search')
        return
      }

      const userType = await getUserType(email)
      if (userType === 'admin') {
        await auth.signOut()
        router.push('/signin/email')
      } else if (userType === 'instructor') {
        router.push('/instructor/dashboard')
      } else {
        router.push('/student/dashboard')
      }
    } catch (err: any) {
      console.error('Error signing in:', err)
      setError(friendlyError(err?.code))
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
