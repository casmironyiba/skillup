'use client'

import { useEffect } from 'react'
import type { ComponentType } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { PageLoader } from '@/components/ui/loader'

const SIGN_IN = '/signin/email'

// Wraps a page or component so it only renders for a signed-in user
export default function withAuth<P extends object>(WrappedComponent: ComponentType<P>) {
  // A named component, so React's hooks rules (and the dev tools) treat it as one
  function WithAuth(props: P) {
    const { user, loading } = useAuth()
    const router = useRouter()

    useEffect(() => {
      if (!loading && !user) router.replace(SIGN_IN)
    }, [user, loading, router])

    if (loading || !user) return <PageLoader />

    return <WrappedComponent {...props} />
  }

  WithAuth.displayName = `withAuth(${WrappedComponent.displayName || WrappedComponent.name || 'Component'})`
  return WithAuth
}

