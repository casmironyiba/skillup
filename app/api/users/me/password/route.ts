import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session'

const MIN_LEN = 8
const MAX_LEN = 72 // bcrypt ignores anything past 72 bytes

// Basic throttle on wrong current-password guesses. It is per server instance;
// use Redis/Upstash if you run several instances and want a hard limit.
const failures = new Map<string, { count: number; resetAt: number }>()
const MAX_FAILS = 5
const WINDOW_MS = 15 * 60 * 1000

function isBlocked(id: string) {
  const f = failures.get(id)
  if (!f) return false
  if (Date.now() > f.resetAt) {
    failures.delete(id)
    return false
  }
  return f.count >= MAX_FAILS
}

function recordFailure(id: string) {
  const f = failures.get(id)
  if (!f || Date.now() > f.resetAt) failures.set(id, { count: 1, resetAt: Date.now() + WINDOW_MS })
  else f.count++
}

async function sessionId() {
  const id = await getSessionUserId()
  return id && mongoose.Types.ObjectId.isValid(String(id)) ? String(id) : null
}

// GET: does this account have a password? (Google-only accounts do not)
export async function GET() {
  try {
    const userId = await sessionId()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const user = await User.findById(userId).select('+password').lean<any>()
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    return NextResponse.json({ hasPassword: !!user.password })
  } catch (error) {
    console.error('Error checking password status:', error)
    return NextResponse.json({ error: 'Failed to load security settings' }, { status: 500 })
  }
}

// PATCH { currentPassword, newPassword }
export async function PATCH(req: Request) {
  try {
    const userId = await sessionId()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json().catch(() => null)
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : ''
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : ''

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Current and new password are required' }, { status: 400 })
    }
    if (newPassword.length < MIN_LEN || newPassword.length > MAX_LEN) {
      return NextResponse.json(
        { error: `New password must be ${MIN_LEN}-${MAX_LEN} characters` },
        { status: 400 }
      )
    }

    if (isBlocked(userId)) {
      return NextResponse.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 })
    }

    await connectDB()
    const user = await User.findById(userId).select('+password')
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (!user.password) {
      return NextResponse.json(
        { error: 'Your account signs in with Google, so there is no password to change' },
        { status: 400 }
      )
    }

    // 400, not 401, so a client-side "logout on 401" handler is not triggered by a typo
    if (!(await bcrypt.compare(currentPassword, user.password))) {
      recordFailure(userId)
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 })
    }
    if (await bcrypt.compare(newPassword, user.password)) {
      return NextResponse.json({ error: 'New password must be different from the current one' }, { status: 400 })
    }

    user.password = await bcrypt.hash(newPassword, 12)
    await user.save()
    failures.delete(userId)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error changing password:', error)
    return NextResponse.json({ error: 'Failed to change password' }, { status: 500 })
  }
}
