import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session'

export type InstructorUser = { id: string; name: string }
export type InstructorAuth = { user: InstructorUser } | { response: NextResponse }

export async function requireInstructor(): Promise<InstructorAuth> {
  const userId = await getSessionUserId()
  if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }

  await connectDB()
  const user = await User.findById(userId).select('name userType isActive').lean<any>()

  const ok =
    !!user &&
    user.isActive !== false &&
    String(user.userType ?? '').trim().toLowerCase() === 'instructor'

  if (!ok) return { response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  return { user: { id: String(user._id), name: user.name ?? '' } }
}
