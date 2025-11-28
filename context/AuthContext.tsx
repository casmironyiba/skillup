'use client'
import { createContext, useContext, useEffect, useState, useRef } from 'react'
import { onAuthStateChanged, User } from 'firebase/auth'
import { useRouter, usePathname } from 'next/navigation'
import { auth, db } from '@/lib/firebase-services/firebaseConfig'
import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore'
import { IAdminUser, IInstructorUser, IStudentUser, IUser } from '@/types/user'
// import { IUser } from '@/types/user'

interface AuthContextType {
  // Separate Firebase User from custom user data
  firebaseUser: User | null
  userData: IStudentUser|IInstructorUser|IAdminUser
  username: string | null
  isSignedIn: boolean
  isVerified: boolean
  userType: string | null
  createdAt: string | null
  lastLoggedIn: string | null
  publicMetadata:any|null
  loading: boolean
  photoURL: string | null
  name: string | null
  phone: string | null
  setPhone: React.Dispatch<React.SetStateAction<string | null>>
  country: string | null
  cityState: string | null
  postalCode: string | null
  setPostalCode: React.Dispatch<React.SetStateAction<string | null>>
  bio: string | null
  setBio: React.Dispatch<React.SetStateAction<string | null>>
  signOut: () => Promise<void>
  setCityState: React.Dispatch<React.SetStateAction<string | null>>
  setCountry: React.Dispatch<React.SetStateAction<string | null>>
  setPhotoURL: React.Dispatch<React.SetStateAction<string | null>>
  setFirebaseUser: React.Dispatch<React.SetStateAction<User | null>>
  setUserType: React.Dispatch<React.SetStateAction<string | null>>
  setName: React.Dispatch<React.SetStateAction<string | null>>
  setUsername: React.Dispatch<React.SetStateAction<string | null>>
  // Computed property for backward compatibility
  user: User | IUser | null
  isActive: boolean
  // NEW: Add updateUser function
  updateUser: (updatedUser: IUser) => void
  refreshUserData: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  // Separate Firebase User from custom user data
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null)
  const [userData, setUserData] = useState<IUser | null>(null)

  const [photoURL, setPhotoURL] = useState<string | null>(null)
  const [userType, setUserType] = useState<string | null>(null)
  const [createdAt, setCreatedAt] = useState<string | null>(null)
  const [lastLoggedIn, setLastLoggedIn] = useState<string | null>(null)
  const [phone, setPhone] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [isVerified, setIsVerified] = useState<boolean>(false)
  const [isSignedIn, setIsSignedIn] = useState<boolean>(false)
  const [name, setName] = useState<string | null>(null)
  const [bio, setBio] = useState<string | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [country, setCountry] = useState<string | null>(null)
  const [postalCode, setPostalCode] = useState<string | null>(null)
  const [cityState, setCityState] = useState<string | null>(null)
  const [initialized, setInitialized] = useState(false)
  const [isActive, setIsActive] = useState<boolean>(true)

  const router = useRouter()
  const pathname = usePathname()
  const redirectTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Define routes that don't require authentication or verification
  const publicRoutes = [
    '/signin',
    '/signin/email',
    '/signup',
    '/signup/email',
    '/forgot-password',
    '/',
    '/landing'
  ]

  // Routes that require authentication but not email verification
  const unverifiedAllowedRoutes = [
    '/emailverify'
  ]

  // Routes that inactive users can access
  const inactiveAllowedRoutes = [
    '/inactive'
  ]

  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route))
  const isUnverifiedAllowedRoute = unverifiedAllowedRoutes.some(route => pathname.startsWith(route))
  const isInactiveAllowedRoute = inactiveAllowedRoutes.some(route => pathname.startsWith(route))

  console.log('AuthProvider - Current pathname:', pathname)
  console.log('AuthProvider - Username:', username)
  console.log('AuthProvider - Initialized:', initialized)
  console.log('AuthProvider - Loading:', loading)
  console.log('AuthProvider - IsActive:', isActive)

  // Helper function to update individual state values from userData
  const updateStateFromUserData = (userData: IUser) => {
    setUserData(userData)
    setUserType(userData?.publicMetadata?.userType || null)
    setBio(userData?.publicMetadata?.bio || userData?.unsafeMetadata?.bio || null)
    setCreatedAt(userData?.createdAt || null)
    setLastLoggedIn(userData?.lastLoggedIn || null)
    setPhone(userData?.publicMetadata?.phone || null)
    setPhotoURL(userData?.photoURL || null)
    setName(userData?.name || userData?.displayName || null)
    setUsername(userData?.username || null)
    setCountry(userData?.publicMetadata?.country || null)
    setCityState(userData?.publicMetadata?.cityState || null)
    setPostalCode(userData?.publicMetadata?.postalCode || null)
    setIsActive(userData?.isActive === true)

    // Update cookies
    updateCookieImmediately('userType', userData?.publicMetadata?.userType || '')
    updateCookieImmediately('isActive', (userData?.isActive === true).toString())
  }

  // NEW: updateUser function
  const updateUser = (updatedUser: IUser) => {
    console.log('AuthProvider - updateUser called with:', updatedUser?.publicMetadata?.userType)
    updateStateFromUserData(updatedUser)
  }

  // NEW: refreshUserData function to fetch fresh data from Firestore
  const refreshUserData = async () => {
    if (!firebaseUser?.uid) {
      console.log('AuthProvider - No firebase user to refresh')
      return
    }

    try {
      console.log('AuthProvider - Refreshing user data from Firestore')
      const userDocRef = doc(db, 'users', firebaseUser.uid)
      const userDoc = await getDoc(userDocRef)

      if (userDoc.exists()) {
        const freshUserData = userDoc.data() as IUser
        console.log('AuthProvider - Fresh user data fetched:', freshUserData?.publicMetadata?.userType)
        updateStateFromUserData(freshUserData)
      } else {
        console.log('AuthProvider - User document not found during refresh')
      }
    } catch (error) {
      console.error('AuthProvider - Error refreshing user data:', error)
    }
  }

  // Helper function to update cookies immediately
  const updateCookieImmediately = (name: string, value: string) => {
    if (typeof document !== 'undefined') {
      document.cookie = `${name}=${value}; path=/; max-age=3600`
      console.log(`Cookie updated: ${name}=${value}`)
    }
  }

  // Helper function to clear cookies
  const clearCookie = (name: string) => {
    if (typeof document !== 'undefined') {
      document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT`
    }
  }

  // Sign out function
  const signOut = async () => {
    try {
      const currentPath = pathname

      // Clear cookies first
      clearCookie('token')
      clearCookie('userType')
      clearCookie('emailVerified')
      clearCookie('isActive')
      clearCookie('hasSignedIn')

      // Sign out from Firebase
      await auth.signOut()

      // Clear state
      setFirebaseUser(null)
      setUserData(null)
      setUserType(null)
      setPhotoURL(null)
      setName(null)
      setCreatedAt(null)
      setLastLoggedIn(null)
      setBio(null)
      setPhone(null)
      setIsVerified(false)
      setUsername(null)
      setCountry(null)
      setPostalCode(null)
      setCityState(null)
      setIsSignedIn(false)
      setIsActive(true)

      // Navigate based on current route
      if (currentPath.startsWith('/admin')) {
        router.push('/signin/admin')
      } else {
        router.push('/signin/email')
      }
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  // Clear any pending redirects when component unmounts
  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    console.log('AuthProvider - Setting up auth listener')

    // Initialize Firebase listener
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      console.log('AuthProvider - Auth state changed:', currentUser?.uid || 'null')

      // Cancel any pending redirects
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current)
        redirectTimeoutRef.current = null
      }

      setLoading(true)
      let userIsActive = false

      setFirebaseUser(currentUser)
      setIsSignedIn(!!currentUser)

      if (currentUser) {
        console.log('AuthProvider - Processing user:', currentUser.uid)

        try {
          // Reload user to get latest verification status
          await currentUser.reload()
          console.log('AuthProvider - User reloaded, email verified:', currentUser.emailVerified)

          const token = await currentUser.getIdToken(true)
          updateCookieImmediately('token', token)

          const userDocRef = doc(db, 'users', currentUser.uid)
          const userDoc = await getDoc(userDocRef)

          if (userDoc.exists()) {
            const userData = userDoc.data() as IUser
            console.log('AuthProvider - User data:', userData?.publicMetadata?.userType)

            // Use the new helper function to update all state
            updateStateFromUserData(userData)

            userIsActive = userData?.isActive === true

            // Use Firebase email verification status
            const emailVerified = currentUser.emailVerified
            setIsVerified(emailVerified)

            // Set cookies for middleware immediately
            updateCookieImmediately('emailVerified', emailVerified.toString())
            if (emailVerified) {
              updateCookieImmediately('hasSignedIn', 'true')
            }

            // Update Firestore if email is verified but not reflected in database
            if (emailVerified && !userData?.isEmailVerified) {
              await updateDoc(userDocRef, { isEmailVerified: true })
              console.log('AuthProvider - User verification status updated in Firestore')
            }

            // 🛡️ ADMIN SPECIAL HANDLING - Admins bypass ALL checks
            if (userData?.publicMetadata?.userType === 'admin') {
              console.log('🛡️ AuthProvider - Admin user detected, bypassing all redirect logic')
              // Force admin to always be "active" in cookies and state for consistency
              updateCookieImmediately('isActive', 'true')
              setIsActive(true) // Override database value for admins

              // If admin is on inactive page, redirect to dashboard
              if (pathname === '/inactive') {
                console.log('🛡️ Admin on inactive page, redirecting to dashboard')
                router.replace('/admin/dashboard')
              }

              setLoading(false)
              return // Exit early for admins
            }

            // 🚨 SPECIAL HANDLING FOR INACTIVE PAGE
            if (pathname === '/inactive') {
              console.log('🔒 User is on inactive page, checking if they should be here...')

              // If user is on inactive page but is actually active, redirect to dashboard
              if (userIsActive && emailVerified && isSignedIn) {
                console.log('🔒 Active user on inactive page, redirecting to dashboard')
                redirectTimeoutRef.current = setTimeout(() => {
                  if (userData?.publicMetadata?.userType === 'instructor') {
                    router.push('/instructor/dashboard')
                  } else if (userData?.publicMetadata?.userType === 'student') {
                    router.push('/student/dashboard')
                  } else {
                    router.push('/signin/email')
                  }
                }, 100)
              } else {
                console.log('🔒 Inactive user on inactive page, allowing access')
              }

              setLoading(false)
              return // Exit early for inactive page handling
            }

            // INACTIVE USER HANDLING - Check this FIRST before other redirects
            // BUT SKIP FOR ADMIN ROUTES TO PREVENT ADMIN LOCKOUT
            if (!userIsActive && userData?.publicMetadata?.userType !== 'admin') {
              console.log('AuthProvider - Non-admin user is inactive, checking route access...')

              // If user is inactive and not on inactive page, redirect to inactive page
              if (!isInactiveAllowedRoute) {
                console.log('AuthProvider - Redirecting inactive user to /inactive')
                // Force immediate redirect without timeout
                router.replace('/inactive')
                setLoading(false)
                return
              }

              // If inactive user is already on inactive page, allow them to stay
              if (isInactiveAllowedRoute) {
                console.log('AuthProvider - Inactive user on inactive page, allowing access')
                setLoading(false)
                return
              }
            }

            // EMAIL VERIFICATION ENFORCEMENT LOGIC (only for active users)
            if (userIsActive) {
              console.log('AuthProvider - Checking verification enforcement for active user...')

              // If user is not verified and trying to access protected routes
              if (!emailVerified && !isPublicRoute && !isUnverifiedAllowedRoute) {
                console.log('AuthProvider - Redirecting unverified user to email verification')
                redirectTimeoutRef.current = setTimeout(() => {
                  router.push('/emailverify')
                }, 100)
                setLoading(false)
                return
              }

              // If user is verified and on verification page, redirect to appropriate dashboard
              if (emailVerified && pathname === '/emailverify') {
                console.log('AuthProvider - Verified user on verification page, redirecting to dashboard')
                redirectTimeoutRef.current = setTimeout(() => {
                  if (userData?.publicMetadata?.userType === 'instructor') {
                    router.push('/instructor/dashboard')
                  } else if (userData?.publicMetadata?.userType === 'student') {
                    router.push('/student/dashboard')
                  }
                }, 100)
                setLoading(false)
                return
              }

              // Existing dashboard redirect logic for signin/signup pages
              if ((pathname === '/signin/email' || pathname === '/signup/email') && emailVerified) {
                console.log('AuthProvider - Redirecting from signin/signup to dashboard')
                redirectTimeoutRef.current = setTimeout(() => {
                  if (userData?.publicMetadata?.userType === 'instructor') {
                    router.push('/instructor/dashboard')
                  } else if (userData?.publicMetadata?.userType === 'student') {
                    router.push('/student/dashboard')
                  }
                }, 100)
              }
            }
          } else {
            console.log('AuthProvider - User document does not exist in Firestore')
            setUserData(null)
          }

        } catch (error) {
          console.error('AuthProvider - Error processing user:', error)
        }

      } else {
        // No user signed in
        console.log('AuthProvider - No user signed in')

        // Clear user data and cookies
        setUserData(null)
        setUserType(null)
        setPhotoURL(null)
        setName(null)
        setBio(null)
        setCreatedAt(null)
        setPhone(null)
        setIsVerified(false)
        setUsername(null)
        setCountry(null)
        setCityState(null)
        setIsActive(true)

        // Clear cookies
        clearCookie('token')
        clearCookie('userType')
        clearCookie('emailVerified')
        clearCookie('isActive')
        clearCookie('hasSignedIn')

        // Only redirect if not already on a public route
        if (!isPublicRoute && !isInactiveAllowedRoute) {
          console.log('AuthProvider - No user, redirecting to signin from:', pathname)

          // Special handling for emailverify route after signout
          if (pathname === '/emailverify') {
            console.log('AuthProvider - User signed out from emailverify, redirecting to signin')
            router.push('/signin/email')
          } else if (pathname.startsWith('/admin')) {
            console.log('AuthProvider - User signed out from admin route, redirecting to admin signin')
            router.push('/signin/admin')
          } else {
            redirectTimeoutRef.current = setTimeout(() => {
              router.push('/signin/email')
            }, 100)
          }
        }
      }

      setLoading(false)
      setInitialized(true) // Mark as initialized after first auth check
    })

    return () => {
      unsubscribe()
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current)
      }
    }
  }, [router, pathname, isPublicRoute, isUnverifiedAllowedRoute, isInactiveAllowedRoute])

  // 🚨 BACKUP MECHANISM: Watch isActive state changes and force redirect
  useEffect(() => {
    if (!firebaseUser?.uid || loading || !initialized) return

    // ADMIN PROTECTION - Never redirect admins
    if (userType === 'admin') {
      console.log('🛡️ BACKUP MECHANISM - Admin detected, skipping inactive checks')
      return
    }

    // If user becomes inactive and is not on allowed routes, force redirect
    if (!isActive && !isInactiveAllowedRoute && !isPublicRoute) {
      console.log('🔄 BACKUP REDIRECT - isActive state changed to false, forcing redirect')
      if (typeof window !== 'undefined') {
        window.location.href = '/inactive'
      }
      return
    }

    // If user becomes active and is on inactive page, force redirect to dashboard
    if (isActive && pathname === '/inactive' && userType) {
      console.log('🔄 BACKUP REDIRECT - isActive state changed to true, forcing dashboard redirect')
      let dashboardUrl = '/signin/email'
      if (userType === 'admin') {
        dashboardUrl = '/admin/dashboard'
      } else if (userType === 'instructor') {
        dashboardUrl = '/instructor/dashboard'
      } else if (userType === 'student') {
        dashboardUrl = '/student/dashboard'
      }
      if (typeof window !== 'undefined') {
        window.location.href = dashboardUrl
      }
      return
    }
  }, [isActive, pathname, firebaseUser, loading, isInactiveAllowedRoute, isPublicRoute, userType, initialized])

  // 🚨 VISIBILITY CHANGE HANDLER: Check status when user returns to tab
  useEffect(() => {
    if (!firebaseUser?.uid || !initialized) return

    const handleVisibilityChange = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible' && firebaseUser) {
        console.log('🔍 Page became visible, checking user status...')

        // Skip visibility checks for admins
        if (userType === 'admin') {
          console.log('🛡️ VISIBILITY CHECK - Admin detected, skipping status check')
          return
        }

        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid)
          const userDoc = await getDoc(userDocRef)

          if (userDoc.exists()) {
            const userData = userDoc.data()
            const currentIsActive = userData?.isActive === true

            console.log('🔍 Current isActive from DB:', currentIsActive)
            console.log('🔍 Current isActive from state:', isActive)

            if (currentIsActive !== isActive) {
              console.log('🔍 Status mismatch detected, updating...')
              setIsActive(currentIsActive)
              updateCookieImmediately('isActive', currentIsActive.toString())

              // Force redirect if needed (non-admins only)
              if (!currentIsActive && pathname !== '/inactive') {
                console.log('🔍 Forcing redirect to inactive page')
                if (typeof window !== 'undefined') {
                  window.location.href = '/inactive'
                }
              } else if (currentIsActive && pathname === '/inactive') {
                console.log('🔍 Forcing redirect to dashboard')
                const userType = userData?.publicMetadata?.userType
                let dashboardUrl = '/signin/email'
                if (userType === 'admin') {
                  dashboardUrl = '/admin/dashboard'
                } else if (userType === 'instructor') {
                  dashboardUrl = '/instructor/dashboard'
                } else if (userType === 'student') {
                  dashboardUrl = '/student/dashboard'
                }
                if (typeof window !== 'undefined') {
                  window.location.href = dashboardUrl
                }
              }
            }
          }
        } catch (error) {
          console.error('🔍 Error checking user status on visibility change:', error)
        }
      }
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange)

      return () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
    }
  }, [firebaseUser, isActive, pathname, userType, initialized])

  // Real-time user data updates + Email verification checking
  useEffect(() => {
    if (!firebaseUser?.uid || !initialized) return

    const unsub = onSnapshot(doc(db, 'users', firebaseUser.uid), async (docSnap) => {
      const data = docSnap.data()

      if (!data) return

      const newIsActive = data?.isActive === true
      const currentUserType = data?.publicMetadata?.userType

      console.log('🔥 REAL-TIME UPDATE - isActive changed from', isActive, 'to', newIsActive)

      // Update the full user data with the new snapshot
      updateStateFromUserData(data as IUser)

      // 🛡️ ADMIN PROTECTION - Never redirect admins, just update state silently
      if (currentUserType === 'admin') {
        console.log('🛡️ ADMIN PROTECTION - Admin user detected, updating state silently without redirects')
        setIsActive(true) // Always keep admin as active in state
        updateCookieImmediately('isActive', 'true') // Always keep admin cookie as active

        // If admin somehow ends up on inactive page, redirect them
        if (pathname === '/inactive') {
          console.log('🛡️ Admin on inactive page, redirecting to dashboard')
          if (typeof window !== 'undefined') {
            window.location.href = '/admin/dashboard'
          }
        }
        return // Exit early, no other redirects for admins
      }

      // 🚨 SPECIAL HANDLING IF USER IS ON INACTIVE PAGE
      if (pathname === '/inactive') {
        console.log('🔒 User is on inactive page during real-time update')

        // If user became active while on inactive page, redirect to dashboard
        if (newIsActive) {
          console.log('🔒 User became active while on inactive page, redirecting to dashboard')
          let dashboardUrl = '/signin/email' // fallback
          if (currentUserType === 'instructor') {
            dashboardUrl = '/instructor/dashboard'
          } else if (currentUserType === 'student') {
            dashboardUrl = '/student/dashboard'
          }

          console.log('🔒 Redirecting to:', dashboardUrl)
          if (typeof window !== 'undefined') {
            window.location.href = dashboardUrl
          }
        } else {
          console.log('🔒 User is still inactive, staying on inactive page')
        }
        return // Exit early for inactive page
      }

      // IMMEDIATE REDIRECT FOR INACTIVE USERS - NON-ADMINS ONLY
      if (!newIsActive) {
        console.log('🚨 IMMEDIATE INACTIVE REDIRECT - Non-admin user became inactive, forcing redirect to /inactive')

        // Clear any pending timeouts
        if (redirectTimeoutRef.current) {
          clearTimeout(redirectTimeoutRef.current)
          redirectTimeoutRef.current = null
        }

        // Force immediate redirect - no checks, no conditions
        if (typeof window !== 'undefined') {
          window.location.href = '/inactive'
        }
        return
      }

      console.log('✅ Real-time update processed - no redirect needed')
    })

    return () => unsub()
  }, [firebaseUser, pathname, isActive, initialized])

  // Auto-check email verification status every 3 seconds when on verification page
  useEffect(() => {
    if (!firebaseUser || pathname !== '/emailverify' || !firebaseUser.uid || !initialized) {
      return
    }

    console.log('AuthProvider - Starting auto-verification check for:', firebaseUser.email)

    const checkVerification = async () => {
      try {
        console.log('AuthProvider - Checking verification status...')

        // Force reload user from Firebase
        await firebaseUser.reload()

        const currentVerificationStatus = firebaseUser.emailVerified
        console.log('AuthProvider - Current verification status:', currentVerificationStatus)

        if (currentVerificationStatus && !isVerified) {
          console.log('AuthProvider - Email verified! Starting sign out process...')

          try {
            // Update Firestore first
            const userDocRef = doc(db, 'users', firebaseUser.uid)
            await updateDoc(userDocRef, { isEmailVerified: true })
            console.log('AuthProvider - Firestore updated with verification status')

            // Sign out the user and redirect immediately
            await auth.signOut()
            console.log('AuthProvider - User signed out successfully')

            // Force redirect to signin page
            setTimeout(() => {
              console.log('AuthProvider - Forcing redirect to signin')
              router.push('/signin/email')
            }, 100)

          } catch (signOutError) {
            console.error('AuthProvider - Error during sign out:', signOutError)
          }
        }
      } catch (error) {
        console.error('AuthProvider - Auto-check verification error:', error)
      }
    }

    // Check immediately when component mounts
    checkVerification()

    // Then check every 3 seconds
    const interval = setInterval(checkVerification, 3000)

    return () => {
      console.log('AuthProvider - Cleaning up verification check interval')
      clearInterval(interval)
    }
  }, [firebaseUser, pathname, isVerified, router, initialized])

  // Show loading screen while checking authentication
  if (loading || !initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">
            {!initialized ? 'Initializing...' : 'Loading...'}
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Current route: {pathname}
          </p>
        </div>
      </div>
    )
  }

  return (
    <AuthContext.Provider
      value={{
        // Separate Firebase user and custom user data
        firebaseUser,
        userData,
        user: userData || firebaseUser, // Prioritize userData for better compatibility
        username,
        isSignedIn,
        isVerified,
        userType,
        loading,
        country,
        cityState,
        photoURL,
        name,
        signOut,
        setCityState,
        setCountry,
        postalCode,
        setPostalCode,
        setPhotoURL,
        setFirebaseUser,
        setUserType,
        setName,
        setUsername,
        bio,
        setBio,
        phone,
        setPhone,
        createdAt,
        lastLoggedIn,
        isActive,
        // NEW: Add the updateUser and refreshUserData functions
        updateUser,
        refreshUserData
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}


// 'use client'
// import { createContext, useContext, useEffect, useState, useRef } from 'react'
// import { onAuthStateChanged, User } from 'firebase/auth'
// import { useRouter, usePathname } from 'next/navigation'
// import { auth, db } from '@/lib/firebase-services/firebaseConfig'
// import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore'
// import { IUser } from '@/types/user'
//
// interface AuthContextType {
//   // Separate Firebase User from custom user data
//   firebaseUser: User | null
//   userData: IUser | null
//   username: string | null
//   isSignedIn: boolean
//   isVerified: boolean
//   userType: string | null
//   createdAt: string | null
//   lastLoggedIn: string | null
//   loading: boolean
//   photoURL: string | null
//   name: string | null
//   phone: string | null
//   setPhone: React.Dispatch<React.SetStateAction<string | null>>
//   country: string | null
//   cityState: string | null
//   postalCode: string | null
//   setPostalCode: React.Dispatch<React.SetStateAction<string | null>>
//   bio: string | null
//   setBio: React.Dispatch<React.SetStateAction<string | null>>
//   signOut: () => Promise<void>
//   setCityState: React.Dispatch<React.SetStateAction<string | null>>
//   setCountry: React.Dispatch<React.SetStateAction<string | null>>
//   setPhotoURL: React.Dispatch<React.SetStateAction<string | null>>
//   setFirebaseUser: React.Dispatch<React.SetStateAction<User | null>>
//   setUserType: React.Dispatch<React.SetStateAction<string | null>>
//   setName: React.Dispatch<React.SetStateAction<string | null>>
//   setUsername: React.Dispatch<React.SetStateAction<string | null>>
//   // Computed property for backward compatibility
//   user: User |IUser| null
//   isActive: boolean
// }
//
// const AuthContext = createContext<AuthContextType | undefined>(undefined)
//
// export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
//   // Separate Firebase User from custom user data
//   const [firebaseUser, setFirebaseUser] = useState<User | null>(null)
//   const [userData, setUserData] = useState<IUser | null>(null)
//   
//   const [photoURL, setPhotoURL] = useState<string | null>(null)
//   const [userType, setUserType] = useState<string | null>(null)
//   const [createdAt, setCreatedAt] = useState<string | null>(null)
//   const [lastLoggedIn, setLastLoggedIn] = useState<string | null>(null)
//   const [phone, setPhone] = useState<string | null>(null)
//   const [loading, setLoading] = useState(true)
//   const [isVerified, setIsVerified] = useState<boolean>(false)
//   const [isSignedIn, setIsSignedIn] = useState<boolean>(false)
//   const [name, setName] = useState<string | null>(null)
//   const [bio, setBio] = useState<string | null>(null)
//   const [username, setUsername] = useState<string | null>(null)
//   const [country, setCountry] = useState<string | null>(null)
//   const [postalCode, setPostalCode] = useState<string | null>(null)
//   const [cityState, setCityState] = useState<string | null>(null)
//   const [initialized, setInitialized] = useState(false)
//   const [isActive, setIsActive] = useState<boolean>(true)
//
//   const router = useRouter()
//   const pathname = usePathname()
//   const redirectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
//
//   // Define routes that don't require authentication or verification
//   const publicRoutes = [
//     '/signin',
//     '/signin/email',
//     '/signup',
//     '/signup/email',
//     '/forgot-password',
//     '/',
//     '/landing'
//   ]
//
//   // Routes that require authentication but not email verification
//   const unverifiedAllowedRoutes = [
//     '/emailverify'
//   ]
//
//   // Routes that inactive users can access
//   const inactiveAllowedRoutes = [
//     '/inactive'
//   ]
//
//   const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route))
//   const isUnverifiedAllowedRoute = unverifiedAllowedRoutes.some(route => pathname.startsWith(route))
//   const isInactiveAllowedRoute = inactiveAllowedRoutes.some(route => pathname.startsWith(route))
//
//   console.log('AuthProvider - Current pathname:', pathname)
//   console.log('AuthProvider - Username:', username)
//   console.log('AuthProvider - Initialized:', initialized)
//   console.log('AuthProvider - Loading:', loading)
//   console.log('AuthProvider - IsActive:', isActive)
//
//   // Helper function to update cookies immediately
//   const updateCookieImmediately = (name: string, value: string) => {
//     if (typeof document !== 'undefined') {
//       document.cookie = `${name}=${value}; path=/; max-age=3600`
//       console.log(`Cookie updated: ${name}=${value}`)
//     }
//   }
//
//   // Helper function to clear cookies
//   const clearCookie = (name: string) => {
//     if (typeof document !== 'undefined') {
//       document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT`
//     }
//   }
//
//   // Sign out function
//   const signOut = async () => {
//     try {
//       const currentPath = pathname
//
//       // Clear cookies first
//       clearCookie('token')
//       clearCookie('userType')
//       clearCookie('emailVerified')
//       clearCookie('isActive')
//       clearCookie('hasSignedIn')
//
//       // Sign out from Firebase
//       await auth.signOut()
//
//       // Clear state
//       setFirebaseUser(null)
//       setUserData(null)
//       setUserType(null)
//       setPhotoURL(null)
//       setName(null)
//       setCreatedAt(null)
//       setLastLoggedIn(null)
//       setBio(null)
//       setPhone(null)
//       setIsVerified(false)
//       setUsername(null)
//       setCountry(null)
//       setPostalCode(null)
//       setCityState(null)
//       setIsSignedIn(false)
//       setIsActive(true)
//
//       // Navigate based on current route
//       if (currentPath.startsWith('/admin')) {
//         router.push('/signin/admin')
//       } else {
//         router.push('/signin/email')
//       }
//     } catch (error) {
//       console.error('Error signing out:', error)
//     }
//   }
//
//   // Clear any pending redirects when component unmounts
//   useEffect(() => {
//     return () => {
//       if (redirectTimeoutRef.current) {
//         clearTimeout(redirectTimeoutRef.current)
//       }
//     }
//   }, [])
//
//   useEffect(() => {
//     console.log('AuthProvider - Setting up auth listener')
//
//     // Initialize Firebase listener
//     const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
//       console.log('AuthProvider - Auth state changed:', currentUser?.uid || 'null')
//
//       // Cancel any pending redirects
//       if (redirectTimeoutRef.current) {
//         clearTimeout(redirectTimeoutRef.current)
//         redirectTimeoutRef.current = null
//       }
//
//       setLoading(true)
//       let userIsActive = false
//
//       setFirebaseUser(currentUser)
//       setIsSignedIn(!!currentUser)
//
//       if (currentUser) {
//         console.log('AuthProvider - Processing user:', currentUser.uid)
//
//         try {
//           // Reload user to get latest verification status
//           await currentUser.reload()
//           console.log('AuthProvider - User reloaded, email verified:', currentUser.emailVerified)
//
//           const token = await currentUser.getIdToken(true)
//           updateCookieImmediately('token', token)
//
//           const userDocRef = doc(db, 'users', currentUser.uid)
//           const userDoc = await getDoc(userDocRef)
//
//           if (userDoc.exists()) {
//             const userData = userDoc.data() as IUser
//             console.log('AuthProvider - User data:', userData?.publicMetadata?.userType)
//
//             // Set user data
//             setUserData(userData)
//
//             userIsActive = userData?.isActive === true
//             setIsActive(userIsActive)
//             console.log('AuthProvider - User is active:', userIsActive)
//
//             setUserType(userData?.publicMetadata?.userType || null)
//             setBio(userData?.unsafeMetadata?.bio || null)
//             setCreatedAt(userData?.createdAt || null)
//             setLastLoggedIn(userData?.lastLoggedIn || null)
//             setPhone(userData?.publicMetadata?.phone || null)
//             setPhotoURL(userData?.photoURL || null)
//             setName(userData?.name || currentUser.displayName || null)
//             setUsername(userData?.username || null)
//
//             // Use Firebase email verification status
//             const emailVerified = currentUser.emailVerified
//             setIsVerified(emailVerified)
//
//             setCountry(userData?.publicMetadata?.country || null)
//             setCityState(userData?.publicMetadata?.cityState || null)
//             setPostalCode(userData?.publicMetadata?.postalCode || null)
//
//             // Set cookies for middleware immediately
//             updateCookieImmediately('userType', userData?.publicMetadata?.userType || '')
//             updateCookieImmediately('emailVerified', emailVerified.toString())
//             updateCookieImmediately('isActive', userIsActive.toString())
//             if (emailVerified) {
//               updateCookieImmediately('hasSignedIn', 'true')
//             }
//
//             // Update Firestore if email is verified but not reflected in database
//             if (emailVerified && !userData?.isVerified) {
//               await updateDoc(userDocRef, { isVerified: true })
//               console.log('AuthProvider - User verification status updated in Firestore')
//             }
//
//             // 🛡️ ADMIN SPECIAL HANDLING - Admins bypass ALL checks
//             if (userData?.publicMetadata?.userType === 'admin') {
//               console.log('🛡️ AuthProvider - Admin user detected, bypassing all redirect logic')
//               // Force admin to always be "active" in cookies and state for consistency
//               updateCookieImmediately('isActive', 'true')
//               setIsActive(true) // Override database value for admins
//
//               // If admin is on inactive page, redirect to dashboard
//               if (pathname === '/inactive') {
//                 console.log('🛡️ Admin on inactive page, redirecting to dashboard')
//                 router.replace('/admin/dashboard')
//               }
//
//               setLoading(false)
//               return // Exit early for admins
//             }
//
//             // 🚨 SPECIAL HANDLING FOR INACTIVE PAGE
//             if (pathname === '/inactive') {
//               console.log('🔒 User is on inactive page, checking if they should be here...')
//
//               // If user is on inactive page but is actually active, redirect to dashboard
//               if (userIsActive && emailVerified && isSignedIn) {
//                 console.log('🔒 Active user on inactive page, redirecting to dashboard')
//                 redirectTimeoutRef.current = setTimeout(() => {
//                   if (userData?.publicMetadata?.userType === 'instructor') {
//                     router.push('/instructor/dashboard')
//                   } else if (userData?.publicMetadata?.userType === 'student') {
//                     router.push('/student/dashboard')
//                   } else {
//                     router.push('/signin/email')
//                   }
//                 }, 100)
//               } else {
//                 console.log('🔒 Inactive user on inactive page, allowing access')
//               }
//
//               setLoading(false)
//               return // Exit early for inactive page handling
//             }
//
//             // INACTIVE USER HANDLING - Check this FIRST before other redirects
//             // BUT SKIP FOR ADMIN ROUTES TO PREVENT ADMIN LOCKOUT
//             if (!userIsActive && userData?.publicMetadata?.userType !== 'admin') {
//               console.log('AuthProvider - Non-admin user is inactive, checking route access...')
//
//               // If user is inactive and not on inactive page, redirect to inactive page
//               if (!isInactiveAllowedRoute) {
//                 console.log('AuthProvider - Redirecting inactive user to /inactive')
//                 // Force immediate redirect without timeout
//                 router.replace('/inactive')
//                 setLoading(false)
//                 return
//               }
//
//               // If inactive user is already on inactive page, allow them to stay
//               if (isInactiveAllowedRoute) {
//                 console.log('AuthProvider - Inactive user on inactive page, allowing access')
//                 setLoading(false)
//                 return
//               }
//             }
//
//             // EMAIL VERIFICATION ENFORCEMENT LOGIC (only for active users)
//             if (userIsActive) {
//               console.log('AuthProvider - Checking verification enforcement for active user...')
//
//               // If user is not verified and trying to access protected routes
//               if (!emailVerified && !isPublicRoute && !isUnverifiedAllowedRoute) {
//                 console.log('AuthProvider - Redirecting unverified user to email verification')
//                 redirectTimeoutRef.current = setTimeout(() => {
//                   router.push('/emailverify')
//                 }, 100)
//                 setLoading(false)
//                 return
//               }
//
//               // If user is verified and on verification page, redirect to appropriate dashboard
//               if (emailVerified && pathname === '/emailverify') {
//                 console.log('AuthProvider - Verified user on verification page, redirecting to dashboard')
//                 redirectTimeoutRef.current = setTimeout(() => {
//                   if (userData?.publicMetadata?.userType === 'instructor') {
//                     router.push('/instructor/dashboard')
//                   } else if (userData?.publicMetadata?.userType === 'student') {
//                     router.push('/student/dashboard')
//                   }
//                 }, 100)
//                 setLoading(false)
//                 return
//               }
//
//               // Existing dashboard redirect logic for signin/signup pages
//               if ((pathname === '/signin/email' || pathname === '/signup/email') && emailVerified) {
//                 console.log('AuthProvider - Redirecting from signin/signup to dashboard')
//                 redirectTimeoutRef.current = setTimeout(() => {
//                   if (userData?.publicMetadata?.userType === 'instructor') {
//                     router.push('/instructor/dashboard')
//                   } else if (userData?.publicMetadata?.userType === 'student') {
//                     router.push('/student/dashboard')
//                   }
//                 }, 100)
//               }
//             }
//           } else {
//             console.log('AuthProvider - User document does not exist in Firestore')
//             setUserData(null)
//           }
//
//         } catch (error) {
//           console.error('AuthProvider - Error processing user:', error)
//         }
//
//       } else {
//         // No user signed in
//         console.log('AuthProvider - No user signed in')
//
//         // Clear user data and cookies
//         setUserData(null)
//         setUserType(null)
//         setPhotoURL(null)
//         setName(null)
//         setBio(null)
//         setCreatedAt(null)
//         setPhone(null)
//         setIsVerified(false)
//         setUsername(null)
//         setCountry(null)
//         setCityState(null)
//         setIsActive(true)
//
//         // Clear cookies
//         clearCookie('token')
//         clearCookie('userType')
//         clearCookie('emailVerified')
//         clearCookie('isActive')
//         clearCookie('hasSignedIn')
//
//         // Only redirect if not already on a public route
//         if (!isPublicRoute && !isInactiveAllowedRoute) {
//           console.log('AuthProvider - No user, redirecting to signin from:', pathname)
//
//           // Special handling for emailverify route after signout
//           if (pathname === '/emailverify') {
//             console.log('AuthProvider - User signed out from emailverify, redirecting to signin')
//             router.push('/signin/email')
//           } else if (pathname.startsWith('/admin')) {
//             console.log('AuthProvider - User signed out from admin route, redirecting to admin signin')
//             router.push('/signin/admin')
//           } else {
//             redirectTimeoutRef.current = setTimeout(() => {
//               router.push('/signin/email')
//             }, 100)
//           }
//         }
//       }
//
//       setLoading(false)
//       setInitialized(true) // Mark as initialized after first auth check
//     })
//
//     return () => {
//       unsubscribe()
//       if (redirectTimeoutRef.current) {
//         clearTimeout(redirectTimeoutRef.current)
//       }
//     }
//   }, [router, pathname, isPublicRoute, isUnverifiedAllowedRoute, isInactiveAllowedRoute])
//
//   // 🚨 BACKUP MECHANISM: Watch isActive state changes and force redirect
//   useEffect(() => {
//     if (!firebaseUser?.uid || loading || !initialized) return
//
//     // ADMIN PROTECTION - Never redirect admins
//     if (userType === 'admin') {
//       console.log('🛡️ BACKUP MECHANISM - Admin detected, skipping inactive checks')
//       return
//     }
//
//     // If user becomes inactive and is not on allowed routes, force redirect
//     if (!isActive && !isInactiveAllowedRoute && !isPublicRoute) {
//       console.log('🔄 BACKUP REDIRECT - isActive state changed to false, forcing redirect')
//       if (typeof window !== 'undefined') {
//         window.location.href = '/inactive'
//       }
//       return
//     }
//
//     // If user becomes active and is on inactive page, force redirect to dashboard
//     if (isActive && pathname === '/inactive' && userType) {
//       console.log('🔄 BACKUP REDIRECT - isActive state changed to true, forcing dashboard redirect')
//       let dashboardUrl = '/signin/email'
//       if (userType === 'admin') {
//         dashboardUrl = '/admin/dashboard'
//       } else if (userType === 'instructor') {
//         dashboardUrl = '/instructor/dashboard'
//       } else if (userType === 'student') {
//         dashboardUrl = '/student/dashboard'
//       }
//       if (typeof window !== 'undefined') {
//         window.location.href = dashboardUrl
//       }
//       return
//     }
//   }, [isActive, pathname, firebaseUser, loading, isInactiveAllowedRoute, isPublicRoute, userType, initialized])
//
//   // 🚨 VISIBILITY CHANGE HANDLER: Check status when user returns to tab
//   useEffect(() => {
//     if (!firebaseUser?.uid || !initialized) return
//
//     const handleVisibilityChange = async () => {
//       if (typeof document !== 'undefined' && document.visibilityState === 'visible' && firebaseUser) {
//         console.log('🔍 Page became visible, checking user status...')
//
//         // Skip visibility checks for admins
//         if (userType === 'admin') {
//           console.log('🛡️ VISIBILITY CHECK - Admin detected, skipping status check')
//           return
//         }
//
//         try {
//           const userDocRef = doc(db, 'users', firebaseUser.uid)
//           const userDoc = await getDoc(userDocRef)
//
//           if (userDoc.exists()) {
//             const userData = userDoc.data()
//             const currentIsActive = userData?.isActive === true
//
//             console.log('🔍 Current isActive from DB:', currentIsActive)
//             console.log('🔍 Current isActive from state:', isActive)
//
//             if (currentIsActive !== isActive) {
//               console.log('🔍 Status mismatch detected, updating...')
//               setIsActive(currentIsActive)
//               updateCookieImmediately('isActive', currentIsActive.toString())
//
//               // Force redirect if needed (non-admins only)
//               if (!currentIsActive && pathname !== '/inactive') {
//                 console.log('🔍 Forcing redirect to inactive page')
//                 if (typeof window !== 'undefined') {
//                   window.location.href = '/inactive'
//                 }
//               } else if (currentIsActive && pathname === '/inactive') {
//                 console.log('🔍 Forcing redirect to dashboard')
//                 const userType = userData?.publicMetadata?.userType
//                 let dashboardUrl = '/signin/email'
//                 if (userType === 'admin') {
//                   dashboardUrl = '/admin/dashboard'
//                 } else if (userType === 'instructor') {
//                   dashboardUrl = '/instructor/dashboard'
//                 } else if (userType === 'student') {
//                   dashboardUrl = '/student/dashboard'
//                 }
//                 if (typeof window !== 'undefined') {
//                   window.location.href = dashboardUrl
//                 }
//               }
//             }
//           }
//         } catch (error) {
//           console.error('🔍 Error checking user status on visibility change:', error)
//         }
//       }
//     }
//
//     if (typeof document !== 'undefined') {
//       document.addEventListener('visibilitychange', handleVisibilityChange)
//
//       return () => {
//         document.removeEventListener('visibilitychange', handleVisibilityChange)
//       }
//     }
//   }, [firebaseUser, isActive, pathname, userType, initialized])
//
//   // Real-time user data updates + Email verification checking
//   useEffect(() => {
//     if (!firebaseUser?.uid || !initialized) return
//
//     const unsub = onSnapshot(doc(db, 'users', firebaseUser.uid), async (docSnap) => {
//       const data = docSnap.data()
//
//       if (!data) return
//
//       const newIsActive = data?.isActive === true
//       const currentUserType = data?.publicMetadata?.userType
//
//       console.log('🔥 REAL-TIME UPDATE - isActive changed from', isActive, 'to', newIsActive)
//
//       // 🛡️ ADMIN PROTECTION - Never redirect admins, just update state silently
//       if (currentUserType === 'admin') {
//         console.log('🛡️ ADMIN PROTECTION - Admin user detected, updating state silently without redirects')
//         setIsActive(true) // Always keep admin as active in state
//         updateCookieImmediately('isActive', 'true') // Always keep admin cookie as active
//
//         // If admin somehow ends up on inactive page, redirect them
//         if (pathname === '/inactive') {
//           console.log('🛡️ Admin on inactive page, redirecting to dashboard')
//           if (typeof window !== 'undefined') {
//             window.location.href = '/admin/dashboard'
//           }
//         }
//         return // Exit early, no other redirects for admins
//       }
//
//       // 🚨 SPECIAL HANDLING IF USER IS ON INACTIVE PAGE
//       if (pathname === '/inactive') {
//         console.log('🔒 User is on inactive page during real-time update')
//
//         // Update state regardless
//         setIsActive(newIsActive)
//         updateCookieImmediately('isActive', newIsActive.toString())
//
//         // If user became active while on inactive page, redirect to dashboard
//         if (newIsActive) {
//           console.log('🔒 User became active while on inactive page, redirecting to dashboard')
//           let dashboardUrl = '/signin/email' // fallback
//           if (currentUserType === 'instructor') {
//             dashboardUrl = '/instructor/dashboard'
//           } else if (currentUserType === 'student') {
//             dashboardUrl = '/student/dashboard'
//           }
//
//           console.log('🔒 Redirecting to:', dashboardUrl)
//           if (typeof window !== 'undefined') {
//             window.location.href = dashboardUrl
//           }
//         } else {
//           console.log('🔒 User is still inactive, staying on inactive page')
//         }
//         return // Exit early for inactive page
//       }
//
//       // IMMEDIATE STATE AND COOKIE UPDATE (for non-admins not on inactive page)
//       setIsActive(newIsActive)
//       updateCookieImmediately('isActive', newIsActive.toString())
//
//       // IMMEDIATE REDIRECT FOR INACTIVE USERS - NON-ADMINS ONLY
//       if (!newIsActive) {
//         console.log('🚨 IMMEDIATE INACTIVE REDIRECT - Non-admin user became inactive, forcing redirect to /inactive')
//
//         // Clear any pending timeouts
//         if (redirectTimeoutRef.current) {
//           clearTimeout(redirectTimeoutRef.current)
//           redirectTimeoutRef.current = null
//         }
//
//         // Force immediate redirect - no checks, no conditions
//         if (typeof window !== 'undefined') {
//           window.location.href = '/inactive'
//         }
//         return
//       }
//
//       console.log('✅ Real-time update processed - no redirect needed')
//     })
//
//     return () => unsub()
//   }, [firebaseUser, pathname, isActive, initialized])
//
//   // Auto-check email verification status every 3 seconds when on verification page
//   useEffect(() => {
//     if (!firebaseUser || pathname !== '/emailverify' || !firebaseUser.uid || !initialized) {
//       return
//     }
//
//     console.log('AuthProvider - Starting auto-verification check for:', firebaseUser.email)
//
//     const checkVerification = async () => {
//       try {
//         console.log('AuthProvider - Checking verification status...')
//
//         // Force reload user from Firebase
//         await firebaseUser.reload()
//
//         const currentVerificationStatus = firebaseUser.emailVerified
//         console.log('AuthProvider - Current verification status:', currentVerificationStatus)
//
//         if (currentVerificationStatus && !isVerified) {
//           console.log('AuthProvider - Email verified! Starting sign out process...')
//
//           try {
//             // Update Firestore first
//             const userDocRef = doc(db, 'users', firebaseUser.uid)
//             await updateDoc(userDocRef, { isVerified: true })
//             console.log('AuthProvider - Firestore updated with verification status')
//
//             // Sign out the user and redirect immediately
//             await auth.signOut()
//             console.log('AuthProvider - User signed out successfully')
//
//             // Force redirect to signin page
//             setTimeout(() => {
//               console.log('AuthProvider - Forcing redirect to signin')
//               router.push('/signin/email')
//             }, 100)
//
//           } catch (signOutError) {
//             console.error('AuthProvider - Error during sign out:', signOutError)
//           }
//         }
//       } catch (error) {
//         console.error('AuthProvider - Auto-check verification error:', error)
//       }
//     }
//
//     // Check immediately when component mounts
//     checkVerification()
//
//     // Then check every 3 seconds
//     const interval = setInterval(checkVerification, 3000)
//
//     return () => {
//       console.log('AuthProvider - Cleaning up verification check interval')
//       clearInterval(interval)
//     }
//   }, [firebaseUser, pathname, isVerified, router, initialized])
//
//   // Show loading screen while checking authentication
//   if (loading || !initialized) {
//     return (
//       <div className="min-h-screen flex items-center justify-center bg-gray-900">
//         <div className="text-center">
//           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
//           <p className="text-white">
//             {!initialized ? 'Initializing...' : 'Loading...'}
//           </p>
//           <p className="text-xs text-gray-400 mt-2">
//             Current route: {pathname}
//           </p>
//         </div>
//       </div>
//     )
//   }
//
//   return (
//     <AuthContext.Provider
//       value={{
//         // Separate Firebase user and custom user data
//         firebaseUser,
//         userData,
//         user: firebaseUser, // For backward compatibility
//         username,
//         isSignedIn,
//         isVerified,
//         userType,
//         loading,
//         country,
//         cityState,
//         photoURL,
//         name,
//         signOut,
//         setCityState,
//         setCountry,
//         postalCode,
//         setPostalCode,
//         setPhotoURL,
//         setFirebaseUser,
//         setUserType,
//         setName,
//         setUsername,
//         bio,
//         setBio,
//         phone,
//         setPhone,
//         createdAt,
//         lastLoggedIn,
//         isActive
//       }}
//     >
//       {children}
//     </AuthContext.Provider>
//   )
// }
//
// export const useAuth = () => {
//   const context = useContext(AuthContext)
//   if (!context) {
//     throw new Error('useAuth must be used within an AuthProvider')
//   }
//   return context
// }
// 'use client'
// import { createContext, useContext, useEffect, useState, useRef } from 'react'
// import { onAuthStateChanged, User } from 'firebase/auth'
// import { useRouter, usePathname } from 'next/navigation'
// import { auth, db } from '@/lib/firebase-services/firebaseConfig'
// import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore'
// import { IUser } from '@/types/user'
//
// interface AuthContextType {
//   user: IUser | User | null
//   username: string
//   isSignedIn: boolean
//   isVerified: boolean
//   userType: string | null
//   createdAt: string | null
//   lastLoggedIn: string | null
//   loading: boolean
//   photoURL: string | null
//   name: string 
//   phone: string
//   setPhone: React.Dispatch<React.SetStateAction<string | null>>
//   country: string,
//   cityState: string,
//   postalCode: string,
//   setPostalCode: React.Dispatch<React.SetStateAction<string | null>>
//   bio: string,
//   setBio: React.Dispatch<React.SetStateAction<string | null>>
//   signOut: () => Promise<void>
//   setCityState: React.Dispatch<React.SetStateAction<string | null>>
//   setCountry: React.Dispatch<React.SetStateAction<string | null>>
//   setPhotoURL: React.Dispatch<React.SetStateAction<string | null>>
//   setUser: React.Dispatch<React.SetStateAction<User | null>>
//   setUserType: React.Dispatch<React.SetStateAction<string | null>>
//   setName: React.Dispatch<React.SetStateAction<string | null>>
//   setUsername: React.Dispatch<React.SetStateAction<string | null>>
// }
//
// const AuthContext = createContext<AuthContextType | undefined>(undefined)
//
// export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
//   const [user, setUser] = useState<User | null>(null)
//   const [photoURL, setPhotoURL] = useState<string | null>(null)
//   const [userType, setUserType] = useState<string | null>(null)
//   const [createdAt, setCreatedAt] = useState<string | null>(null)
//   const [lastLoggedIn, setLastLoggedIn] = useState<string | null>(null)
//   const [phone, setPhone] = useState<User | null>(null)
//   const [loading, setLoading] = useState(true)
//   const [isVerified, setIsVerified] = useState<boolean>(false)
//   const [isSignedIn, setIsSignedIn] = useState<boolean>(false)
//   const [name, setName] = useState<string | null>(null)
//   const [bio, setBio] = useState<string | null>(null)
//   const [username, setUsername] = useState<string | null>(null)
//   const [country, setCountry] = useState<string | null>(null)
//   const [postalCode, setPostalCode] = useState<string | null>(null)
//   const [cityState, setCityState] = useState<string | null>(null)
//   const [initialized, setInitialized] = useState(false)
//   const [isActive, setIsActive] = useState<boolean>(true) // Track isActive state
//
//   const router = useRouter()
//   const pathname = usePathname()
//   const redirectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
//
//   // Define routes that don't require authentication or verification
//   const publicRoutes = [
//     '/signin',
//     '/signin/email',
//     '/signup',
//     '/signup/email',
//     '/forgot-password',
//     '/',
//     '/landing'
//   ]
//
//   // Routes that require authentication but not email verification
//   const unverifiedAllowedRoutes = [
//     '/emailverify'
//   ]
//
//   // Routes that inactive users can access
//   const inactiveAllowedRoutes = [
//     '/inactive'
//   ]
//
//   const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route))
//   const isUnverifiedAllowedRoute = unverifiedAllowedRoutes.some(route => pathname.startsWith(route))
//   const isInactiveAllowedRoute = inactiveAllowedRoutes.some(route => pathname.startsWith(route))
//
//   console.log('AuthProvider - Current pathname:', pathname)
//   console.log('AuthProvider - Username:', username)
//   console.log('AuthProvider - Initialized:', initialized)
//   console.log('AuthProvider - Loading:', loading)
//   console.log('AuthProvider - IsActive:', isActive)
//
//   // Helper function to update cookies immediately
//   const updateCookieImmediately = (name: string, value: string) => {
//     document.cookie = `${name}=${value}; path=/; max-age=3600`
//     console.log(`Cookie updated: ${name}=${value}`)
//   }
//
//   // Helper function to clear cookies
//   const clearCookie = (name: string) => {
//     document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT`
//   }
//
//   // Sign out function
//   const signOut = async () => {
//     try {
//       const currentPath = pathname
//
//       // Clear cookies first
//       clearCookie('token')
//       clearCookie('userType')
//       clearCookie('emailVerified')
//       clearCookie('isActive')
//       clearCookie('hasSignedIn')
//
//       // Sign out from Firebase
//       await auth.signOut()
//
//       // Clear state
//       setUser(null)
//       setUserType(null)
//       setPhotoURL(null)
//       setName(null)
//       setCreatedAt(null)
//       setLastLoggedIn(null)
//       setBio(null)
//       setPhone(null)
//       setIsVerified(false)
//       setUsername(null)
//       setCountry(null)
//       setPostalCode(null)
//       setCityState(null)
//       setIsSignedIn(false)
//       setIsActive(true)
//
//       // Navigate based on current route
//       if (currentPath.startsWith('/admin')) {
//         router.push('/signin/admin')
//       } else {
//         router.push('/signin/email')
//       }
//     } catch (error) {
//       console.error('Error signing out:', error)
//     }
//   }
//
//   // Clear any pending redirects when component unmounts
//   useEffect(() => {
//     return () => {
//       if (redirectTimeoutRef.current) {
//         clearTimeout(redirectTimeoutRef.current)
//       }
//     }
//   }, [])
//
//   useEffect(() => {
//     console.log('AuthProvider - Setting up auth listener')
//
//     // Give Firebase time to initialize
//     const initDelay = setTimeout(() => {
//       setInitialized(true)
//       console.log('AuthProvider - Firebase initialization complete')
//     }, 2000)
//
//     const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
//       console.log('AuthProvider - Auth state changed:', currentUser?.uid || 'null')
//       console.log('AuthProvider - Email verified:', currentUser?.emailVerified)
//       console.log('AuthProvider - Is initialized:', initialized)
//       console.log('AuthProvider - Current pathname:', pathname)
//
//       // Cancel any pending redirects
//       if (redirectTimeoutRef.current) {
//         clearTimeout(redirectTimeoutRef.current)
//         redirectTimeoutRef.current = null
//       }
//
//       // If Firebase hasn't initialized and no user, wait
//       if (!initialized && !currentUser) {
//         console.log('AuthProvider - Firebase not initialized, waiting...')
//         return
//       }
//
//       setLoading(true)
//       let userIsActive = false;
//
//       setUser(currentUser)
//       setIsSignedIn(!!currentUser)
//
//       if (currentUser) {
//         console.log('AuthProvider - Processing user:', currentUser.uid)
//
//         try {
//           // Reload user to get latest verification status
//           await currentUser.reload()
//           console.log('AuthProvider - User reloaded, email verified:', currentUser.emailVerified)
//
//           const token = await currentUser.getIdToken(true)
//           updateCookieImmediately('token', token)
//
//           const userDocRef = doc(db, 'users', currentUser.uid)
//           const userDoc = await getDoc(userDocRef)
//
//           if (userDoc.exists()) {
//             const userData = userDoc.data()
//             console.log('AuthProvider - User data:', userData?.publicMetadata?.userType)
//
//             userIsActive = userData?.isActive === true
//             setIsActive(userIsActive)
//             console.log('AuthProvider - User is active:', userIsActive)
//
//             setUserType(userData?.publicMetadata?.userType || null)
//             setBio(userData?.unsafeMetadata.bio || null)
//             setCreatedAt(userData?.createdAt || null)
//             setCreatedAt(userData?.lastLoggedIn || null)
//             setPhone(userData?.publicMetadata.bio || null)
//             setPhotoURL(userData?.photoURL || null)
//             setName(userData?.name || currentUser.displayName || null)
//             setUsername(userData?.username || null)
//
//             // Use Firebase email verification status
//             const emailVerified = currentUser.emailVerified
//             setIsVerified(emailVerified)
//
//             setCountry(userData?.publicMetadata?.country || null)
//             setCityState(userData?.publicMetadata?.cityState || null)
//             setPostalCode(userData?.publicMetadata?.postalCode || null)
//
//             // Set cookies for middleware immediately
//             updateCookieImmediately('userType', userData?.publicMetadata?.userType || '')
//             updateCookieImmediately('emailVerified', emailVerified.toString())
//             updateCookieImmediately('isActive', userIsActive.toString())
//             if (emailVerified) {
//               updateCookieImmediately('hasSignedIn', 'true')
//             }
//
//             // Update Firestore if email is verified but not reflected in database
//             if (emailVerified && !userData?.isVerified) {
//               await updateDoc(userDocRef, { isVerified: true })
//               console.log('AuthProvider - User verification status updated in Firestore')
//             }
//
//             // 🛡️ ADMIN SPECIAL HANDLING - Admins bypass ALL checks
//             if (userData?.publicMetadata?.userType === 'admin') {
//               console.log('🛡️ AuthProvider - Admin user detected, bypassing all redirect logic')
//               // Force admin to always be "active" in cookies and state for consistency
//               updateCookieImmediately('isActive', 'true')
//               setIsActive(true) // Override database value for admins
//
//               // If admin is on inactive page, redirect to dashboard
//               if (pathname === '/inactive') {
//                 console.log('🛡️ Admin on inactive page, redirecting to dashboard')
//                 router.replace('/admin/dashboard')
//               }
//
//               setLoading(false)
//               return // Exit early for admins
//             }
//
//             // 🚨 SPECIAL HANDLING FOR INACTIVE PAGE
//             if (pathname === '/inactive') {
//               console.log('🔒 User is on inactive page, checking if they should be here...')
//
//               // If user is on inactive page but is actually active, redirect to dashboard
//               if (userIsActive && emailVerified && isSignedIn) {
//                 console.log('🔒 Active user on inactive page, redirecting to dashboard')
//                 redirectTimeoutRef.current = setTimeout(() => {
//                   if (userData?.publicMetadata?.userType === 'instructor') {
//                     router.push('/instructor/dashboard')
//                   } else if (userData?.publicMetadata?.userType === 'student') {
//                     router.push('/student/dashboard')
//                   } else {
//                     router.push('/signin/email')
//                   }
//                 }, 100)
//               } else {
//                 console.log('🔒 Inactive user on inactive page, allowing access')
//               }
//
//               setLoading(false)
//               return // Exit early for inactive page handling
//             }
//
//             // INACTIVE USER HANDLING - Check this FIRST before other redirects
//             // BUT SKIP FOR ADMIN ROUTES TO PREVENT ADMIN LOCKOUT
//             if (!userIsActive && userData?.publicMetadata?.userType !== 'admin') {
//               console.log('AuthProvider - Non-admin user is inactive, checking route access...')
//               console.log('AuthProvider - Is public route:', isPublicRoute)
//               console.log('AuthProvider - Is inactive allowed route:', isInactiveAllowedRoute)
//               console.log('AuthProvider - Current pathname:', pathname)
//
//               // If user is inactive and not on inactive page, redirect to inactive page
//               if (!isInactiveAllowedRoute) {
//                 console.log('AuthProvider - Redirecting inactive user to /inactive')
//                 // Force immediate redirect without timeout
//                 router.replace('/inactive')
//                 setLoading(false)
//                 return
//               }
//
//               // If inactive user is already on inactive page, allow them to stay
//               if (isInactiveAllowedRoute) {
//                 console.log('AuthProvider - Inactive user on inactive page, allowing access')
//                 setLoading(false)
//                 return
//               }
//             }
//
//             // EMAIL VERIFICATION ENFORCEMENT LOGIC (only for active users)
//             if (userIsActive) {
//               console.log('AuthProvider - Checking verification enforcement for active user...')
//               console.log('AuthProvider - Email verified:', emailVerified)
//               console.log('AuthProvider - Is public route:', isPublicRoute)
//               console.log('AuthProvider - Is unverified allowed route:', isUnverifiedAllowedRoute)
//
//               // If user is not verified and trying to access protected routes
//               if (!emailVerified && !isPublicRoute && !isUnverifiedAllowedRoute) {
//                 console.log('AuthProvider - Redirecting unverified user to email verification')
//                 redirectTimeoutRef.current = setTimeout(() => {
//                   router.push('/emailverify')
//                 }, 100)
//                 setLoading(false)
//                 return
//               }
//
//               // If user is verified and on verification page, redirect to appropriate dashboard
//               if (emailVerified && pathname === '/emailverify') {
//                 console.log('AuthProvider - Verified user on verification page, redirecting to dashboard')
//                 redirectTimeoutRef.current = setTimeout(() => {
//                   if (userData?.publicMetadata?.userType === 'instructor') {
//                     router.push('/instructor/dashboard')
//                   } else if (userData?.publicMetadata?.userType === 'student') {
//                     router.push('/student/dashboard')
//                   }
//                 }, 100)
//                 setLoading(false)
//                 return
//               }
//
//               // Existing dashboard redirect logic for signin/signup pages
//               if ((pathname === '/signin/email' || pathname === '/signup/email') && emailVerified) {
//                 console.log('AuthProvider - Redirecting from signin/signup to dashboard')
//                 redirectTimeoutRef.current = setTimeout(() => {
//                   if (userData?.publicMetadata?.userType === 'instructor') {
//                     router.push('/instructor/dashboard')
//                   } else if (userData?.publicMetadata?.userType === 'student') {
//                     router.push('/student/dashboard')
//                   }
//                 }, 100)
//               }
//             }
//           } else {
//             console.log('AuthProvider - User document does not exist in Firestore')
//           }
//
//         } catch (error) {
//           console.error('AuthProvider - Error processing user:', error)
//         }
//
//       } else {
//         // No user signed in
//         console.log('AuthProvider - No user signed in')
//         console.log('AuthProvider - Current pathname:', pathname)
//         console.log('AuthProvider - Is public route:', isPublicRoute)
//
//         // Clear user data and cookies
//         setUserType(null)
//         setPhotoURL(null)
//         setName(null)
//         setBio(null)
//         setCreatedAt(null)
//         setPhone(null)
//         setIsVerified(false)
//         setUsername(null)
//         setCountry(null)
//         setCityState(null)
//         setIsActive(true)
//
//         // Clear cookies
//         clearCookie('token')
//         clearCookie('userType')
//         clearCookie('emailVerified')
//         clearCookie('isActive')
//         clearCookie('hasSignedIn')
//
//         // Only redirect if not already on a public route and Firebase is initialized
//         if (!isPublicRoute && !isInactiveAllowedRoute && initialized) {
//           console.log('AuthProvider - No user, redirecting to signin from:', pathname)
//
//           // Special handling for emailverify route after signout
//           if (pathname === '/emailverify') {
//             console.log('AuthProvider - User signed out from emailverify, redirecting to signin')
//             router.push('/signin/email')
//           } else if (pathname.startsWith('/admin')) {
//             console.log('AuthProvider - User signed out from admin route, redirecting to admin signin')
//             router.push('/signin/admin')
//           } else {
//             redirectTimeoutRef.current = setTimeout(() => {
//               router.push('/signin/email')
//             }, 100)
//           }
//         }
//       }
//
//       setLoading(false)
//     })
//
//     return () => {
//       unsubscribe()
//       clearTimeout(initDelay)
//       if (redirectTimeoutRef.current) {
//         clearTimeout(redirectTimeoutRef.current)
//       }
//     }
//   }, [router, pathname, isPublicRoute, isUnverifiedAllowedRoute, isInactiveAllowedRoute, initialized, isSignedIn])
//
//   // 🚨 BACKUP MECHANISM: Watch isActive state changes and force redirect
//   useEffect(() => {
//     if (!user?.uid || loading) return
//
//     // ADMIN PROTECTION - Never redirect admins
//     if (userType === 'admin') {
//       console.log('🛡️ BACKUP MECHANISM - Admin detected, skipping inactive checks')
//       return
//     }
//
//     // If user becomes inactive and is not on allowed routes, force redirect
//     if (!isActive && !isInactiveAllowedRoute && !isPublicRoute) {
//       console.log('🔄 BACKUP REDIRECT - isActive state changed to false, forcing redirect')
//       window.location.href = '/inactive'
//       return
//     }
//
//     // If user becomes active and is on inactive page, force redirect to dashboard
//     if (isActive && pathname === '/inactive' && userType) {
//       console.log('🔄 BACKUP REDIRECT - isActive state changed to true, forcing dashboard redirect')
//       let dashboardUrl = '/signin/email'
//       if (userType === 'admin') {
//         dashboardUrl = '/admin/dashboard'
//       } else if (userType === 'instructor') {
//         dashboardUrl = '/instructor/dashboard'
//       } else if (userType === 'student') {
//         dashboardUrl = '/student/dashboard'
//       }
//       window.location.href = dashboardUrl
//       return
//     }
//   }, [isActive, pathname, user, loading, isInactiveAllowedRoute, isPublicRoute, userType])
//
//   // 🚨 VISIBILITY CHANGE HANDLER: Check status when user returns to tab
//   useEffect(() => {
//     if (!user?.uid) return
//
//     const handleVisibilityChange = async () => {
//       if (document.visibilityState === 'visible' && user) {
//         console.log('🔍 Page became visible, checking user status...')
//
//         // Skip visibility checks for admins
//         if (userType === 'admin') {
//           console.log('🛡️ VISIBILITY CHECK - Admin detected, skipping status check')
//           return
//         }
//
//         try {
//           const userDocRef = doc(db, 'users', user.uid)
//           const userDoc = await getDoc(userDocRef)
//
//           if (userDoc.exists()) {
//             const userData = userDoc.data()
//             const currentIsActive = userData?.isActive === true
//
//             console.log('🔍 Current isActive from DB:', currentIsActive)
//             console.log('🔍 Current isActive from state:', isActive)
//
//             if (currentIsActive !== isActive) {
//               console.log('🔍 Status mismatch detected, updating...')
//               setIsActive(currentIsActive)
//               updateCookieImmediately('isActive', currentIsActive.toString())
//
//               // Force redirect if needed (non-admins only)
//               if (!currentIsActive && pathname !== '/inactive') {
//                 console.log('🔍 Forcing redirect to inactive page')
//                 window.location.href = '/inactive'
//               } else if (currentIsActive && pathname === '/inactive') {
//                 console.log('🔍 Forcing redirect to dashboard')
//                 const userType = userData?.publicMetadata?.userType
//                 let dashboardUrl = '/signin/email'
//                 if (userType === 'admin') {
//                   dashboardUrl = '/admin/dashboard'
//                 } else if (userType === 'instructor') {
//                   dashboardUrl = '/instructor/dashboard'
//                 } else if (userType === 'student') {
//                   dashboardUrl = '/student/dashboard'
//                 }
//                 window.location.href = dashboardUrl
//               }
//             }
//           }
//         } catch (error) {
//           console.error('🔍 Error checking user status on visibility change:', error)
//         }
//       }
//     }
//
//     document.addEventListener('visibilitychange', handleVisibilityChange)
//
//     return () => {
//       document.removeEventListener('visibilitychange', handleVisibilityChange)
//     }
//   }, [user, isActive, pathname, userType])
//
//   // Real-time user data updates + Email verification checking
//   useEffect(() => {
//     if (!user?.uid) return
//
//     const unsub = onSnapshot(doc(db, 'users', user.uid), async (docSnap) => {
//       const data = docSnap.data()
//
//       if (!data) return
//
//       const newIsActive = data?.isActive === true
//       const currentUserType = data?.publicMetadata?.userType
//
//       console.log('🔥 REAL-TIME UPDATE - isActive changed from', isActive, 'to', newIsActive)
//       console.log('🔥 User type:', currentUserType)
//       console.log('🔥 Current pathname:', pathname)
//
//       // 🛡️ ADMIN PROTECTION - Never redirect admins, just update state silently
//       if (currentUserType === 'admin') {
//         console.log('🛡️ ADMIN PROTECTION - Admin user detected, updating state silently without redirects')
//         setIsActive(true) // Always keep admin as active in state
//         updateCookieImmediately('isActive', 'true') // Always keep admin cookie as active
//
//         // If admin somehow ends up on inactive page, redirect them
//         if (pathname === '/inactive') {
//           console.log('🛡️ Admin on inactive page, redirecting to dashboard')
//           window.location.href = '/admin/dashboard'
//         }
//         return // Exit early, no other redirects for admins
//       }
//
//       // 🚨 SPECIAL HANDLING IF USER IS ON INACTIVE PAGE
//       if (pathname === '/inactive') {
//         console.log('🔒 User is on inactive page during real-time update')
//
//         // Update state regardless
//         setIsActive(newIsActive)
//         updateCookieImmediately('isActive', newIsActive.toString())
//
//         // If user became active while on inactive page, redirect to dashboard
//         if (newIsActive) {
//           console.log('🔒 User became active while on inactive page, redirecting to dashboard')
//           let dashboardUrl = '/signin/email' // fallback
//           if (currentUserType === 'instructor') {
//             dashboardUrl = '/instructor/dashboard'
//           } else if (currentUserType === 'student') {
//             dashboardUrl = '/student/dashboard'
//           }
//
//           console.log('🔒 Redirecting to:', dashboardUrl)
//           window.location.href = dashboardUrl
//         } else {
//           console.log('🔒 User is still inactive, staying on inactive page')
//         }
//         return // Exit early for inactive page
//       }
//
//       // IMMEDIATE STATE AND COOKIE UPDATE (for non-admins not on inactive page)
//       setIsActive(newIsActive)
//       updateCookieImmediately('isActive', newIsActive.toString())
//
//       // IMMEDIATE REDIRECT FOR INACTIVE USERS - NON-ADMINS ONLY
//       if (!newIsActive) {
//         console.log('🚨 IMMEDIATE INACTIVE REDIRECT - Non-admin user became inactive, forcing redirect to /inactive')
//         console.log('🚨 User type:', currentUserType)
//
//         // Clear any pending timeouts
//         if (redirectTimeoutRef.current) {
//           clearTimeout(redirectTimeoutRef.current)
//           redirectTimeoutRef.current = null
//         }
//
//         // Force immediate redirect - no checks, no conditions
//         window.location.href = '/inactive'
//         return
//       }
//
//       console.log('✅ Real-time update processed - no redirect needed')
//     })
//
//     return () => unsub()
//   }, [user, pathname, isActive])
//
//   // Auto-check email verification status every 3 seconds when on verification page
//   useEffect(() => {
//     if (!user || pathname !== '/emailverify' || !user.uid) {
//       console.log('AuthProvider - Skipping auto-check:', { hasUser: !!user, pathname, hasUid: !!user?.uid })
//       return
//     }
//
//     console.log('AuthProvider - Starting auto-verification check for:', user.email)
//
//     const checkVerification = async () => {
//       try {
//         console.log('AuthProvider - Checking verification status...')
//
//         // Force reload user from Firebase
//         await user.reload()
//
//         const currentVerificationStatus = user.emailVerified
//         console.log('AuthProvider - Current verification status:', currentVerificationStatus)
//         console.log('AuthProvider - Previous verification status:', isVerified)
//
//         if (currentVerificationStatus && !isVerified) {
//           console.log('AuthProvider - Email verified! Starting sign out process...')
//
//           try {
//             // Update Firestore first
//             const userDocRef = doc(db, 'users', user.uid)
//             await updateDoc(userDocRef, { isVerified: true })
//             console.log('AuthProvider - Firestore updated with verification status')
//
//             // Sign out the user and redirect immediately
//             await auth.signOut()
//             console.log('AuthProvider - User signed out successfully')
//
//             // Force redirect to signin page
//             setTimeout(() => {
//               console.log('AuthProvider - Forcing redirect to signin')
//               router.push('/signin/email')
//             }, 100)
//
//           } catch (signOutError) {
//             console.error('AuthProvider - Error during sign out:', signOutError)
//           }
//         }
//       } catch (error) {
//         console.error('AuthProvider - Auto-check verification error:', error)
//       }
//     }
//
//     // Check immediately when component mounts
//     checkVerification()
//
//     // Then check every 3 seconds
//     const interval = setInterval(checkVerification, 3000)
//
//     return () => {
//       console.log('AuthProvider - Cleaning up verification check interval')
//       clearInterval(interval)
//     }
//   }, [user, pathname, isVerified, router])
//
//   // Show loading screen while checking authentication
//   if (loading || !initialized) {
//     return (
//       <div className="min-h-screen flex items-center justify-center bg-gray-900">
//         <div className="text-center">
//           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
//           <p className="text-white">
//             {!initialized ? 'Initializing...' : 'Loading...'}
//           </p>
//           <p className="text-xs text-gray-400 mt-2">
//             Current route: {pathname}
//           </p>
//         </div>
//       </div>
//     )
//   }
//
//   return (
//     <AuthContext.Provider
//       value={{
//         user,
//         username,
//         isSignedIn,
//         isVerified,
//         userType,
//         loading,
//         country,
//         cityState,
//         photoURL,
//         name,
//         signOut,
//         setCityState,
//         setCountry,
//         postalCode,
//         setPostalCode,
//         setPhotoURL,
//         setUser,
//         setUserType,
//         setName,
//         setUsername,
//         bio,
//         setBio,
//         phone,
//         setPhone,
//         createdAt,
//         lastLoggedIn
//       }}
//     >
//       {children}
//     </AuthContext.Provider>
//   )
// }
//
// export const useAuth = () => {
//   const context = useContext(AuthContext)
//   if (!context) {
//     throw new Error('useAuth must be used within an AuthProvider')
//   }
//   return context
// }
