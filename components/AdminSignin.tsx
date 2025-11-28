'use client'
import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AuthButton } from '@/components/ui/button'
import { auth } from '@/lib/firebase-services/firebaseConfig'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { ForgotpasswordLink } from '@/components/ui/links'
import DontHaveAnAccount from '@/components/DontHaveAnAccount'
import {resetFormFields} from '@/lib/utils'
import GoogleLogin from '@/components/ui/googleLogin'
import { Label } from '@/components/ui/label'
import { FormErrorMsg, PasswordInput } from "@/components/ui/form";
import { setSession } from "@/actions/setSession";
import { setUserCookies } from '@/actions/setUserCookies'
import Loading from './Loading'
import { getData } from '@/lib/firebase-services/users'
// import { getCurrentUser } from '@/actions/user'
import { IUser } from '@/types/user'

export default function AdminSignin() {
  const [email, setEmail] = useState('')
  const [currentUsers, setCurrentUsers] = useState<IUser[]>([]);
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const router = useRouter()

  console.log(currentUsers)
  const signinErrRef = useRef<any>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = currentUsers?.find((u) => u.email === email);

      if (!user) {
        setError('Invalid User');
        setLoading(false);
        return;
      }

      const userType = user.publicMetadata?.userType;

      if (!userType) {
        setError('Invalid credential.');
        setLoading(false);
        console.error('User role is missing:', user);
        return;
      }

      // Sign in with Firebase
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const token = await userCredential.user.getIdToken();

      // Set session on the server
      const res = await setSession(token);

      if (!res?.success) {
        setError('Failed to set session on server.');
        console.log('Failed to set session on server.');
        return;
      }

      // Set cookies with correct userType
      await setUserCookies({
        token,
        userType,
        emailVerified: userCredential.user.emailVerified,
        isActive: user?.isActive || false,
        hasSignedIn: true
      });

      // Reset form
      resetFormFields({ setEmail, setPassword });
      setError('');

      if (userType === 'admin') {
        router.push('/admin/dashboard');
      } else {
        await auth.signOut();
        router.push('/signin/email');
      }

    } catch (err: any) {
      console.error('Error signing in:', err);
      if (err.code === 'auth/wrong-password') {
        setError('Incorrect password.');
      } else if (err.code === 'auth/user-not-found') {
        setError('No user found with this email.');
      } else {
        setError('Something went wrong. Try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    async function fetchUsers() {
      try {
        const users: any = await getData('users');
        setCurrentUsers(users);
      } catch (err) {
        console.error('Failed to fetch users:', err);
      }
    }

    fetchUsers();
  }, []);
  //

  if (loading) {
    return <Loading />
  };
  return (
    <div className='mobileS:w-full mobileS:h-full mobileS:p-5 mobileS:bg-customgreys-secondarybg mobileS:flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap text-[0.8rem]'>

      <div className="w-full  max-h-[100px]">
        <FormErrorMsg error={error} ref={signinErrRef} />
      </div>
      <div className='mobileS:w-full mobileS:p-0 mobileS:bg-inherit flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap mobileS:relative mobileS:gap-5'>

        <div className='w-full h-[55px] bg-inherit p-0 flex flex-col flex-nowrap justify-between items-center'>
          <h1 className='w-full h-[30px] flex justify-center items-center text-[0.9rem]'>Sign in to techLinage</h1>
          <p className='w-full h-[20px] flex justify-center items-center text-[0.8rem]'>
            Welcome back! please sign in to continue
          </p>
        </div>
        <div className='w-full h-full flex justify-center items-center gap-5'>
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
        <div className='w-full h-[200px] min-h-[200px] max-h-[300px] p-1 flex flex-col flex-nowrap justify-around items-center gap-5'>
          <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
            <Label htmlFor='email' className='text-[0.8rem]'>
              {' '}
              Email address
            </Label>
            <input
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder='Email'
              required
              className='w-full h-[30px] p-[5px] rounded-md bg-customgreys-primarybg border-none text-white-50 text-[0.8rem] outline-none'
              onFocus={() => setError('')} // Clear error on focus
            />
          </div>

          <div className='w-full h-[55px] pb-0  border-black flex flex-col justify-between items-start'>
            <Label htmlFor='password' className='text-[0.8rem]'>
              Password
            </Label>
            <PasswordInput
              password={password}
              setPassword={setPassword}
              setError={setError}
            />
          </div>

          <div className='w-full h-[35px] rounded-md'>
            <AuthButton signin className='bg-primary-700 text-white-100 hover:bg-primary-600 !shadow-none' />
          </div>
        </div>
      </form>

      <div className='w-full h-[50px] p-1 flex justify-center flex-col flex-nowrap gap-2'>
        <div className="h-[30px] w-[140px] text-primary-750 hover:text-primary-600 ml-auto">
          <ForgotpasswordLink />
        </div>

        <div className="h-[30px] w-full text-[1rem] hover:text-primary-50 flex justify-center items-center ">
          <DontHaveAnAccount admin />
        </div>
      </div>
    </div>
  )
}

