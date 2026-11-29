// app/api/reports/route.ts
// Lets a signed-in user send a report or, when their account is deactivated, a reactivation request.
// Who they are comes from the session and the database, never from what the browser says.
import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import Report from '@/models/Report'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const DAY = 86_400_000

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const me = await getSessionUserId()
    if (!me) return NextResponse.json({ message: 'Please sign in to send this.' }, { status: 401 })

    const body = await req.json().catch(() => null)
    const message = typeof body?.message === 'string' ? body.message.trim() : ''
    const kind = body?.kind === 'reactivation' ? 'reactivation' : 'report'

    if (message.length < 10) return NextResponse.json({ message: 'Please write at least 10 characters so we can help.', errors: { message: 'Write at least 10 characters' } }, { status: 400 })
    if (message.length > 2000) return NextResponse.json({ message: 'That’s too long. Keep it under 2000 characters.', errors: { message: 'Keep it under 2000 characters' } }, { status: 400 })

    const user = await User.findById(me).select('name username email isActive').lean<any>()
    if (!user) return NextResponse.json({ message: 'We couldn’t find your account.' }, { status: 404 })

    // Only deactivated accounts can ask to be reactivated
    if (kind === 'reactivation' && user.isActive !== false) {
      return NextResponse.json({ message: 'Your account is already active.' }, { status: 400 })
    }

    // One open request at a time, and a daily cap, so the admin inbox can't be flooded
    const since = new Date(Date.now() - DAY)
    const identity = { $or: [{ uid: String(me) }, ...(user.email ? [{ email: String(user.email).toLowerCase() }] : [])] }
    const open = await Report.exists({ ...identity, kind, resolved: { $ne: true } })
    if (open) {
      return NextResponse.json(
        { message: kind === 'reactivation' ? 'You already have a request waiting for review. We’ll get back to you soon.' : 'You already have a report waiting for review.', duplicate: true },
        { status: 409 }
      )
    }
    const recent = await Report.countDocuments({ ...identity, createdAt: { $gte: since } })
    if (recent >= 3) return NextResponse.json({ message: 'You’ve sent a few messages today. Please wait a while before sending another.' }, { status: 429 })

    const doc = await Report.create({
      uid: String(me),
      email: user.email || '',
      username: user.username || user.name || '',
      message,
      kind,
    })

    return NextResponse.json({ success: true, id: String(doc._id) }, { status: 201 })
  } catch (err) {
    console.error('[reports POST]', err)
    return NextResponse.json({ message: 'We couldn’t send this. Try again in a moment.' }, { status: 500 })
  }
}
