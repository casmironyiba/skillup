'use client'

import { useEffect, useRef } from 'react'
import { toast } from 'react-hot-toast'
import { useAuth } from '@/context/AuthContext'

export default function AuthRoleWatcher({ children }: { children: React.ReactNode }) {
  const { userData, userType, signOut } = useAuth()
  const baseline = useRef<{ id: string; role: string } | null>(null)

  useEffect(() => {
    const id = (userData as any)?.id as string | undefined

    // Signed out: forget the baseline so the next sign-in starts fresh
    if (!id || !userType) {
      baseline.current = null
      return
    }

    // First role seen for this user (or a different user signed in): record it
    if (!baseline.current || baseline.current.id !== id) {
      baseline.current = { id, role: userType }
      return
    }

    // Role changed since sign-in: force a fresh sign-in
    if (baseline.current.role !== userType) {
      baseline.current = null
      toast.error('Your role has changed. Please sign in again.')
      signOut()
    }
  }, [userData, userType, signOut])

  return <>{children}</>
}

