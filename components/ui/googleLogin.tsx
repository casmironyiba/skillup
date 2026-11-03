'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import type { IUser } from '@/types/user'

declare global {
  interface Window {
    google?: any
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
const GIS_SRC = 'https://accounts.google.com/gsi/client'

// Load Google's script once, shared by every button on the page
let gisPromise: Promise<void> | null = null
function loadGis(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  gisPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      gisPromise = null
      reject(new Error('Failed to load Google sign-in'))
    }
    document.head.appendChild(script)
  })
  return gisPromise
}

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

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Called after the session is created, e.g. to continue a checkout flow */
  onSuccess?: (user: IUser) => void
}

const GoogleLogin = React.forwardRef<HTMLButtonElement, Props>(
  ({ className = '', onSuccess, ...props }, ref) => {
    const { updateUser } = useAuth()
    const [loading, setLoading] = useState(false)

    // Preload Google's script so the popup can open instantly inside the click (popup blockers)
    useEffect(() => {
      loadGis().catch((err) => console.error(err))
    }, [])

    const finishSignIn = useCallback(
      async (code: string) => {
        try {
          const res = await fetch('/api/auth/google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code }),
          })
          const data = await res.json().catch(() => null)
          if (!res.ok || !data?.user) throw new Error(data?.error ?? 'Google sign-in failed')

          updateUser(data.user) // AuthContext then handles the redirect
          onSuccess?.(data.user)
        } catch (error: any) {
          console.error('Google login failed:', error)
          toast.error(error?.message || 'Google sign-in failed. Try again.')
        } finally {
          setLoading(false)
        }
      },
      [updateUser, onSuccess]
    )

    const handleGoogleLogin = () => {
      if (loading) return

      if (!CLIENT_ID) {
        toast.error('Google sign-in is not configured.')
        return
      }
      if (!window.google?.accounts?.oauth2) {
        toast.error('Google is still loading. Try again in a moment.')
        loadGis().catch((err) => console.error(err))
        return
      }

      setLoading(true)

      // Must run synchronously inside the click so browsers allow the popup
      const client = window.google.accounts.oauth2.initCodeClient({
        client_id: CLIENT_ID,
        scope: 'openid email profile',
        ux_mode: 'popup',
        callback: (response: { code?: string; error?: string }) => {
          if (response.error || !response.code) {
            setLoading(false) // user denied or closed it: no message needed
            return
          }
          finishSignIn(response.code)
        },
        error_callback: (err: { type?: string }) => {
          setLoading(false)
          if (err?.type === 'popup_failed_to_open') {
            toast.error('Your browser blocked the Google sign-in window. Allow pop-ups and try again.')
          }
        },
      })
      client.requestCode()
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
