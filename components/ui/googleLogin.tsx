'use client'

import React, { useState } from 'react'
import { signInWithPopup } from 'firebase/auth'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { auth, provider } from '@/lib/firebase-services/firebaseConfig'

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

// Errors that just mean "the user closed the popup": no message needed
const SILENT_ERRORS = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request'])

const GoogleLogin = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className = '', ...props }, ref) => {
    const [loading, setLoading] = useState(false)

    const handleGoogleLogin = async () => {
      if (loading) return
      setLoading(true)
      try {
        await signInWithPopup(auth, provider)
      } catch (error: any) {
        if (SILENT_ERRORS.has(error?.code)) return
        console.error('Google login failed:', error?.code ?? error)
        toast.error(
          error?.code === 'auth/popup-blocked'
            ? 'Your browser blocked the Google sign-in window. Allow pop-ups and try again.'
            : 'Google sign-in failed. Try again.'
        )
      } finally {
        setLoading(false)
      }
    }

    return (
      <button
        ref={ref}
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        aria-busy={loading}
        className={`flex h-[50px] w-full items-center justify-center gap-3 rounded-xl border border-[#2F3C75] bg-gradient-to-b from-[#18214A] to-[#111933] text-[15px] font-medium text-[#E8ECFF] shadow-[0_1px_0_rgba(255,255,255,0.07)_inset,0_3px_0_#090E22,0_12px_22px_-10px_rgba(0,0,0,0.7)] transition-[transform,box-shadow,border-color,background] duration-150 hover:border-[#4A5AAE] hover:from-[#1D2858] hover:to-[#141D40] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1020] active:translate-y-[3px] active:shadow-[0_1px_0_rgba(255,255,255,0.07)_inset,0_0_0_#090E22] disabled:cursor-not-allowed disabled:opacity-70 disabled:active:translate-y-0 mb-[3px] ${className}`}
        {...props}
      >
        {loading ? <Loader2 aria-hidden className="h-5 w-5 animate-spin" /> : <GoogleG />}
        <span>{loading ? 'Opening Google…' : 'Continue with Google'}</span>
      </button>
    )
  }
)

GoogleLogin.displayName = 'GoogleLogin'

export default GoogleLogin
