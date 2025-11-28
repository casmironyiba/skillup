'use client'
import React, { FC, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import {PageLoader} from '@/components/ui/loader'

interface Props {
  children: React.ReactNode
}
const Layout: FC<Props> = ({ children }) => {
  const { user, userType, isVerified, loading } = useAuth()
  const router = useRouter()

  // useEffect(() => {
  //   if (!loading) {
  //     if (!user) {
  //       router.push('/auth/signin/email')
  //     } else if (!isVerified) {
  //       router.push('/auth/emailverify')
  //     }
  //   }
  // }, [user, userType, loading, router, isVerified])
  //
  // if (loading || !user || !isVerified) {
  //   return <PageLoader />
  // }

  // initial={{ opacity: 0 }}
  // animate={{ opacity: 1, transition: { duration: 1.2 } }}
  return (
    <main className='w-full h-full bg-primary-50 flex  relative'>
      {children}
    </main>
  )
}

export default Layout
