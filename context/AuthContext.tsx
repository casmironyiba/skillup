'use client'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import type { IUser } from '@/types/user'

interface AuthContextType {
  userData: IUser | null
  user: IUser | null // alias of userData, kept for backward compatibility
  username: string | null
  isSignedIn: boolean
  isVerified: boolean
  isActive: boolean
  userType: string | null
  createdAt: string | null
  lastLoggedIn: string | null
  // publicMetadata: any | null
  loading: boolean
  photoURL: string | null
  name: string | null
  phone: string | null
  // country: string | null
  // cityState: string | null
  // postalCode: string | null
  // bio: string | null
  setPhone: React.Dispatch<React.SetStateAction<string | null>>
  // setPostalCode: React.Dispatch<React.SetStateAction<string | null>>
  // setBio: React.Dispatch<React.SetStateAction<string | null>>
  // setCityState: React.Dispatch<React.SetStateAction<string | null>>
  // setCountry: React.Dispatch<React.SetStateAction<string | null>>
  setPhotoURL: React.Dispatch<React.SetStateAction<string | null>>
  setUserType: React.Dispatch<React.SetStateAction<string | null>>
  setName: React.Dispatch<React.SetStateAction<string | null>>
  setUsername: React.Dispatch<React.SetStateAction<string | null>>
  signOut: (redirectTo?: string) => Promise<void>
  updateUser: (updatedUser: IUser) => void
  refreshUserData: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const PUBLIC_ROUTES = ['/signin', '/signup', '/forgot-password', '/', '/landing']
const UNVERIFIED_ALLOWED_ROUTES = ['/emailverify']
const INACTIVE_ALLOWED_ROUTES = ['/inactive']
const STATUS_POLL_MS = 15_000
const VERIFY_POLL_MS = 3_000

// Segment-aware match: '/' only matches the root, '/signin' matches '/signin' and '/signin/...'
const matches = (routes: string[], pathname: string) =>
  routes.some((r) => pathname === r || (r !== '/' && pathname.startsWith(r + '/')))

function dashboardFor(type: string | null | undefined) {
  if (type === 'admin') return '/admin/dashboard'
  if (type === 'instructor') return '/instructor/dashboard'
  if (type === 'student') return '/student/dashboard'
  return '/signin'
}

// Readable cookies for your middleware (same names as before)
const setCookie = (name: string, value: string) => {
  if (typeof document !== 'undefined') document.cookie = `${name}=${value}; path=/; max-age=3600`
}
const clearCookie = (name: string) => {
  if (typeof document !== 'undefined') document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT`
}
const COOKIES = ['token', 'userType', 'emailVerified', 'isActive', 'hasSignedIn']

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [userData, setUserData] = useState<IUser | null>(null)
  const [photoURL, setPhotoURL] = useState<string | null>(null)
  const [userType, setUserType] = useState<string | null>(null)
  const [createdAt, setCreatedAt] = useState<string | null>(null)
  const [lastLoggedIn, setLastLoggedIn] = useState<string | null>(null)
  const [phone, setPhone] = useState<string | null>(null)
  const [name, setName] = useState<string | null>(null)
  // const [bio, setBio] = useState<string | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  // const [country, setCountry] = useState<string | null>(null)
  // const [postalCode, setPostalCode] = useState<string | null>(null)
  // const [cityState, setCityState] = useState<string | null>(null)
  const [isVerified, setIsVerified] = useState(false)
  const [isActive, setIsActive] = useState(true)
  const [loading, setLoading] = useState(true)
  const [initialized, setInitialized] = useState(false)

  const router = useRouter()
  const pathname = usePathname()

  const clearUserState = useCallback(() => {
    setUserData(null)
    setUserType(null)
    setPhotoURL(null)
    setName(null)
    // setBio(null)
    setCreatedAt(null)
    setLastLoggedIn(null)
    setPhone(null)
    setUsername(null)
    // setCountry(null)
    // setCityState(null)
    // setPostalCode(null)
    setIsVerified(false)
    setIsActive(true)
    COOKIES.forEach(clearCookie)
  }, [])

  const applyUser = useCallback((u: IUser) => {
    const type = u?.userType || null
    const active = type === 'admin' ? true : u?.isActive === true // admins are never locked out
    const verified = u?.isEmailVerified === true

    setUserData(u)
    setUserType(type)
    // setBio(u?.publicMetadata?.bio || u?.unsafeMetadata?.bio || null)
    setCreatedAt(u?.createdAt || null)
    setLastLoggedIn(u?.lastLoggedIn || null)
    setPhone(u?.phone || null)
    setPhotoURL(u?.photoURL || null)
    setName(u?.name || null)
    setUsername(u?.username || null)
    // setCountry(u?.publicMetadata?.country || null)
    // setCityState(u?.publicMetadata?.cityState || null)
    // setPostalCode(u?.publicMetadata?.postalCode || null)
    setIsVerified(verified)
    setIsActive(active)

    setCookie('userType', type || '')
    setCookie('isActive', String(active))
    setCookie('emailVerified', String(verified))
    if (verified) setCookie('hasSignedIn', 'true')
  }, [])

  // Fetch the current user from the session cookie
  const loadUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' })
      if (res.status === 401) {
        clearUserState()
        return
      }
      if (!res.ok) return // transient server error: keep current state
      const { user } = await res.json()
      if (user) applyUser(user as IUser)
    } catch (error) {
      console.error('AuthProvider - failed to load user:', error) // offline: keep current state
    }
  }, [applyUser, clearUserState])

  const updateUser = useCallback((u: IUser) => applyUser(u), [applyUser])
  const refreshUserData = useCallback(async () => { await loadUser() }, [loadUser])

  const signOut = useCallback(
    async (redirectTo?: string) => {
      try {
        await fetch('/api/auth/signout', { method: 'POST' })
      } catch (error) {
        console.error('Error signing out:', error)
      }
      clearUserState()
      router.push(redirectTo ?? '/signin')
    },
    [router, clearUserState]
  )

  // 1. Initial session check
  useEffect(() => {
    loadUser().finally(() => {
      setLoading(false)
      setInitialized(true)
    })
  }, [loadUser])

  // 2. All routing decisions, in one place
  useEffect(() => {
    if (!initialized) return

    const isPublicRoute = matches(PUBLIC_ROUTES, pathname)
    const isUnverifiedAllowedRoute = matches(UNVERIFIED_ALLOWED_ROUTES, pathname)
    const isInactiveAllowedRoute = matches(INACTIVE_ALLOWED_ROUTES, pathname)
    const go = (to: string, replace = false) => {
      if (to !== pathname) replace ? router.replace(to) : router.push(to)
    }

    // Signed out
    if (!userData) {
      if (!isPublicRoute && !isInactiveAllowedRoute) go('/signin')
      return
    }

    // Admins bypass every check
    if (userType === 'admin') {
      if (pathname === '/inactive') go('/admin/dashboard', true)
      return
    }

    // On the inactive page: leave only if the account is active and verified
    if (pathname === '/inactive') {
      if (isActive && isVerified) go(dashboardFor(userType), true)
      return
    }

    // Inactive accounts are sent to /inactive first
    if (!isActive) {
      go('/inactive', true)
      return
    }

    // Active accounts: email verification rules
    if (!isVerified && !isPublicRoute && !isUnverifiedAllowedRoute) {
      go('/emailverify')
      return
    }
    if (isVerified && (pathname === '/emailverify' || pathname === '/signin' || pathname === '/signup')) {
      go(dashboardFor(userType))
    }
  }, [initialized, userData, userType, isActive, isVerified, pathname, router])

  // 3. Replaces onSnapshot + visibilitychange: re-check status on an interval and on tab focus
  useEffect(() => {
    if (!initialized || !userData || userType === 'admin' || pathname === '/emailverify') return

    const refresh = () => {
      if (document.visibilityState === 'visible') loadUser()
    }
    const id = setInterval(refresh, STATUS_POLL_MS)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [initialized, userData, userType, pathname, loadUser])

  // 4. Email verification page: poll until verified, then sign out and send to sign-in (as before)
  useEffect(() => {
    if (!initialized || !userData || isVerified || pathname !== '/emailverify') return

    let stopped = false
    const check = async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' })
        if (!res.ok || stopped) return
        const { user } = await res.json()
        if (user?.isEmailVerified && !stopped) {
          stopped = true
          await signOut('/signin')
        }
      } catch (error) {
        console.error('AuthProvider - verification check failed:', error)
      }
    }

    check()
    const id = setInterval(check, VERIFY_POLL_MS)
    return () => {
      stopped = true
      clearInterval(id)
    }
  }, [initialized, userData, isVerified, pathname, signOut])

  if (loading || !initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">{!initialized ? 'Initializing...' : 'Loading...'}</p>
          <p className="text-xs text-gray-400 mt-2">Current route: {pathname}</p>
        </div>
      </div>
    )
  }

  return (
    <AuthContext.Provider
      value={{
        userData,
        user: userData,
        username,
        isSignedIn: !!userData,
        isVerified,
        isActive,
        userType,
        createdAt,
        lastLoggedIn,
        // publicMetadata: userData?.publicMetadata ?? null,
        loading,
        photoURL,
        name,
        phone,
        // country,
        // cityState,
        // postalCode,
        // bio,
        setPhone,
        // setPostalCode,
        // setBio,
        // setCityState,
        // setCountry,
        setPhotoURL,
        setUserType,
        setName,
        setUsername,
        signOut,
        updateUser,
        refreshUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
