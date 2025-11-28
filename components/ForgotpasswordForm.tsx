'use client'
import React, { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {SigninLink} from '@/components/ui/links'
// import styles from './forgotpasswordForm.module.scss'
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/lib/firebaseConfig';
// import ResetFormData from '@/ui/components/resetFormData/ResetFormData'
import {AuthButton} from '@/components/ui/button'

export default function SigninPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  const emailRef = useRef<any>(null)
  const buttonRef = useRef<any>(null)
  const signinErrRef = useRef<any>(null)

  const handleForgotPassword = async (event:  React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await sendPasswordResetEmail(auth, email)
      setMessage('Password reset email sent. Please check your inbox.')
      setEmail('');
    } catch (error: any) {
      setError(error.message || 'Failed to send password reset email.')
      console.error(error)
    }
  }

  return (
    <div className='w-full h-full p-5 bg-customgreys-secondarybg flex justify-between items-center flex-col flex-nowrap text-[0.8rem] gap-5'>
      <div className='w-full h-[50px] flex justify-center items-center text-[1.2rem]'>
        <h1>Forgot Password</h1>
      </div>
      <form className='w-full h-[200px] flex justify-between items-center flex-col flex-nowrap' onSubmit={handleForgotPassword}>
        <div className='w-full h-[60px] m-auto  p-1  flex justify-center items-center hidden' ref={signinErrRef}>
          No Err
        </div>
        <div className='w-full h-[200px] h-[150px] flex justify-between items-center flex-col flex-nowrap'>
          <div className='w-full h-[40px] text-primary-50 flex justify-between items-start flex-col flex-nowrap'>
            <input
              className='w-full h-full p-1 text-[1rem] border-none rounded-md outline-none text-primary-50'
              ref={emailRef}
              id='email'
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder='Email'
            />
          </div>

          <div className='w-full h-[35px] '>
            <AuthButton forgotpassword  />
          </div>
          <div className='w-full h-[20px] pt-5 flex justify-end items-center relative bottom-[5px]'>
            <SigninLink />
          </div>
        </div>
      </form>
      {message && <p>{message}</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  )
}
