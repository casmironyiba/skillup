'use client'
import React from 'react'
import Link from 'next/link'
import clsx from 'clsx'

type Props = {
  admin?: boolean
  className?: string
}

const DontHaveAnAccount = React.forwardRef<HTMLDivElement, Props>(({ admin, className }, ref) => {
  const link = admin ? '/signup/admin' : '/signup/email'

    return (
      <div
      ref={ref}
      className={ clsx( 'w-[100%] mobileS:h-full flex justify-center items-center tablet:h-full', 
className
                           )}
                           >
        <p className='w-full h-full flex justify-around items-center flex-row flex-nowrap text-primary-50 gap-2 '>
          Dont have an account ? <Link href={link} className=' text-[.8rem]  !text-red-500 ml-1'>Sign Up</Link>
        </p>
      </div>
    )
  }
    )


DontHaveAnAccount.displayName = 'DontHaveAnAccount'
export default DontHaveAnAccount;

