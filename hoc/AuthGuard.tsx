// components/AuthGuard.tsx
'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { PageLoader } from '@/components/ui/loader'

interface AuthGuardProps {
  children: React.ReactNode
}

// Routes that don't require authentication or verification
const PUBLIC_ROUTES = ['/', '/landing', '/signin', '/signup', '/forgot-password']

// Routes that require a signed-in user but not a verified email
const UNVERIFIED_ALLOWED_ROUTES = ['/emailverify']

const SIGN_IN = '/signin/email'
const VERIFY = '/emailverify'
const VERIFIED_HOME = '/student/dashboard' // where a verified user lands after the verification page

// '/signin' matches '/signin' and '/signin/email', but not '/signinfoo'.
// (A plain startsWith('/') would make every route public.)
const matches = (route: string, pathname: string) =>
  pathname === route || (route !== '/' && pathname.startsWith(`${route}/`))

export default function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, isVerified, loading } = useAuth()

  const isPublicRoute = PUBLIC_ROUTES.some((route) => matches(route, pathname))
  const isUnverifiedAllowedRoute = UNVERIFIED_ALLOWED_ROUTES.some((route) => matches(route, pathname))

  useEffect(() => {
    if (loading) return

    if (!user) {
      if (!isPublicRoute) router.replace(SIGN_IN)
      return
    }

    if (!isVerified) {
      if (!isPublicRoute && !isUnverifiedAllowedRoute) router.replace(VERIFY)
      return
    }

    // A verified user has no reason to stay on the verification page
    if (pathname === VERIFY) router.replace(VERIFIED_HOME)
  }, [loading, user, isVerified, pathname, isPublicRoute, isUnverifiedAllowedRoute, router])

  // Checking who is signed in
  if (loading) return <PageLoader />

  // Signed out on a protected page: show the loader while the redirect happens,
  // so the protected content never flashes
  if (!user && !isPublicRoute) return <PageLoader />

  // Signed in but not verified, on a protected page
  if (user && !isVerified && !isPublicRoute && !isUnverifiedAllowedRoute) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center text-white">
          <h2 className="text-xl font-semibold mb-4">Email Verification Required</h2>
          <p className="mb-4">Please verify your email before accessing this page.</p>
          <button
            onClick={() => router.push(VERIFY)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
          >
            Go to Email Verification
          </button>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

