import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session'

export type AdminUser = { id: string; name: string; email: string }
export type AdminAuth = { user: AdminUser } | { response: NextResponse }

// Returns { user } for an admin, or { response } with a ready-made error.
export async function requireAdminUser(): Promise<AdminAuth> {
  const userId = await getSessionUserId()
  if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }

  await connectDB()

  const user = await User.findById(userId).select('name email userType isActive').lean<any>()

  const isAdmin =
    !!user &&
    user.isActive !== false &&
    String(user.userType ?? '').trim().toLowerCase() === 'admin'

  if (!isAdmin) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[requireAdmin] 403', {
        sessionUserId: String(userId),
        userFound: !!user,
        userType: user?.userType,
        isActive: user?.isActive,
      })
    }
    return { response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }

  return { user: { id: String(user._id), name: user.name ?? '', email: user.email ?? '' } }
}

// Yes/no version: returns an error response, or null when the caller is an admin.
export async function requireAdmin(): Promise<NextResponse | null> {
  const auth = await requireAdminUser()
  return 'response' in auth ? auth.response : null
}

// // lib/auth/requireAdmin.ts
// import { NextResponse } from 'next/server'
// import mongoose from 'mongoose'
// import connectDB from '@/lib/connectDB'
// import User from '@/models/User'
// import { getSessionUserId } from '@/lib/auth/session'
//
// // Returns a ready-made error response, or null when the caller is an admin.
// export async function requireAdmin(): Promise<NextResponse | null> {
//   const userId = await getSessionUserId()
//   if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//
//   if (!mongoose.Types.ObjectId.isValid(String(userId))) {
//     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//   }
//
//   await connectDB() // safe to call repeatedly; no longer depends on the caller
//
//   const user = await User.findById(userId).select('userType isActive').lean<any>()
//
//   const isAdmin =
//     !!user &&
//     user.isActive !== false &&
//     String(user.userType ?? '').trim().toLowerCase() === 'admin'
//
//   if (!isAdmin) {
//     if (process.env.NODE_ENV !== 'production') {
//       console.warn('[requireAdmin] 403', {
//         sessionUserId: String(userId),
//         userFound: !!user,
//         userType: user?.userType,
//         isActive: user?.isActive,
//       })
//     }
//     return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
//   }
//
//   return null
// }
//
