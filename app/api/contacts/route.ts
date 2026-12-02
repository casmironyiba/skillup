// app/api/contact/route.ts
// Public contact form endpoint. Replaces writing to Firestore straight from the browser.
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import connectDB from '@/lib/connectDB'
import ContactMessage, { CONTACT_CATEGORIES } from '@/models/ContactMessage'
import { getSessionUserId } from '@/lib/auth/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const HOUR = 3_600_000
const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return NextResponse.json({ message: 'Invalid request' }, { status: 400 })

  // Bots fill the hidden "website" field or submit within a moment of loading the page.
  // Pretend it worked so they don't learn what tripped them.
  if (body.website || (typeof body.elapsed === 'number' && body.elapsed < 2500)) {
    return NextResponse.json({ success: true })
  }

  const name = clip(body.name, 80)
  const email = clip(body.email, 254).toLowerCase()
  const subject = clip(body.subject, 150)
  const message = clip(body.message, 5000)
  const category = (CONTACT_CATEGORIES as readonly string[]).includes(body.category) ? body.category : 'general'

  const errors: Record<string, string> = {}
  if (name.length < 2) errors.name = 'Enter your name'
  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address'
  if (subject.length < 3) errors.subject = 'Add a short subject'
  if (message.length < 10) errors.message = 'Write at least 10 characters so we can help'
  if (Object.keys(errors).length) return NextResponse.json({ message: 'Please fix the highlighted fields.', errors }, { status: 400 })

  try {
    await connectDB()

    // Spam limits, counted in the database so they hold across serverless instances
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
    const ipHash = createHash('sha256').update(`${ip}:${process.env.CONTACT_IP_SALT || ''}`).digest('hex').slice(0, 32)
    const since = new Date(Date.now() - HOUR)
    const [byIp, byEmail] = await Promise.all([
      ContactMessage.countDocuments({ ipHash, createdAt: { $gte: since } }),
      ContactMessage.countDocuments({ email, createdAt: { $gte: since } }),
    ])
    if (byIp >= 5 || byEmail >= 3) {
      return NextResponse.json({ message: 'You’ve sent a few messages already. Please wait a while before sending another.' }, { status: 429 })
    }

    let userId: string | undefined
    try {
      const id = await getSessionUserId()
      if (id) userId = String(id)
    } catch {
      // not signed in: that's fine
    }

    const doc = await ContactMessage.create({ name, email, subject, category, message, userId, ipHash })

    // TODO: notify your team here (email, Slack...) once you've chosen a service. The message is already saved.

    return NextResponse.json({ success: true, id: String(doc._id) }, { status: 201 })
  } catch (err) {
    console.error('[contact POST]', err)
    return NextResponse.json({ message: 'We couldn’t send your message. Try again in a moment.' }, { status: 500 })
  }
}
