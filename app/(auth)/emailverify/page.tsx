'use server'
import React from 'react'
import EmailVerify from '@/components/EmailVerify';

export default async function Page() {

  return (
    <div className="w-full max-w-[400px] h-[350px]">
      <EmailVerify />
    </div>

  )
}

