// app/emailverify/page.tsx
'use client';
import { useState, useEffect } from 'react';
import { sendEmailVerification, User } from 'firebase/auth';
import { auth } from '@/lib/firebase-services/firebaseConfig';
import { useAuth } from '@/context/AuthContext'; // Update path as needed

export default function EmailVerifyPage() {
  const { user, loading } = useAuth();
  const [emailSent, setEmailSent] = useState(false);
  const [error, setError] = useState<string>('');
  const [checking, setChecking] = useState(false);

  // Visual feedback for auto-checking
  useEffect(() => {
    if (!user) return;

    console.log('EmailVerify - Component mounted for user:', user.email);
    
    // Listen for verification status changes
    const checkInterval = setInterval(async () => {
      try {
        await (user as User).reload();
        if ((user as User).emailVerified) {
          console.log('EmailVerify - Email verified detected, AuthProvider will handle redirect');
          clearInterval(checkInterval);
        }
      } catch (error) {
        console.error('EmailVerify - Error in verification check:', error);
      }
    }, 3000);

    return () => clearInterval(checkInterval);
  }, [user]);

  const handleResend = async () => {
    if (!user || (user as User).emailVerified) return;
    
    try {
      setError('');
      await sendEmailVerification(user as User);
      setEmailSent(true);
      console.log('EmailVerify - Verification email sent');
      
      // Reset the "email sent" status after 30 seconds
      setTimeout(() => setEmailSent(false), 30000);
    } catch (error: any) {
      console.error('EmailVerify - Error sending verification email:', error);
      setError(error.message || 'Failed to send verification email');
    }
  };

  const handleCheckVerification = async () => {
    if (!user) return;
    
    try {
      setError('');
      setChecking(true);
      
      console.log('EmailVerify - Manual verification check started');
      await (user as User).reload();
      
      if ((user as User).emailVerified) {
        console.log('EmailVerify - Manual check: Email verified, AuthProvider will redirect');
        // AuthProvider's auto-check will handle the redirect
      } else {
        setChecking(false);
        alert('Email not yet verified. Please check your email and click the verification link.');
      }
    } catch (error: any) {
      console.error('EmailVerify - Error checking verification:', error);
      setError('Error checking verification status');
      setChecking(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await auth.signOut();
      // AuthProvider will handle the redirect to signin
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  // AuthProvider handles loading states and redirects
  if (loading || !user) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mb-4"></div>
          <p className="text-white">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center">
      <div className="w-full max-w-[400px] h-[450px] p-5 text-white flex flex-col text-sm sm:text-base border border-solid bg-customgreys-secondarybg">
        <div className="mb-4 w-full text-center">
          <h2 className="text-xl font-semibold mb-2">Verify Your Email</h2>
          <p className="text-sm opacity-80">You must verify your email to continue</p>
        </div>
        
        <div className="flex-1 flex flex-col justify-between">
          <div className="flex flex-col gap-4">
            <p className="text-center">
              A verification email was sent to your email. Please check your inbox and click the verification link.
            </p>
            
            <div className="w-full h-[50px] p-3 border-b border-gray-400 bg-transparent">
              <div className="text-center text-base">
                {user?.email}
              </div>
            </div>
            
            <div className="flex flex-col items-center gap-3">
              <button 
                onClick={handleResend} 
                disabled={emailSent}
                className={`px-6 py-2 text-white rounded transition w-full ${
                  emailSent 
                    ? 'bg-gray-600 cursor-not-allowed' 
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {emailSent ? 'Email Sent!' : 'Resend Verification Email'}
              </button>
              
              <button
                onClick={handleCheckVerification}
                disabled={checking}
                className={`px-6 py-2 text-white rounded transition w-full ${
                  checking 
                    ? 'bg-gray-600 cursor-not-allowed' 
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {checking ? 'Checking...' : 'I have verified my email'}
              </button>
            </div>
            
            {emailSent && (
              <p className="text-green-400 text-center text-sm">
                Verification email sent! Check your inbox and spam folder.
              </p>
            )}
            
            {error && (
              <p className="text-red-400 text-center text-sm">
                {error}
              </p>
            )}
            
            <div className="text-center text-xs opacity-70">
              <div className="flex items-center justify-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <p>Auto-checking verification status...</p>
              </div>
            </div>
          </div>
          
          <div className="border-t border-gray-600 pt-4 mt-4">
            <button
              onClick={handleSignOut}
              className="w-full px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition text-sm"
            >
              Sign out and use different account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


// // app/emailverify/page.tsx
// 'use client';
// import { useState } from 'react';
// import { sendEmailVerification } from 'firebase/auth';
// import { auth } from '@/lib/firebaseConfig';
// import { useAuth } from '@/context/AuthContext'
//
// export default function EmailVerifyPage() {
//   const { user, loading } = useAuth();
//   const [emailSent, setEmailSent] = useState(false);
//   const [error, setError] = useState<string>('');
//
//   const handleResend = async () => {
//     if (!user || user.emailVerified) return;
//     
//     try {
//       setError('');
//       await sendEmailVerification(user);
//       setEmailSent(true);
//       console.log('EmailVerify - Verification email sent');
//       
//       // Reset the "email sent" status after 30 seconds
//       setTimeout(() => setEmailSent(false), 30000);
//     } catch (error: any) {
//       console.error('EmailVerify - Error sending verification email:', error);
//       setError(error.message || 'Failed to send verification email');
//     }
//   };
//
//   const handleCheckVerification = async () => {
//     if (!user) return;
//     
//     try {
//       setError('');
//       await user.reload();
//       
//       if (user.emailVerified) {
//         // AuthProvider will handle the redirect automatically
//         console.log('EmailVerify - Email verified, AuthProvider will redirect');
//       } else {
//         alert('Email not yet verified. Please check your email and click the verification link.');
//       }
//     } catch (error: any) {
//       console.error('EmailVerify - Error checking verification:', error);
//       setError('Error checking verification status');
//     }
//   };
//
//   const handleSignOut = async () => {
//     try {
//       await auth.signOut();
//       // AuthProvider will handle the redirect to signin
//     } catch (error) {
//       console.error('Error signing out:', error);
//     }
//   };
//
//   // AuthProvider handles loading states and redirects
//   if (loading || !user) {
//     return (
//       <div className="w-full h-full flex items-center justify-center">
//         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
//       </div>
//     );
//   }
//
//   return (
//     <div className=" w-full h-full  flex items-center justify-center bg-gray-900">
//       <div className="w-full max-w-[400px] h-[450px] p-5 text-white flex flex-col text-sm sm:text-base border border-solid bg-customgreys-secondarybg">
//         <div className="mb-4 w-full text-center">
//           <h2 className="text-xl font-semibold mb-2">Verify Your Email</h2>
//           <p className="text-sm opacity-80">You must verify your email to continue</p>
//         </div>
//         
//         <div className="flex-1 flex flex-col justify-between">
//           <div className="flex flex-col gap-4">
//             <p className="text-center">
//               A verification email was sent to your email. Please check your inbox and click the verification link.
//             </p>
//             
//             <div className="w-full h-[50px] p-3 border-b border-gray-400 bg-transparent">
//               <div className="text-center text-base">
//                 {user?.email}
//               </div>
//             </div>
//             
//             <div className="flex flex-col items-center gap-3">
//               <button 
//                 onClick={handleResend} 
//                 disabled={emailSent}
//                 className={`px-6 py-2 text-white rounded transition w-full ${
//                   emailSent 
//                     ? 'bg-gray-600 cursor-not-allowed' 
//                     : 'bg-blue-600 hover:bg-blue-700'
//                 }`}
//               >
//                 {emailSent ? 'Email Sent!' : 'Resend Verification Email'}
//               </button>
//               
//               <button
//                 onClick={handleCheckVerification}
//                 className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition w-full"
//               >
//                 I have verified my email
//               </button>
//             </div>
//             
//             {emailSent && (
//               <p className="text-green-400 text-center text-sm">
//                 Verification email sent! Check your inbox and spam folder.
//               </p>
//             )}
//             
//             {error && (
//               <p className="text-red-400 text-center text-sm">
//                 {error}
//               </p>
//             )}
//             
//             <div className="text-center text-xs opacity-70">
//               <p>The page will automatically redirect once verified</p>
//             </div>
//           </div>
//           
//           <div className="border-t border-gray-600 pt-4 mt-4">
//             <button
//               onClick={handleSignOut}
//               className="w-full px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition text-sm"
//             >
//               Sign out and use different account
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// 'use client';
// import { useEffect, useState } from 'react';
// import { useRouter } from 'next/navigation';
// import { onAuthStateChanged, sendEmailVerification } from 'firebase/auth';
// import { auth } from '@/lib/firebaseConfig';
//
// export default function EmailVerifyPage() {
//   const router = useRouter();
//   const [loading, setLoading] = useState(true);
//   const [emailSent, setEmailSent] = useState(false);
//   const [user, setUser] = useState<any>(null);
//   const [error, setError] = useState<string>('');
//
//   useEffect(() => {
//     const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
//       console.log('Auth state changed:', currentUser); // Debug log
//       
//       if (!currentUser) {
//         console.log('No user found, redirecting to signin'); // Debug log
//         router.push('/signin/email');
//         return;
//       }
//
//       try {
//         // Refresh user data to get latest verification status
//         await currentUser.reload();
//         
//         console.log('User email verified:', currentUser.emailVerified); // Debug log
//         
//         if (currentUser.emailVerified) {
//           console.log('Email verified, redirecting to dashboard'); // Debug log
//           router.push('/student/dashboard');
//         } else {
//           console.log('Email not verified, staying on verification page'); // Debug log
//           setUser(currentUser);
//           setLoading(false);
//         }
//       } catch (error) {
//         console.error('Error reloading user:', error);
//         setError('Error checking verification status');
//         setLoading(false);
//       }
//     });
//
//     return () => unsubscribe();
//   }, [router]);
//
//   const handleResend = async () => {
//     if (!user || user.emailVerified) return;
//     
//     try {
//       setError('');
//       await sendEmailVerification(user);
//       setEmailSent(true);
//       console.log('Verification email sent'); // Debug log
//     } catch (error: any) {
//       console.error('Error sending verification email:', error);
//       setError(error.message || 'Failed to send verification email');
//     }
//   };
//
//   const handleCheckVerification = async () => {
//     if (!user) return;
//     
//     try {
//       setError('');
//       await user.reload();
//       
//       if (user.emailVerified) {
//         console.log('Email verified, redirecting to dashboard'); // Debug log
//         auth.signOut()
//         router.push('/signin/email');
//       } else {
//         alert('Email not yet verified. Please check your email and click the verification link.');
//       }
//     } catch (error: any) {
//       console.error('Error checking verification:', error);
//       setError('Error checking verification status');
//     }
//   };
//
//   if (loading) {
//     return (
//       <div className="w-full max-w-[400px] h-[350px] p-5 text-white flex flex-col items-center justify-center text-sm sm:text-base border border-solid bg-customgreys-secondarybg">
//         <p className="text-center">Checking verification status...</p>
//       </div>
//     );
//   }
//
//   if (!user) {
//     return (
//       <div className="w-full max-w-[400px] h-[350px] p-5 text-white flex flex-col items-center justify-center text-sm sm:text-base border border-solid bg-customgreys-secondarybg">
//         <p className="text-center">No user found. Redirecting...</p>
//       </div>
//     );
//   }
//
//   return (
//     <div className="w-full max-w-[400px] h-[350px] p-5 text-white flex flex-col items-center flex-start text-sm sm:text-base border border-solid bg-customgreys-secondarybg">
//       <div className="mb-1 w-full text-center">
//         <h2 className="text-xl font-semibold mb-4 text-center">Verify Your Email</h2>
//       </div>
//       
//       <div className="w-full flex flex-col items-center justify-between p-2">
//         <div className="w-full h-[150px] flex flex-col gap-4">
//           <p className='text-center text-red-500'>A verification email was sent to your email. Please check your inbox and click the verification link.</p>
//           
//           <div className="w-full h-[65px] pb-2 border-b border-gray-400">
//             <div className="w-full h-full bg-transparent text-white text-center text-base outline-none border-none flex items-center justify-center">
//               {user?.email || 'Email address'}
//             </div>
//           </div>
//           
//           <div className="flex flex-col items-center gap-4">
//             <button 
//               onClick={handleResend} 
//               disabled={emailSent}
//               className={`px-4 py-2 text-white rounded transition ${
//                 emailSent 
//                   ? 'bg-gray-600 cursor-not-allowed' 
//                   : 'bg-blue-600 hover:bg-blue-700'
//               }`}
//             >
//               {emailSent ? 'Email Sent!' : 'Resend Email'}
//             </button>
//           </div>
//         </div>
//         
//         {emailSent && (
//           <p className="text-green-600 text-center mb-2">
//             Verification email resent successfully! Check your inbox.
//           </p>
//         )}
//         
//         {error && (
//           <p className=" h-[50px] flex justify-center items-end w-full text-red-500 text-center mb-2 text-sm">
//             {error}
//           </p>
//         )}
//       </div>
//       
//       <button
//         onClick={handleCheckVerification}
//         className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition ml-auto mt-[20px]"
//       >
//         I have verified my email
//       </button>
//     </div>
//   );
// }


// 'use client';
//
// import { useEffect, useState } from 'react';
// import { useRouter } from 'next/navigation';
// import { getAuth, onAuthStateChanged, sendEmailVerification } from 'firebase/auth';
// import { auth } from '@/lib/firebaseConfig'; // 🔁 update path to your config
//
// export default function EmailVerifyPage() {
//   const router = useRouter();
//   const [loading, setLoading] = useState(true);
//   const [emailSent, setEmailSent] = useState(false);
//   const [user, setUser] = useState<any>(null);
//
//   // 🔄 Check auth state
//   useEffect(() => {
//     const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
//       if (!currentUser) {
//         router.push('/signin');
//         return;
//       }
//
//       await currentUser.reload(); // ⏎ refresh user's data
//
//       if (currentUser.emailVerified) {
//         router.push('/dashboard'); // ✅ go to dashboard or home
//       } else {
//         setUser(currentUser);
//         setLoading(false);
//       }
//     });
//
//     return () => unsubscribe();
//   }, [router]);
//
//   // 🔁 Resend verification
//   const handleResend = async () => {
//     if (user && !user.emailVerified) {
//       await sendEmailVerification(user);
//       setEmailSent(true);
//     }
//   };
//
//   if (loading) return <p className="text-center mt-10">Checking verification...</p>;
//
//   return (
//     <div className="max-w-md mx-auto mt-20 p-4 border rounded shadow">
//       <h2 className="text-xl font-semibold mb-4 text-center">Verify Your Email</h2>
//       <p className="mb-4 text-center">
//         A verification email was sent to <strong>{user?.email}</strong>. Please check your inbox.
//       </p>
//
//       {emailSent && (
//         <p className="text-green-600 text-center mb-2">Verification email resent successfully!</p>
//       )}
//
//       <div className="flex flex-col items-center gap-4">
//         <button
//           onClick={handleResend}
//           className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
//         >
//           Resend Email
//         </button>
//
//         <button
//           onClick={async () => {
//             await user?.reload();
//             if (user?.emailVerified) {
//               router.push('/dashboard');
//             } else {
//               alert('Still not verified. Please check your email again.');
//             }
//           }}
//           className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition"
//         >
//           I have Verified already
//         </button>
//       </div>
//     </div>
//   );
// }

// 'use client';
//
// import { useEffect, useState } from 'react';
// import { useRouter } from 'next/navigation';
// import { getAuth, onAuthStateChanged, sendEmailVerification } from 'firebase/auth';
// import { auth } from '@/lib/firebaseConfig'; // 🔁 update path to your config
//
// export default function EmailVerifyPage() {
//   const router = useRouter();
//   const [loading, setLoading] = useState(true);
//   const [emailSent, setEmailSent] = useState(false);
//   const [user, setUser] = useState<any>(null);
//
//   // 🔄 Check auth state
//   useEffect(() => {
//     const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
//       if (!currentUser) {
//         router.push('/signin/email');
//         return;
//       }
//
//       await currentUser.reload(); // ⏎ refresh user's data
//
//       if (currentUser.emailVerified) {
//         router.push('/student/dashboard'); // ✅ go to dashboard or home
//       } else {
//         setUser(currentUser);
//         setLoading(false);
//       }
//     });
//
//     return () => unsubscribe();
//   }, [router]);
//
//   // 🔁 Resend verification
//   const handleResend = async () => {
//     if (user && !user.emailVerified) {
//       await sendEmailVerification(user);
//       setEmailSent(true);
//     }
//   };
//
//   if (loading) return <p className="text-center mt-10">Checking verification...</p>;
//
//   return (
//     <div className="w-full max-w-[400px] h-[350px] p-5 text-white flex flex-col items-center flex-start text-sm sm:text-base border border-solid bg-customgreys-secondarybg">
//       <div className="mb-4 w-full text-center">
//         <h2 className="text-xl font-semibold mb-4 text-center">Verify Your Email</h2>
//       </div>
//       <div className="w-full flex flex-col items-center justify-between p-2">
//         <div className="w-full h-[150px] flex flex-col gap-4">
//           <p> A verification email was sent to your email. Please check your inbox.</p>
//           <div className="w-full h-[65px] pb-2 border-b border-gray-400">
//             <div className="w-full h-full bg-transparent text-white text-center text-base outline-none border-none">
//             {user?.email || 'Email address'}
//             </div>
//           </div>
//
//           <div className="flex flex-col items-center gap-4">
//             <button  onClick={handleResend} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">
//               Resend Email
//             </button>
//           </div>
//         </div>
//         {emailSent && (
//           <p className="text-green-600 text-center mb-2">Verification email resent successfully!</p>
//         )}
//
//       </div >
//
//       <button
//         onClick={async () => {
//           await user?.reload();
//           if (user?.emailVerified) {
//             await auth.signOut()
//             router.push('/signin/email');
//           } else {
//             alert('Still not verified. Please check your email again.');
//           }
//         }}
//         className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition ml-auto mt-[50px]"
//       >
//         I have Verified already
//       </button>
//     </div >
//   );
// }
//
// 'use client';
//
// import React, { useEffect, useState } from 'react';
// import { useRouter } from 'next/navigation';
// import { CircleArrowRight } from 'lucide-react';
// import AlreadyHaveAnAccount from '@/components/ui/alreadyHaveAnAccount';
// import Link from 'next/link';
// import { getAuth, onAuthStateChanged, reload, sendEmailVerification } from 'firebase/auth';
//
// export default function EmailVerify() {
//   const [currentUser, setCurrentUser] = useState<any>(null);
//   const [message, setMessage] = useState<string>('Email verification message has been sent to your email address');
//   const [sending, setSending] = useState(false);
//
//   const router = useRouter();
//
//     console.log(currentUser)
//   async function handleResendEmail(event: React.FormEvent) {
//     event.preventDefault();
//     const auth = getAuth();
//     const firebaseUser = auth.currentUser;
//     console.log(firebaseUser)
//
//     if (!firebaseUser) {
//       setMessage('No Firebase user logged in.');
//       return;
//     }
//
//     try {
//       setSending(true);
//       await sendEmailVerification(firebaseUser);
//       setMessage('Verification email sent! Check your inbox.');
//       setTimeout(() => setMessage(''), 5000);
//     } catch (error) {
//       console.error('Error sending verification email:', error);
//       setMessage('Failed to send verification email.');
//     } finally {
//       setSending(false);
//     }
//   }
//
//   useEffect(() => {
//   const auth = getAuth();
//
//   const unsubscribe = onAuthStateChanged(auth, async (user) => {
//     if (user) {
//       try {
//         await user.reload(); // ✅ Triggers refresh
//         const refreshedUser = getAuth().currentUser; // 🔁 Re-read the fresh user
//         if (refreshedUser) {
//           setCurrentUser(refreshedUser); // ✅ Should now include correct emailVerified
//         }
//       } catch (err) {
//         console.error('Failed to reload user:', err);
//       }
//     } else {
//       setCurrentUser(null);
//     }
//   });
//
//   return () => unsubscribe();
// }, []);
//
//
//   console.log(currentUser)
//
//   return (
//     <div className="w-full max-w-[400px] h-[350px] p-5 text-white flex flex-col items-center justify-around text-sm sm:text-base border border-solid bg-customgreys-secondarybg">
//       <div className="mb-4 w-full text-center">
//         <p className="text-[1.5rem] font-semibold">Email Verification</p>
//         {message && <div className="mt-2 text-sm text-green-300">{message}</div>}
//       </div>
//
//       <div className="w-full flex flex-col items-center justify-around h-1/2">
//         <form className="w-full flex flex-col gap-4" onSubmit={handleResendEmail}>
//           <div className="w-full h-[35px] pb-2 border-b border-gray-400">
//             <input
//               type="email"
//               // placeholder={currentUser?.email || 'Email address'}
//               className="w-full h-full bg-transparent text-white text-center text-base outline-none border-none"
//               value={currentUser?.email || 'Email address'}
//               readOnly
//             />
//           </div>
//
//           <button
//             type="submit"
//             className="w-full h-[35px] flex items-center justify-center gap-2 bg-blue-600 rounded-full text-white text-sm disabled:opacity-60"
//             disabled={sending}
//           >
//             {sending ? 'Sending...' : 'Resend Verification Email'}
//             <CircleArrowRight size={15} color="#fff" />
//           </button>
//         </form>
//
//         <div className="w-full h-[50px] flex items-center justify-start gap-4 text-base mt-4">
//           {currentUser?.emailVerified ? (
//             <p className="text-green-600">
//               ✅ Your account has been verified successfully.{' '}
//               <Link href="/signin/eamil" className="underline text-blue-600 hover:text-blue-800">
//                 Click here to sign in.
//               </Link>
//             </p>
//           ) : (
//             <p className='w-full text-red-500 text-center'>Please check your email for verification</p>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }
//
//
