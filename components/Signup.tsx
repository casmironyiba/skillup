'use client'
import React, { useEffect, useRef, useState } from 'react'
import { AuthButton } from '@/components/ui/button'
import { keyDown } from '@/lib/utils'
import AlreadyHaveAnAccount from '@/components/ui/alreadyHaveAnAccount'
import { signupStudent } from '@/actions/signup'
import { resetFormFields } from '@/lib/utils'
import GoogleLogin from '@/components/ui/googleLogin'
import { Label } from '@/components/ui/label'
import { FormErrorMsg, PasswordInput } from './ui/form'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCheckoutNavigation } from '@/hooks/useCheckoutNavigation'
import { IUser } from '@/types/user'

export default function Page() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { navigateToStep } = useCheckoutNavigation();
  
  // Check if we're in checkout flow
  const isInCheckout = searchParams.get('step') !== null;
  
  const [name, setName] = useState<string | undefined>('')
  const [username, setUsername] = useState<string | undefined>('')
  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState('')
  const [comfirmPassword, setComfirmPassword] = useState('')
  const [error, setError] = useState('')

  const nameRef = useRef<any>(null)
  const usernameRef = useRef<any>(null)
  const emailRef = useRef<any>(null)
  const passwordRef = useRef<any>(null)
  const signupErrRef = useRef<any>(null)

  const nameKeyDown = keyDown(usernameRef)
  const usernameKeyDown = keyDown(emailRef)
  const emailKeyDown = keyDown(passwordRef)

  const handleSubmit = async (event: React.FormEvent) => {
  event.preventDefault();
  setError('');

  try {
    if (password !== comfirmPassword) {
      setError('Password does not match');
      return;
    }

    const response = await signupStudent({
      name,
      username,
      email,
      password,
    } as IUser);

    if (response.success) {
      resetFormFields({
        setName,
        setUsername,
        setEmail,
        setPassword,
        setComfirmPassword,
      });

      // ✅ Safe navigation logic with validation
      if (isInCheckout) {
        const courseId = searchParams.get('id');
        if (courseId && courseId.trim() !== '') {
          router.push(`/emailverify?checkout=true&step=1&id=${courseId}`);
        } else {
          console.error("Missing courseId in checkout context");
          router.push('/emailverify');
        }
      } else {
        router.push('/emailverify');
      }
    } else {
      setError(response.message || 'Signup failed.');
    }
  } catch (error: any) {
    setError('Unexpected error occurred. Please try again.');
    console.error(error);
  }
};
  // const handleSubmit = async (event: React.FormEvent) => {
  //   event.preventDefault();
  //   setError('');
  //
  //   try {
  //     if (password !== comfirmPassword) {
  //       setError('Password does not match');
  //       return;
  //     }
  //
  //     // Call the server action to sign up
  //     const response = await signupStudent({
  //       name,
  //       username,
  //       email,
  //       password,
  //     } as IUser);
  //
  //     if (response.success) {
  //       // ✅ Clear form
  //       resetFormFields({
  //         setName,
  //         setUsername,
  //         setEmail,
  //         setPassword,
  //         setComfirmPassword,
  //       });
  //
  //       // Handle navigation based on context
  //       if (isInCheckout) {
  //         // In checkout flow - redirect to email verification with checkout context
  //         const courseId = searchParams.get('id');
  //         router.push(`/emailverify?checkout=true&step=1&id=${courseId}`);
  //       } else {
  //         // Regular signup flow
  //         router.push('/emailverify');
  //       }
  //     } else {
  //       setError(response.message || 'Signup failed.');
  //     }
  //   } catch (error: any) {
  //     setError('Unexpected error occurred. Please try again.');
  //     console.error(error);
  //   }
  // };

  useEffect(() => {
    nameRef.current?.focus()
  }, [])

  return (
    <div className='w-full h-full mobileS:p-5 mobileS:bg-customgreys-secondarybg mobileS:flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap text-[0.8rem]'>

      <div className='w-full max-h-[100px]'>
        <FormErrorMsg error={error} ref={signupErrRef} />
      </div>

      <div className='mobileS:w-full mobileS:p-0 mobileS:bg-inherit flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap mobileS:relative mobileS:gap-5'>

        <div className='w-full h-[55px] bg-inherit p-0 flex flex-col flex-nowrap justify-between items-center'>
          <h1 className='w-full h-[30px] flex justify-center items-center text-[0.9rem]'>Create your account</h1>
          <p className='w-full h-[20px] flex justify-center items-center text-[0.8rem]'>
            Welcome! Please in the details to get started.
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
        className='w-full h-[400px] p-2 text-[0.8rem] bg-light;'
        onSubmit={handleSubmit}
      >

        <div className='w-full h-[400px] p-1 flex flex-col flex-nowrap justify-between items-center'>

          <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
            <Label htmlFor='name' className='text-[0.8rem]'>
              Name
            </Label>
            <input
              className='w-[100%] h-[30px] p-[5px] rounded-sm bg-customgreys-primarybg border-none text-white-50 text-[0.8rem] outline-none'
              type='text'
              value={name}
              onChange={(e) => setName(e.target.value)}
              ref={nameRef}
              onKeyDown={nameKeyDown}
              placeholder='Enter your name'
              required
            />
          </div>

          <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
            <Label htmlFor='name' className='text-[0.8rem]'>
              Username
            </Label>
            <input
              className='w-[100%] h-[30px] p-[5px] rounded-sm bg-customgreys-primarybg border-none text-white-50 text-[0.8rem] outline-none'
              type='text'
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              ref={usernameRef}
              onKeyDown={usernameKeyDown}
              placeholder='Enter your username'
              required
            />
          </div>

          <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
            <Label htmlFor='name' className='text-[0.8rem]'>
              Email address
            </Label>
            <input
              id='email'
              className='w-[100%] h-[30px] p-[5px]  rounded-sm bg-customgreys-primarybg border-none text-white-50 text-[0.8rem] outline-none'
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              ref={emailRef}
              onKeyDown={emailKeyDown}
              placeholder='Enter your email'
              required
            />
          </div>

          <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
            <Label htmlFor='name' className='text-[0.8rem]'>
              Password
            </Label>
            <PasswordInput
              password={password}
              setPassword={setPassword}
              setError={setError}
            />
          </div>

          <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
            <Label htmlFor='comfirmpassword' className='text-[0.8rem]'>
              Comfirm password
            </Label>
            <PasswordInput
              password={comfirmPassword}
              setPassword={setComfirmPassword}
              setError={setError}
            />
          </div>
          <div className='w-[100%] h-[35px]'>
            <AuthButton signup />
          </div>
        </div>
      </form >

      <div className='w-[100%] h-[50px] p-1'>
        <div className='w-[100%] h-[100%] p-0 flex justify-center items-center text-primary-50 center'>
          <AlreadyHaveAnAccount />
        </div>
      </div>
    </div >
  )
}
// 'use client'
// import React, { useEffect, useRef, useState } from 'react'
// import { AuthButton } from '@/components/ui/button'
// import { keyDown } from '@/lib/utils'
// import AlreadyHaveAnAccount from '@/components/ui/alreadyHaveAnAccount'
// import { signupStudent } from '@/actions/signup'
// import { resetFormFields } from '@/lib/utils'
// import GoogleLogin from '@/components/ui/googleLogin'
// import { Label } from '@/components/ui/label'
// import { FormErrorMsg, PasswordInput } from './ui/form'
// import { useRouter } from 'next/navigation'
// // import { setUserCookies } from '@/actions/setUserCookies'
// import { IUser } from '@/types/user'
//
// export default function Page() {
//   const router = useRouter();
//   const [name, setName] = useState<string | undefined>('')
//   const [username, setUsername] = useState<string | undefined>('')
//   const [email, setEmail] = useState<string>('')
//   const [password, setPassword] = useState('')
//   const [comfirmPassword, setComfirmPassword] = useState('')
//   const [error, setError] = useState('')
//
//   const nameRef = useRef<any>(null)
//   const usernameRef = useRef<any>(null)
//   const emailRef = useRef<any>(null)
//   const passwordRef = useRef<any>(null)
//   const signupErrRef = useRef<any>(null)
//
//   const nameKeyDown = keyDown(usernameRef)
//   const usernameKeyDown = keyDown(emailRef)
//   const emailKeyDown = keyDown(passwordRef)
//
//   const handleSubmit = async (event: React.FormEvent) => {
//   event.preventDefault();
//   setError('');
//
//   try {
//     if (password !== comfirmPassword) {
//       setError('Password does not match');
//       return;
//     }
//
//     // Call the server action to sign up
//     const response = await signupStudent({
//       name,
//       username,
//       email,
//       password,
//     } as IUser);
//
//     // console.log(response);
//
//     if (
//       response.success 
//       //typeof response.emailVerified === 'boolean'
//     ) {
//       // ✅ Clear form
//       resetFormFields({
//         setName,
//         setUsername,
//         setEmail,
//         setPassword,
//         setComfirmPassword,
//       });
//
//       // 🚫 DO NOT log user in yet
//       // ❌ No cookies or token should be set here
//       // ✅ Instead redirect to email verification page
//       router.push('/emailverify');
//     } else {
//       setError(response.message || 'Signup failed.');
//     }
//   } catch (error: any) {
//     setError('Unexpected error occurred. Please try again.');
//     console.error(error);
//   }
// };
//
//
//   useEffect(() => {
//     nameRef.current?.focus()
//   }, [])
//
//
//   return (
//     <div className='w-full h-full mobileS:p-5 mobileS:bg-customgreys-secondarybg mobileS:flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap text-[0.8rem]'>
//
//       <div className='w-full max-h-[100px]'>
//         <FormErrorMsg error={error} ref={signupErrRef} />
//       </div>
//
//       <div className='mobileS:w-full mobileS:p-0 mobileS:bg-inherit flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap mobileS:relative mobileS:gap-5'>
//
//         <div className='w-full h-[55px] bg-inherit p-0 flex flex-col flex-nowrap justify-between items-center'>
//           <h1 className='w-full h-[30px] flex justify-center items-center text-[0.9rem]'>Create your account</h1>
//           <p className='w-full h-[20px] flex justify-center items-center text-[0.8rem]'>
//             Welcome! Please in the details to get started.
//           </p>
//         </div>
//
//         <div className='w-full h-full flex justify-center items-center'>
//           <GoogleLogin />
//         </div>
//
//         <div className='w-full h-[10px] mt-[10px] flex justify-between items-end flex-row flex-nowrap relative'>
//           <span className='w-1/2 h-px bg-[#f0f0f0]'></span>
//           or
//           <span className='w-1/2 h-px bg-[#f0f0f0]'></span>
//         </div>
//       </div>
//
//       <form
//         className='w-full h-[400px] p-2 text-[0.8rem] bg-light;'
//         onSubmit={handleSubmit}
//       >
//
//         <div className='w-full h-[400px] p-1 flex flex-col flex-nowrap justify-between items-center'>
//
//           <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
//             <Label htmlFor='name' className='text-[0.8rem]'>
//               Name
//             </Label>
//             <input
//               className='w-[100%] h-[30px] p-[5px] rounded-sm bg-customgreys-primarybg border-none text-white-50 text-[0.8rem] outline-none'
//               type='text'
//               value={name}
//               onChange={(e) => setName(e.target.value)}
//               ref={nameRef}
//               onKeyDown={nameKeyDown}
//               placeholder='Enter your name'
//               required
//             />
//           </div>
//
//           <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
//             <Label htmlFor='name' className='text-[0.8rem]'>
//               Username
//             </Label>
//             <input
//               className='w-[100%] h-[30px] p-[5px] rounded-sm bg-customgreys-primarybg border-none text-white-50 text-[0.8rem] outline-none'
//               type='text'
//               value={username}
//               onChange={(e) => setUsername(e.target.value)}
//               ref={usernameRef}
//               onKeyDown={usernameKeyDown}
//               placeholder='Enter your username'
//               required
//             />
//           </div>
//
//           <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
//             <Label htmlFor='name' className='text-[0.8rem]'>
//               Email address
//             </Label>
//             <input
//               id='email'
//               className='w-[100%] h-[30px] p-[5px]  rounded-sm bg-customgreys-primarybg border-none text-white-50 text-[0.8rem] outline-none'
//               type='email'
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               ref={emailRef}
//               onKeyDown={emailKeyDown}
//               placeholder='Enter your email'
//               required
//             />
//           </div>
//
//           <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
//             <Label htmlFor='name' className='text-[0.8rem]'>
//               Password
//             </Label>
//             <PasswordInput
//               password={password}
//               setPassword={setPassword}
//               setError={setError}
//
//             />
//           </div>
//
//           <div className='w-full h-[55px] p-0 flex justify-between items-start flex-col flex-nowrap'>
//             <Label htmlFor='comfirmpassword' className='text-[0.8rem]'>
//               Comfirm password
//             </Label>
//             <PasswordInput
//               password={comfirmPassword}
//               setPassword={setComfirmPassword}
//               setError={setError}
//
//             />
//           </div>
//           <div className='w-[100%] h-[35px]'>
//             <AuthButton signup />
//           </div>
//         </div>
//       </form >
//
//       <div className='w-[100%] h-[50px] p-1'>
//         <div className='w-[100%] h-[100%] p-0 flex justify-center items-center text-primary-50 center'>
//           <AlreadyHaveAnAccount />
//         </div>
//       </div>
//     </div >
//
//   )
// }
