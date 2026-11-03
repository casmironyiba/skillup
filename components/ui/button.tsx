'use client'

import React, { forwardRef, useState, MouseEvent, ForwardedRef, ButtonHTMLAttributes } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CircleArrowRight, LogOut } from 'lucide-react'
import clsx from 'clsx'

import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  width?: string
  height?: string
  background?: string
  color?: string
  padding?: string
  borderRadius?: string
}

type AuthButtonProps = {
  signup?: boolean
  signin?: boolean
  adminSignin?: boolean
  adminSignup?: boolean
  forgotpassword?: boolean
  resetPassword?: boolean
  className?: string
}

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
        outline: 'border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-md px-8',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
  }
)
Button.displayName = 'Button'

const DashboardLogoutButton = ({ className = '' }: { className?: string }) => {
  const { signOut, userType } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  const handleLogout = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      await signOut(userType === 'admin' ? '/signin/admin' : '/signin/email')
    } catch (err) {
      console.error('Logout failed:', err)
      setSigningOut(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={signingOut}
      className={cn('flex items-center text-red-500 disabled:opacity-50', className)}
    >
      <LogOut className="mr-2 h-6 w-6" />
      <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
    </button>
  )
}

const AuthButton = React.forwardRef<HTMLButtonElement, AuthButtonProps>(
  (
    { signup, signin, adminSignin, adminSignup, forgotpassword, resetPassword, className, ...rest },
    ref
  ) => {
    let label = 'Sign Up'

    if (signin) label = 'Sign In'
    else if (adminSignin) label = 'Admin Sign In'
    else if (adminSignup) label = 'Admin Sign Up'
    else if (forgotpassword) label = 'Send'
    else if (resetPassword) label = 'Reset Password'

    return (
      <button
        type="submit"
        ref={ref}
        className={clsx(
          'w-full h-full bg-[#007BFF] text-white rounded-md text-base font-medium flex items-center justify-center gap-2',
          className
        )}
        {...rest}
      >
        {label}
        <CircleArrowRight size={16} />
      </button>
    )
  }
)
AuthButton.displayName = 'AuthButton'

const NavbarLogoutButton = forwardRef<HTMLButtonElement, Props>(
  ({ className = '', onClick, ...rest }, ref: ForwardedRef<HTMLButtonElement>) => {
    const { signOut, userType } = useAuth()
    const [signingOut, setSigningOut] = useState(false)

    const handleLogout = async (e: MouseEvent<HTMLButtonElement>) => {
      if (onClick) onClick(e)
      if (signingOut) return
      setSigningOut(true)
      try {
        await signOut(userType === 'admin' ? '/signin/admin' : '/signin/email')
      } catch (error) {
        console.error('Error logging out:', error)
        setSigningOut(false)
      }
    }

    return (
      <button
        ref={ref}
        type="button"
        onClick={handleLogout}
        disabled={signingOut}
        className={cn(
          'w-[50px] h-full text-sm text-white hover:bg-red-600 rounded-md transition-colors duration-300 disabled:opacity-50',
          className
        )}
        {...rest}
      >
        Logout
      </button>
    )
  }
)
NavbarLogoutButton.displayName = 'NavbarLogoutButton'

type GobackProps = ButtonHTMLAttributes<HTMLButtonElement>

const GoBackButton = forwardRef<HTMLButtonElement, GobackProps>(
  ({ className = '', children, ...props }, ref) => {
    const router = useRouter()

    return (
      <button
        ref={ref}
        type="button"
        onClick={() => router.back()}
        className={`flex items-center gap-2 px-4 py-2 rounded hover:bg-gray-100 transition ${className}`}
        {...props}
      >
        <ArrowLeft className="w-4 h-4" />
        {children}
      </button>
    )
  }
)
GoBackButton.displayName = 'GoBackButton'

export { Button, buttonVariants, DashboardLogoutButton, AuthButton, NavbarLogoutButton, GoBackButton }
