// app/api/auth/resend-verification/route.ts
import { NextResponse } from 'next/server'
import crypto from 'crypto'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session' // adjust to this file's actual name
import { sendVerificationEmail } from '@/lib/email'

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000
const MIN_GAP_MS = 30_000

export async function POST() {
  try {
    const userId = await getSessionUserId()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const user = await User.findById(userId)
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (user.isEmailVerified) return NextResponse.json({ ok: true })

    const expiry = user.verifyTokenExpiry ? new Date(user.verifyTokenExpiry) : null
    const issuedAt = expiry ? expiry.getTime() - TOKEN_TTL_MS : 0
    if (Date.now() - issuedAt < MIN_GAP_MS) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
    }

    user.verifyToken = crypto.randomBytes(32).toString('hex')
    user.verifyTokenExpiry = new Date(Date.now() + TOKEN_TTL_MS)
    await user.save()
    console.log('[resend] token saved', !!user.verifyToken)

    const sent = await sendVerificationEmail(user.email, user.name || 'there', user.verifyToken)
    console.log('[resend] sent =', sent)

    if (!sent && process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: 'Email failed' }, { status: 502 })
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[resend-verification] failed:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// export async function POST() {
//   const userId = await getSessionUserId()
//   if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//
//   await connectDB()
//   const user = await User.findById(userId)
//   if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
//   if (user.isEmailVerified) return NextResponse.json({ ok: true })
//
//   const issuedAt = user.verifyTokenExpiry ? user.verifyTokenExpiry.getTime() - TOKEN_TTL_MS : 0
//   if (Date.now() - issuedAt < MIN_GAP_MS) {
//     return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
//   }
//
//   user.verifyToken = crypto.randomBytes(32).toString('hex')
//   user.verifyTokenExpiry = new Date(Date.now() + TOKEN_TTL_MS)
//   await user.save()
//
//   const sent = await sendVerificationEmail(
//     user.email,
//     user.name  || 'there', // use whichever name field your schema has
//     user.verifyToken
//   )
//
//   // Without RESEND_API_KEY the helper only logs the link and returns false, which is fine in dev
//   if (!sent && process.env.RESEND_API_KEY) {
//     return NextResponse.json({ error: 'Email failed' }, { status: 502 })
//   }
//   return NextResponse.json({ ok: true })
// }
//
