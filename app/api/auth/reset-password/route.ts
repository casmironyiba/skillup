// app/api/auth/reset-password/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import PasswordReset from '@/models/PasswordReset'
import { hashPassword, MAX_PASSWORD, MIN_PASSWORD } from '@/lib/password'
import { sendPasswordChangedEmail } from '@/lib/email'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const hashToken = (t: string) => createHash('sha256').update(t).digest('hex')
const invalid = () => NextResponse.json({ valid: false, message: 'This reset link has expired or was already used.', code: 'invalid_token' }, { status: 400 })

async function findOpenReset(token: unknown) {
  if (typeof token !== 'string' || token.length < 32 || token.length > 128) return null
  return PasswordReset.findOne({ tokenHash: hashToken(token), usedAt: null, expiresAt: { $gt: new Date() } }).lean<any>()
}

/* GET: is this link still good? (the page calls this before showing the form) */
export async function GET(req: NextRequest) {
  try {
    await connectDB()
    const reset = await findOpenReset(req.nextUrl.searchParams.get('token'))
    if (!reset) return invalid()
    const user = await User.findById(reset.userId).select('email').lean<any>()
    if (!user) return invalid()
    return NextResponse.json({ valid: true, email: user.email })
  } catch (err) {
    console.error('[reset-password GET]', err)
    return NextResponse.json({ message: 'Could not check the link.', code: 'server_error' }, { status: 500 })
  }
}

/* POST: set the new password */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    const password = typeof body?.password === 'string' ? body.password : ''
    if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
      return NextResponse.json({ message: `Choose a password between ${MIN_PASSWORD} and ${MAX_PASSWORD} characters.`, code: 'weak_password' }, { status: 400 })
    }

    await connectDB()
    const reset = await findOpenReset(body?.token)
    if (!reset) return invalid()

    // Use the link up first, atomically, so two quick submissions can't both succeed
    const claimed = await PasswordReset.findOneAndUpdate({ _id: reset._id, usedAt: null }, { $set: { usedAt: new Date() } })
    if (!claimed) return invalid()

    const user = await User.findById(reset.userId).select('name username email').lean<any>()
    if (!user) return invalid()

    await User.updateOne({ _id: user._id }, { $set: { password: await hashPassword(password) } })

    // Heads-up email, best effort
    sendPasswordChangedEmail(user.email, user.name || user.username || '').catch((e) => console.error('[reset-password] confirmation email failed', e))

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[reset-password POST]', err)
    return NextResponse.json({ message: 'Could not update your password. Try again.', code: 'server_error' }, { status: 500 })
  }
}
