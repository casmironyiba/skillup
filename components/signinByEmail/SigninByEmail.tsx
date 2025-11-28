'use client'
import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {AuthButton} from '@/components/ui/button'
// import styles from './signinByEmail.module.scss'
import { auth } from '@/lib/helpers/firebaseConfig'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { setCookie } from 'cookies-next'
import IUser from '@/types/IUser'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import VisibilityIcon from '@mui/icons-material/Visibility'
import {ForgotpasswordLink} from '@/components/ui/links'
import DontHaveAnAccount from '@/components/DontHaveAnAccount'
import resetFormFields from '@/lib/utilities/resetFormInput'
import GoogleLogin from '@/components/GoogleLogin'
import { Label } from '@/components/ui/label'
import clsx from 'clsx'

interface SigninPageProps {
  users: IUser[] | null
}

export default function SigninByEmailForm({ users }: SigninPageProps) {
  const [email, setEmail] = useState('')
  // const [userBuffer, setUserBuffer] = useState<IUser | null>(null);
  const [password, setPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [error, setError] = useState('')
  // const [users, setUsers] = useState<IUser[]>([]);
  const router = useRouter()

  const signinErrRef = useRef<any>(null)
  // const emailRef = useRef<any>(null)
  // const passwordRef = useRef<any>(null)
  const passwordEyeWrapperRef = useRef<any>(null)

  const fields = {
    setEmail,
    setPassword,
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('') // Reset error state on submit attempt

    try {
      const user = users?.find((u) => u.email === email)
      console.log(`user ---> ${user}`)

      if (!user) {
        setError('Invalid User')
        return
      }

      if (!user.role) {
        setError('User role is undefined or invalid.')
        console.error('User role is missing:', user)
        return
      }

      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password,
      )
      console.log('Signed in as:', userCredential.user.email)

      setCookie('role', user.role, { path: '/' })

      // Redirect based on role
      switch (user.role) {
        case 'admin':
          router.push('/admin/dashboard')
          setError('')
          resetFormFields(fields)
          break
        case 'instructor':
          router.push('/instructor/courses')
          setError('')
          resetFormFields(fields)
          break
        case 'student':
          router.push('/student/dashboard')
          resetFormFields(fields)
          setError('')
          break
        default:
          setError('Role not recognized')
      }
    } catch (error) {
      setError('Invalid email or password')
      console.error('Error signing in:', error)
    }
  }

  useEffect(() => {
    const togglePasswordVisibility = () => {
      setPasswordVisible((prev) => !prev)
    }
    passwordEyeWrapperRef?.current?.addEventListener(
      'click',
      togglePasswordVisibility,
    )

    return () => {
      passwordEyeWrapperRef?.current?.removeEventListener(
        'click',
        togglePasswordVisibility,
      )
    }
  }, [passwordVisible, users])
  return (
    <div className='mobileS:w-full mobileS:h-full mobileS:p-5 mobileS:bg-inherit mobileS:flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap text-[0.8rem] bg-red'>
      <div className='mobileS:w-full mobileS:p-0 mobileS:bg-inherit flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap mobileS:relative mobileS:gap-5 p-8 bg-red'>
        <div className='w-full h-[55px] bg-inherit p-0 flex flex-col flex-nowrap justify-between items-center bg-red'>
          <h1 className='w-full h-[30px] flex justify-center items-center text-[0.9rem]'>Sign in to techLinage</h1>
          <p className='w-full h-[20px] flex justify-center items-center text-[0.8rem]'>
            Welcome back! please sign in to continue
          </p>
        </div>
        <div className='w-full h-full flex justify-center items-center'>
          <GoogleLogin />
        </div>
        <div className='w-full h-[10px] mt-[10px] flex justify-between items-end flex-row flex-nowrap relative'>
          <span className='w-1/2 h-px bg-[#f0f0f0]'></span>
          or
          <span className='w-1/2 h-px bg-[#f0f0f0]'></span>
        </div>
      </div>

      <form
        className='w-full h-[230px] bg-inherit flex justify-around items-center flex-col flex-nowrap text-[0.8rem] bg-blue;'
        onSubmit={handleSubmit}
      >
        <div className='w-full h-[40px] p-1 bg-inherit flex justify-center items-center text-black' ref={signinErrRef}>
          {error && <div className='w-full text-center bg-[#eeeeee] text-black p-2.5 rounded-sm'>{error}</div>}
        </div>

        <div className='signinByEmail__inputContainer'>
          <div className={clsx('signinByEmail__emailInputWrapper',  'signinByEMail__inputWrapper')}>
            <Label htmlFor='email' className='signinByEmail__emailLabel'>
              {' '}
              Email address
            </Label>
            <input
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder='Email'
              required
              className='signinByEmail__input'
              onFocus={() => setError('')} // Clear error on focus
            />
          </div>

          <div className={clsx('signinByEmail__passwordInputWrapper', 'signinByEmail__inputWrapper')}>
            <Label htmlFor='password' className='signinByEmail__passwordLabel'>
              Password
            </Label>
            <div className='signinByEmail__eyeContainer'>
              <div
                ref={passwordEyeWrapperRef}
                className='signinByEmail__passwordEyeWrapper'
              >
                <VisibilityOffIcon className='signinByEmail__passwordEyeClose' />
                <VisibilityIcon className='signinByEmail__passwordEyeOpen' />
              </div>

              <input
                type={passwordVisible ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder='Password'
                required
                onFocus={() => setError('')}
                className='signinByEmail__input'
              />
            </div>
          </div>

          <div className='signinByEmail__authButtonWrapper'>
            <AuthButton signin />
          </div>
        </div>
      </form>

      <div className='signinByEmail__section3'>
        <div className='signinByEmail__forgotpasswordWrapper'>
          <ForgotpasswordLink />
        </div>

        <div className='signinByEmail__accountWrapper'>
          <DontHaveAnAccount />
        </div>
      </div>
    </div>
  )
}
