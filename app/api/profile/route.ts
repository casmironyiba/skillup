import { NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name

export async function PATCH(req: Request) {
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const update: Record<string, string> = {}

  if (typeof body?.name === 'string') {
    const name = body.name.trim()
    if (!name || name.length > 80) {
      return NextResponse.json({ error: 'Invalid name' }, { status: 400 })
    }
    update.name = name
  }

  if (typeof body?.photoURL === 'string') {
    // Only accept images hosted on your Cloudinary account
    const prefix = `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/`
    if (!body.photoURL.startsWith(prefix)) {
      return NextResponse.json({ error: 'Invalid photo URL' }, { status: 400 })
    }
    update.photoURL = body.photoURL
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
  }

  await connectDB()
  const user = await User.findByIdAndUpdate(userId, { $set: update }, { new: true })
    .select('-password -verifyToken -verifyTokenExpiry')
    .lean()
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({ user })
}
