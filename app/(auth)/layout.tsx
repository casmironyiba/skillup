'use client'

import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import React, { useEffect } from 'react'

const Layout = ({ children }: { children: React.ReactNode }) => {
  // const router = useRouter()
  // const { user, userType,isVerified } = useAuth()

  // useEffect(() => {
  //   if (user && userType === 'admin') {
  //     router.push('/admin/dashboard')
  //   } else if (user && userType === 'instructor') {
  //     router.push('/instructor/dashboard')
  //   } else if (user && userType === 'student') {
  //     router.push('/student/dashboard')
  //   } else if(!isVerified) {
  //     router.push('/emailverify')
  //   }
  // }, [user, userType, router,isVerified])

  return (
    <div className='mobileS:w-full mobileS:h-full bg-background flex justify-center items-center'>
      <main className='w-[300px] p-2.5 rounded-sm bg-foreground tablet:w-[350px]'>
        {children}
      </main>
    </div>
  )
}

export default Layout


