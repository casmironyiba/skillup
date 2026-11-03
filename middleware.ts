import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth/token'

const PUBLIC_PATHS = new Set([
  '/',
  '/landing',
  '/signin',
  '/signup',
  '/forgot-password',
])

// 'true' / 'false' / not set (unknown)
const flag = (v?: string) => (v === 'true' ? true : v === 'false' ? false : null)

const dashboardFor = (role?: string) =>
  role === 'admin' ? '/admin/dashboard'
  : role === 'instructor' ? '/instructor/dashboard'
  : role === 'student' ? '/student/dashboard'
  : '/signin'

const noCache = (res: NextResponse) => {
  res.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
  return res
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname

  // The role comes from the signed session cookie; the cookies below are only UX hints
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)
  const role = session?.role
  const signedIn = !!session

  const verified = flag(request.cookies.get('emailVerified')?.value)
  const active = role === 'admin' ? true : flag(request.cookies.get('isActive')?.value) // admins are never inactive
  const hasSignedIn = request.cookies.get('hasSignedIn')?.value === 'true'

  const isPublicPath = PUBLIC_PATHS.has(path)
  const isEmailVerifyPath = path === '/emailverify'
  const isInactivePath = path === '/inactive'
  const isProtectedPath =
    path.startsWith('/admin') || path.startsWith('/instructor') || path.startsWith('/student')

  const redirect = (to: string) => noCache(NextResponse.redirect(new URL(to, request.url)))
  const next = () => noCache(NextResponse.next())

  // 🛡️ Admins: full bypass
  if (role === 'admin') {
    if (path.startsWith('/admin')) return next()
    if ((isPublicPath || isEmailVerifyPath) && verified === true && hasSignedIn) return redirect('/admin/dashboard')
    if (isInactivePath) return redirect('/admin/dashboard')
    return next()
  }

  // Signed out
  if (!signedIn) {
    if (isPublicPath || isEmailVerifyPath) return next()
    return redirect('/signin')
  }

  // 1-3. Inactive accounts may only see public pages and /inactive
  if (active === false) {
    if (isPublicPath || isInactivePath) return next()
    return redirect('/inactive')
  }

  // 4. Active account sitting on /inactive: send it to its dashboard
  if (isInactivePath) {
    if (verified === true && active === true && hasSignedIn) return redirect(dashboardFor(role))
    return next()
  }

  // 6. Email verification
  if (verified === false && isProtectedPath) return redirect('/emailverify')

  // 6-7. Verified users don't need /emailverify or the sign-in pages
  if (verified === true && hasSignedIn && (isEmailVerifyPath || isPublicPath)) {
    const target = dashboardFor(role)
    if (target !== path) return redirect(target)
  }

  // 8-9. Role gates (now based on the signed role). Wrong role goes to its own dashboard
  if (path.startsWith('/admin') && role !== 'admin') return redirect(dashboardFor(role))
  if (path.startsWith('/instructor') && role !== 'instructor') return redirect(dashboardFor(role))
  if (path.startsWith('/student') && role !== 'student') return redirect(dashboardFor(role))

  return next()
}

export const config = {
  matcher: [
    // '/',
    '/landing',
    '/signin',
    '/signup',
    '/emailverify',
    '/inactive',
    '/admin/:path*',
    '/instructor/:path*',
    '/student/:path*',
    '/forgot-password',
  ],
}
