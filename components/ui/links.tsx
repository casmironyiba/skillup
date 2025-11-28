'use client'
import Link from 'next/link'
import { CircleArrowRight } from 'lucide-react'
import clsx from 'clsx'
import React, { forwardRef } from 'react'

interface Props extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  children?: React.ReactNode
  className?: string
}

const SignupLink = forwardRef<HTMLAnchorElement, Props>(
  ({ children, className = '', ...rest }, ref) => {
    return (
      <Link href="/auth/signup/email">
        <a ref={ref} className={`text-sm text-blue-500 hover:underline ${className}`} {...rest}>
          {children}
          <CircleArrowRight size={15} className="text-white" />
        </a>
      </Link>
    )
  }
)

SignupLink.displayName = 'SignupLink'

const SigninLink = forwardRef<HTMLAnchorElement, Props>(
  ({ children = 'Sign in', className = '', ...rest }, ref) => {
    return (
      <Link href="/signin/email" passHref legacyBehavior>
        <a
          ref={ref}
          className={`w-full h-full flex items-center justify-end gap-2 text-sm ${className}`}
          {...rest}
        >
          {children}
          <CircleArrowRight size={15} className="text-white" />
        </a>
      </Link>
    )
  }
)

SigninLink.displayName = 'SigninLink'

const ForgotpasswordLink = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  (props, ref) => {
    const { className, ...rest } = props

    return (
      <div
        ref={ref}
        className={clsx(
          "w-[150px]  ml-auto flex items-center justify-center gap-2",
          className
        )}
        {...rest}
      >
        <Link
          href="/forgotpassword"
          className="text-blue-500 text-sm no-underline text-right"
        >
          Forgot Password
        </Link>
        <CircleArrowRight size={15} className="text-white" />
      </div>
    )
  }
)

ForgotpasswordLink.displayName = 'ForgotpasswordLink'

export { ForgotpasswordLink, SigninLink, SignupLink }
