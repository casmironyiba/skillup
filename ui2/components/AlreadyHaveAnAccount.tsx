import React from 'react'
import Link from 'next/link'

interface AlreadyHaveAnAccountProps {
  admin?: boolean
}

export default function AlreadyHaveAnAccount({ admin }: AlreadyHaveAnAccountProps) {
  return (
    <div className="w-[95%] h-full bg-inherit flex flex-row flex-nowrap items-center justify-start gap-[10px] tablet:w-[80%]">
      Already have an account?{' '}
      <Link href={admin ? '/signin/admin' : '/signin/email'} className="no-underline">
        Sign In
      </Link>
    </div>
  )
}
