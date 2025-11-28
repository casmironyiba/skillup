'use client'

import React from 'react'
import { signInWithPopup } from 'firebase/auth'
import { auth, provider } from '@/lib/firebase-services/firebaseConfig'
import GoogleIcon from '@mui/icons-material/Google'

const GoogleLogin = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  (props, ref) => {

    const handleGoogleLogin = async () => {
      try {
        const result = await signInWithPopup(auth, provider)
        console.log('User:', result.user)
      } catch (error) {
        console.error('Login failed:', error)
      }
    }

    return (
      <button
        ref={ref}
        type="button"
        onClick={handleGoogleLogin}
        className="w-full px-2 py-2 border border-gray-300 text-primary-50 text-sm rounded-md flex items-center justify-center gap-[10px] hover:bg-blue-900 transition-colors duration-300 gap-2"
        {...props}
      >
        <GoogleIcon sx={{ color: 'red', fontSize: '1rem' }} />
        Sign in with Google
      </button>
    )
  }
)

GoogleLogin.displayName = 'GoogleLogin'

export default GoogleLogin

