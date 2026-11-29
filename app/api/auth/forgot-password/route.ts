// app/api/auth/forgot-password/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createHash, randomBytes } from 'crypto'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import PasswordReset from '@/models/PasswordReset'
import { appUrl, sendPasswordResetEmail } from '@/lib/email'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RESET_PATH = process.env.NEXT_PUBLIC_RESET_PATH || '/resetpassword' // the page that holds <ResetPassword />
const EXPIRES_MINUTES = 60
const HOUR = 3_600_000

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!EMAIL_RE.test(email)) return NextResponse.json({ message: 'Enter a valid email address.', code: 'invalid_email' }, { status: 400 })

  // The answer is always the same, whether or not an account exists, so this form can't be used to find out who has one.
  const ok = NextResponse.json({ success: true })

  try {
    await connectDB()

    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
    const ipHash = createHash('sha256').update(`${ip}:${process.env.CONTACT_IP_SALT || ''}`).digest('hex').slice(0, 32)
    const since = new Date(Date.now() - HOUR)

    if ((await PasswordReset.countDocuments({ ipHash, createdAt: { $gte: since } })) >= 10) {
      return NextResponse.json({ message: 'Too many requests. Wait a few minutes and try again.', code: 'rate_limited' }, { status: 429 })
    }

    const user = await User.findOne({ email }).select('name username email').lean<any>()
    if (!user) return ok

    const userId = String(user._id)
    if ((await PasswordReset.countDocuments({ userId, createdAt: { $gte: since } })) >= 3) return ok // quietly stop after 3 an hour

    // A new request cancels any link that's still open
    await PasswordReset.updateMany({ userId, usedAt: null }, { $set: { usedAt: new Date() } })

    const token = randomBytes(32).toString('hex')
    await PasswordReset.create({
      userId,
      tokenHash: createHash('sha256').update(token).digest('hex'), // only the hash is stored
      expiresAt: new Date(Date.now() + EXPIRES_MINUTES * 60_000),
      ipHash,
    })

    const url = `${appUrl()}${RESET_PATH}?token=${token}`
    // Failures are logged for you, not shown to the visitor (that would reveal that the account exists)
    const sent = await sendPasswordResetEmail(user.email, user.name || user.username || '', url, EXPIRES_MINUTES)
    if (!sent) console.error('[forgot-password] the reset email was not sent. Check RESEND_API_KEY and EMAIL_FROM.')
    return ok
  } catch (err) {
    console.error('[forgot-password POST]', err)
    return ok
  }
}


