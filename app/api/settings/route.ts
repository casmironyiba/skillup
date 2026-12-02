import { NextResponse } from 'next/server'
import dbConnect from '@/lib/connectDB'
import User from '@/models/User'
import { getSessionUser } from '@/lib/auth' // use whatever your other admin routes use
import { settingsSchema } from '@/lib/validations/settings'

export async function GET() {
  const session = await getSessionUser()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await dbConnect()
  const doc = await User.findById(session.id).select('settings').lean<{ settings?: unknown }>()
  return NextResponse.json({ settings: doc?.settings ?? {} })
}

export async function PATCH(req: Request) {
  const session = await getSessionUser()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = settingsSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid settings' }, { status: 400 })
  }

  await dbConnect()
  await User.findByIdAndUpdate(session.id, { $set: { settings: parsed.data } })
  return NextResponse.json({ ok: true })
}
