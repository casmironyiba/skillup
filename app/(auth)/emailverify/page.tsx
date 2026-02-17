'use server'
import React from 'react'
import EmailVerify from '@/components/EmailVerify';

export default async function Page() {

  return (
    <div className="w-full h-full">
      <EmailVerify />
    </div>

  )
}

