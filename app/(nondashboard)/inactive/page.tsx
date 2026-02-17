'use client'
import { useState } from 'react'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db, auth } from '@/lib/firebase-services/firebaseConfig'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

// Define the interface for reports
interface IReports {
  uid: string
  email: string | null
  username: string | null
  message: string
  createdAt: any
  resolved: boolean
}

export default function InactivePage() {
  const router = useRouter()
  const { user, username, userType } = useAuth()
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  
  const email:any = user?.email
  console.log(user)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return alert('Please describe your issue.')
    if (!user || !user.uid) return alert('User information is missing.')
    
    setLoading(true)
    
    const userReports: IReports = {
      uid: user.uid,
      email,
      username,
      message,
      createdAt: serverTimestamp(),
      resolved: false
    }
    
    try {
      await addDoc(collection(db, 'userReports'), userReports)
      setSubmitted(true)
      document.cookie = "reported=true; path=/; max-age=300" // valid for 5 minutes
      
      setTimeout(() => {
        if (userType === 'admin') {
          router.replace('/signin/admin')
        } else {
          router.replace('/signin/email')
        }
      }, 2000) // Increased delay to let user see the success message
    } catch (err) {
      console.error(err)
      alert('Failed to send report.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignOut = async () => {
    try {
      await auth.signOut()
      router.push('/signin/email')
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  return (
    <div className="w-full min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="bg-white shadow-lg rounded-md max-w-xl w-full p-8 space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-red-600 mb-2">
            Account Deactivated
          </h2>
          <p className="text-gray-600">
            Your account has been temporarily deactivated. Please contact the admin to reactivate your account by submitting a request below.
          </p>
        </div>

        {submitted ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="text-green-600 font-semibold">
              Request Submitted Successfully!
            </div>
            <p className="text-gray-600 text-sm">
              We have received your reactivation request. Our admin team will review it and get back to you shortly.
            </p>
            <button
              onClick={handleSignOut}
              className="mt-4 px-4 py-2 text-blue-600 border border-blue-600 rounded hover:bg-blue-50 transition-colors"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Username
              </label>
              <input
                type="text"
                className="w-full border border-gray-300 rounded-md px-3 py-2 bg-gray-50"
                defaultValue={username ?? 'N/A'}
                readOnly
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                className="w-full border border-gray-300 rounded-md px-3 py-2 bg-gray-50"
                defaultValue={email ?? 'N/A'}
                readOnly
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reason for Reactivation Request <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Please explain why you would like your account to be reactivated..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                type="submit"
                disabled={loading || !message.trim()}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Submitting...' : 'Submit Request'}
              </button>
              
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                Sign Out
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

// 'use client'
//
// import { useState } from 'react'
// import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
// import { db } from '@/lib/firebaseConfig'
// import { useAuth } from '@/context/AuthContext'
// import { useRouter } from 'next/navigation'
//
// export default function InactivePage() {
//
//   const router = useRouter();
//   const { user, username, userType } = useAuth()
//   // const [email, setEmail] = useState(user?.email || '')
//   // const [username, setUsername] = useState(user?.displayName || '')
//   const [message, setMessage] = useState('')
//   const [loading, setLoading] = useState(false)
//   const [submitted, setSubmitted] = useState(false)
//
//   const email = user?.email;
//   console.log(user)
//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault()
//
//     if (!message.trim()) return alert('Please describe your issue.')
//     if (!user || !user.uid) return alert('User information is missing.')
//
//     setLoading(true)
//
//     const userReports: IReports = {
//       uid: user.uid,
//       email,
//       username,
//       message,
//       createdAt: serverTimestamp(),
//       resolved: false
//     }
//     try {
//       await addDoc(collection(db, 'userReports'), userReports)
//
//       setSubmitted(true)
//       document.cookie = "reported=true; path=/; max-age=300"; // valid for 5 minute
//       setTimeout(() => {
//         if (userType === 'admin') {
//           router.replace('/signin/admin')
//         } else {
//           router.replace('/signin/email')
//         }
//       }, 500)
//     } catch (err) {
//       console.error(err)
//       alert('Failed to send report.')
//     } finally {
//       setLoading(false)
//     }
//   }
//   return (
//     <div className="w-full min-h-screen flex items-center justify-center bg-gray-100 px-4">
//       <div className="bg-white shadow-lg rounded-md max-w-xl w-full p-8 space-y-6">
//         <h2 className="text-2xl font-bold text-center text-red-600">
//           Your account has been deactivated
//         </h2>
//         <p className="text-center text-gray-600">
//           Kindly contact the admin to activate your account by submitting a request below.
//         </p>
//
//         {submitted ? (
//           <div className="text-green-600 font-semibold text-center">
//             ✅ Report submitted. We’ll get back to you shortly.
//           </div>
//         ) : (
//           <form onSubmit={handleSubmit} className="space-y-4">
//             <div>
//               <label className="block text-sm font-medium">Username</label>
//               <input
//                 type="text"
//                 className="w-full border rounded px-3 py-2"
//                 defaultValue={username ?? ''}
//                 readOnly
//                 required
//               />
//             </div>
//
//             <div>
//               <label className="block text-sm font-medium">Email</label>
//               <input
//                 type="email"
//                 className="w-full border rounded px-3 py-2"
//                 defaultValue={email ?? ''}
//                 readOnly
//                 required
//               />
//             </div>
//
//             <div>
//               <label className="block text-sm font-medium">Report</label>
//               <textarea
//                 rows={4}
//                 className="w-full border rounded px-3 py-2"
//                 placeholder="Describe the issue with your account..."
//                 value={message}
//                 onChange={(e) => setMessage(e.target.value)}
//                 required
//               />
//             </div>
//
//             <button
//               type="submit"
//               disabled={loading}
//               className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50"
//             >
//               {loading ? 'Submitting...' : 'Submit Request'}
//             </button>
//           </form>
//         )}
//       </div>
//     </div>
//   )
// }
