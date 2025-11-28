'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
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
import { getData } from '@/lib/firebase-services/users';
import Loading from './Loading';
import { setCookie } from 'cookies-next';
import { IUser } from '@/types/user'
import { useCheckoutNavigation } from '@/hooks/useCheckoutNavigation'

export default function SignIn() {
  const params = useSearchParams()
  const verified = params.get('verified') === 'true'
  const { navigateToStep } = useCheckoutNavigation();
  
  // Check if we're in checkout flow
  const isInCheckout = params.get('step') !== null;

  const [email, setEmail] = useState('')
  const [users, setUsers] = useState<IUser[]>([]);
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showVerifiedMsg, setShowVerifiedMsg] = useState(false)

  const router = useRouter()
  const signinErrRef = useRef<any>(null)

  // Show verification success message on mount
  useEffect(() => {
    if (verified) {
      setShowVerifiedMsg(true)
      setTimeout(() => setShowVerifiedMsg(false), 5000) // auto-hide
    }
  }, [verified])

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError('');
  setLoading(true);

  try {
    const user = users?.find((u) => u.email === email);
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    await firebaseUser.reload();

    if (!firebaseUser.emailVerified) {
      setError('Please verify your email before logging in.');
      await auth.signOut();

      if (typeof window !== 'undefined') {
        localStorage.setItem("emailForVerification", email);
      }

      // ✅ Safe navigation with validation
      if (isInCheckout) {
        const courseId = params.get('id');
        if (courseId && courseId.trim() !== '') {
          router.push(`/emailverify?checkout=true&step=1&id=${courseId}`);
        } else {
          console.error("Missing courseId in checkout context");
          router.push('/emailverify');
        }
      } else {
        router.push('/emailverify');
      }
      return;
    }

    const token = await firebaseUser.getIdToken(true);
    const res = await setSession(token);
    
    if (!res?.success) {
      setError('Internal server error. Try again.');
      return;
    }

    document.cookie = `emailVerified=true; path=/`;
    resetFormFields({ setEmail, setPassword });
    setError('');

    // ✅ Safe navigation logic
    if (isInCheckout) {
      // Validate we have the necessary hook
      if (typeof navigateToStep === 'function') {
        navigateToStep(2);
      } else {
        console.error("navigateToStep not available, falling back to manual navigation");
        const courseId = params.get('id');
        if (courseId && courseId.trim() !== '') {
          router.push(`/checkout?step=2&id=${courseId}&showSignUp=true`);
        } else {
          router.push('/search');
        }
      }
    } else {
      // Regular signin flow
      if (user?.publicMetadata?.userType === 'admin') {
        await auth.signOut();
        router.push('/signin/email');
      } else if (user?.publicMetadata?.userType === 'instructor') {
        router.push('/instructor/dashboard');
      } else {
        router.push('/student/dashboard');
      }
    }

  } catch (err: any) {
    console.error('Error signing in:', err);
    // ... your existing error handling
  } finally {
    setLoading(false);
  }
};
  // const handleSubmit = async (e: React.FormEvent) => {
  //   e.preventDefault();
  //   setError('');
  //   setLoading(true);
  //
  //   try {
  //     const user = users?.find((u) => u.email === email);
  //
  //     const userCredential = await signInWithEmailAndPassword(auth, email, password);
  //     const firebaseUser = userCredential.user;
  //
  //     // ✅ Refresh user to get latest emailVerified status
  //     await firebaseUser.reload();
  //
  //     if (!firebaseUser.emailVerified) {
  //       setError('Please verify your email before logging in.');
  //       await auth.signOut();
  //
  //       // Store email for verification page
  //       if (typeof window !== 'undefined') {
  //         localStorage.setItem("emailForVerification", email);
  //       }
  //
  //       // Handle navigation based on context
  //       if (isInCheckout) {
  //         const courseId = params.get('id');
  //         router.push(`/emailverify?checkout=true&step=1&id=${courseId}`);
  //       } else {
  //         router.push('/emailverify');
  //       }
  //       return;
  //     }
  //
  //     // 🔄 Force refresh ID token
  //     const token = await firebaseUser.getIdToken(true);
  //
  //     // ✅ Sync session
  //     const res = await setSession(token);
  //     if (!res?.success) {
  //       setError('Internal server error. Try again.');
  //       return;
  //     }
  //
  //     // 🍪 Set additional cookie flags
  //     document.cookie = `emailVerified=true; path=/`;
  //
  //     resetFormFields({ setEmail, setPassword });
  //     setError('');
  //
  //     // 🎯 Handle navigation based on context
  //     if (isInCheckout) {
  //       // In checkout flow - go to payment step
  //       navigateToStep(2);
  //     } else {
  //       // Regular signin flow - redirect based on role
  //       if (user?.publicMetadata?.userType === 'admin') {
  //         await auth.signOut(); // Optional: force manual login again
  //         router.push('/signin/email');
  //       } else if (user?.publicMetadata?.userType === 'instructor') {
  //         router.push('/instructor/dashboard');
  //       } else {
  //         router.push('/student/dashboard');
  //       }
  //     }
  //
  //   } catch (err: any) {
  //     console.error('Error signing in:', err);
  //
  //     if (err.code === 'auth/wrong-password') {
  //       setError('Incorrect password.');
  //     } else if (err.code === 'auth/user-not-found') {
  //       setError('No user found with this email.');
  //     } else {
  //       setError('Something went wrong. Try again.');
  //     }
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  useEffect(() => {
    async function fetchUsers() {
      try {
        const users: any = await getData('users');
        setUsers(users);
      } catch (err) {
        console.error('Failed to fetch users:', err);
      }
    }

    fetchUsers();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      auth.currentUser?.getIdToken(true).then((token) => {
        document.cookie = `token=${token}; path=/`;
        setCookie("hasSignedIn", "true", { path: '/' });
      });
    }, 50 * 60 * 1000); // every 50 minutes

    return () => clearInterval(interval);
  }, []);

  if (loading) return <Loading />

  return (
    <div className='mobileS:w-full mobileS:h-full mobileS:p-5 mobileS:bg-customgreys-secondarybg mobileS:flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap text-[0.8rem]'>

      {/* ✅ Success message after verification */}
      {showVerifiedMsg && (
        <div className="w-full mb-2 text-green-500 bg-green-100 p-2 rounded text-center text-sm">
          ✅ Your email has been verified. Please log in.
        </div>
      )}

      <div className="w-full max-h-[100px]">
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

        <div className=" w-[65%] h-[50px] hover:text-primary-50 flex justify-end items-center">
          <DontHaveAnAccount />
        </div>
      </div>
    </div>
  )
}
// 'use client'
//
// import React, { useEffect, useRef, useState } from 'react'
// import { useRouter, useSearchParams } from 'next/navigation'
// import { AuthButton } from '@/components/ui/button'
// import { auth } from '@/lib/firebase-services/firebaseConfig'
// import { signInWithEmailAndPassword } from 'firebase/auth'
// import { ForgotpasswordLink } from '@/components/ui/links'
// import DontHaveAnAccount from '@/components/DontHaveAnAccount'
// import {resetFormFields} from '@/lib/utils'
// import GoogleLogin from '@/components/ui/googleLogin'
// import { Label } from '@/components/ui/label'
// import { FormErrorMsg, PasswordInput } from "@/components/ui/form";
// import { setSession } from "@/actions/setSession";
// import { getData } from '@/lib/firebase-services/users';
// import Loading from './Loading';
// import { setCookie } from 'cookies-next';
// import { IUser } from '@/types/user'
//
// export default function SignIn() {
//   const params = useSearchParams()
//   const verified = params.get('verified') === 'true'
//
//   const [email, setEmail] = useState('')
//   const [users, setUsers] = useState<IUser[]>([]);
//   const [password, setPassword] = useState('')
//   const [error, setError] = useState('')
//   const [loading, setLoading] = useState(false)
//   const [showVerifiedMsg, setShowVerifiedMsg] = useState(false)
//
//   const router = useRouter()
//   const signinErrRef = useRef<any>(null)
//
//   // Show verification success message on mount
//   useEffect(() => {
//     // const
//     if (verified) {
//       setShowVerifiedMsg(true)
//       setTimeout(() => setShowVerifiedMsg(false), 5000) // auto-hide
//     }
//   }, [verified])
//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setError('');
//     setLoading(true);
//
//     try {
//       const user = users?.find((u) => u.email === email);
//
//       const userCredential = await signInWithEmailAndPassword(auth, email, password);
//       const firebaseUser = userCredential.user;
//
//       // ✅ Refresh user to get latest emailVerified status
//       await firebaseUser.reload();
//
//       if (!firebaseUser.emailVerified) {
//         setError('Please verify your email before logging in.');
//         await auth.signOut();
//
//         // Optionally store email in localStorage to prefill verification page
//         localStorage.setItem("emailForVerification", email);
//
//         router.push('/emailverify');
//         return;
//       }
//
//       // 🔄 Force refresh ID token
//       const token = await firebaseUser.getIdToken(true);
//
//       // ✅ Sync session
//       const res = await setSession(token);
//       if (!res?.success) {
//         setError('Internal server error. Try again.');
//         return;
//       }
//
//       // 🍪 Set additional cookie flags
//       document.cookie = `emailVerified=true; path=/`;
//
//       resetFormFields({ setEmail, setPassword });
//       setError('');
//
//       // 🎯 Redirect based on role
//       if (user?.publicMetadata?.userType === 'admin') {
//         await auth.signOut(); // Optional: force manual login again
//         router.push('/signin/email');
//       } else if (user?.publicMetadata?.userType === 'instructor') {
//         router.push('/instructor/dashboard');
//       } else {
//         router.push('/student/dashboard');
//       }
//
//     } catch (err: any) {
//       console.error('Error signing in:', err);
//
//       if (err.code === 'auth/wrong-password') {
//         setError('Incorrect password.');
//       } else if (err.code === 'auth/user-not-found') {
//         setError('No user found with this email.');
//       } else {
//         setError('Something went wrong. Try again.');
//       }
//     } finally {
//       setLoading(false);
//     }
//   };
//
//
//   useEffect(() => {
//     async function fetchUsers() {
//       try {
//         const users: any = await getData('users');
//         setUsers(users);
//       } catch (err) {
//         console.error('Failed to fetch users:', err);
//       }
//     }
//
//     fetchUsers();
//   }, []);
//
//   setInterval(() => {
//     auth.currentUser?.getIdToken(true).then((token) => {
//       document.cookie = `token=${token}; path=/`;
//       setCookie("hasSignedIn", "true", { path: '/' });
//     });
//   }, 50 * 60 * 1000); // every 50 minutes
//
//   if (loading) return <Loading />
//
//   return (
//     <div className='mobileS:w-full mobileS:h-full mobileS:p-5 mobileS:bg-customgreys-secondarybg mobileS:flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap text-[0.8rem]'>
//
//       {/* ✅ Success message after verification */}
//       {showVerifiedMsg && (
//         <div className="w-full mb-2 text-green-500 bg-green-100 p-2 rounded text-center text-sm">
//           ✅ Your email has been verified. Please log in.
//         </div>
//       )}
//
//       <div className="w-full max-h-[100px]">
//         <FormErrorMsg error={error} ref={signinErrRef} />
//       </div>
//       <div className='mobileS:w-full mobileS:p-0 mobileS:bg-inherit flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap mobileS:relative mobileS:gap-5'>
//
//         <div className='w-full h-[55px] bg-inherit p-0 flex flex-col flex-nowrap justify-between items-center'>
//           <h1 className='w-full h-[30px] flex justify-center items-center text-[0.9rem]'>Sign in to techLinage</h1>
//           <p className='w-full h-[20px] flex justify-center items-center text-[0.8rem]'>
//             Welcome back! please sign in to continue
//           </p>
//         </div>
//         <div className='w-full h-full flex justify-center items-center gap-5'>
//           <GoogleLogin />
//         </div>
//         <div className='w-full h-[10px] mt-[10px] flex justify-between items-end flex-row flex-nowrap relative'>
//           <span className='w-1/2 h-px bg-[#f0f0f0]'></span>
//           or
//           <span className='w-1/2 h-px bg-[#f0f0f0]'></span>
//         </div>
//       </div>
//
//       <form
//         className='w-full h-[230px] bg-inherit flex justify-around items-center flex-col flex-nowrap text-[0.8rem] bg-blue;'
//         onSubmit={handleSubmit}
//       >
//         <div className='w-full h-[200px] min-h-[200px] max-h-[300px] p-1 flex flex-col flex-nowrap justify-around items-center gap-5'>
//           <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
//             <Label htmlFor='email' className='text-[0.8rem]'>
//               {' '}
//               Email address
//             </Label>
//             <input
//               type='email'
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               placeholder='Email'
//               required
//               className='w-full h-[30px] p-[5px] rounded-md bg-customgreys-primarybg border-none text-white-50 text-[0.8rem] outline-none'
//               onFocus={() => setError('')} // Clear error on focus
//             />
//           </div>
//
//           <div className='w-full h-[55px] pb-0  border-black flex flex-col justify-between items-start'>
//             <Label htmlFor='password' className='text-[0.8rem]'>
//               Password
//             </Label>
//             <PasswordInput
//               password={password}
//               setPassword={setPassword}
//               setError={setError}
//             />
//           </div>
//
//           <div className='w-full h-[35px] rounded-md'>
//             <AuthButton signin className='bg-primary-700 text-white-100 hover:bg-primary-600 !shadow-none' />
//           </div>
//         </div>
//       </form>
//
//       <div className='w-full h-[50px] p-1 flex justify-center flex-col flex-nowrap gap-2'>
//         <div className="h-[30px] w-[140px] text-primary-750 hover:text-primary-600 ml-auto">
//           <ForgotpasswordLink />
//         </div>
//
//         <div className=" w-[65%] h-[50px] hover:text-primary-50 flex justify-end items-center">
//           <DontHaveAnAccount />
//         </div>
//       </div>
//     </div>
//   )
// }
//
