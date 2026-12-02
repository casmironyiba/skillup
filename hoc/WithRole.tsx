
'use client'

import { useEffect } from 'react'
import type { ComponentType } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { PageLoader } from '@/components/ui/loader'
import type { UserRole } from '@/types/user'

const SIGN_IN = '/signin/email'
const UNAUTHORIZED = '/unauthorized'

// Usage: export default withRole(['admin'])(MyPage)
export const withRole = (allowedRoles: readonly UserRole[]) =>
  function wrap<P extends object>(Component: ComponentType<P>) {
    function WithRole(props: P) {
      const { user, userType, loading } = useAuth()
      const router = useRouter()

      const allowed = !!user && !!userType && (allowedRoles as readonly string[]).includes(userType)

      useEffect(() => {
        if (loading) return
        if (!user) router.replace(SIGN_IN) // signed out
        else if (!allowed) router.replace(UNAUTHORIZED) // signed in, wrong role
      }, [loading, user, allowed, router])

      if (loading || !allowed) return <PageLoader />

      return <Component {...props} />
    }

    WithRole.displayName = `withRole(${Component.displayName || Component.name || 'Component'})`
    return WithRole
  }

export default withRole


