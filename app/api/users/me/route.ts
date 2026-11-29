import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import Course from '@/models/Course' // adjust to your path
import UserNotification from '@/models/UserNotification'
import cloudinary from '@/lib/cloudinary'
import { getSessionUserId, destroySession } from '@/lib/auth/session' // destroySession: see note below

// DELETE { confirm: "DELETE", password? }
export async function DELETE(req: Request) {
  try {
    const id = await getSessionUserId()
    if (!id || !mongoose.Types.ObjectId.isValid(String(id))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const userId = String(id)

    const body = await req.json().catch(() => null)
    if (body?.confirm !== 'DELETE') {
      return NextResponse.json({ error: 'Type DELETE to confirm' }, { status: 400 })
    }

    await connectDB()
    const user = await User.findById(userId).select('+password +photoPublicId')
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (user.userType === 'admin') {
      return NextResponse.json(
        { error: 'Admin accounts cannot be deleted here. Ask another admin to remove it.' },
        { status: 403 }
      )
    }

    // Re-authenticate: accounts with a password must supply it
    if (user.password) {
      const pw = typeof body?.password === 'string' ? body.password : ''
      if (!pw || !(await bcrypt.compare(pw, user.password))) {
        return NextResponse.json({ error: 'Password is incorrect' }, { status: 400 })
      }
    }

    if (user.userType === 'instructor') {
      const courses = await Course.countDocuments({ instructorId: userId })
      if (courses > 0) {
        return NextResponse.json(
          { error: 'Transfer or remove your courses before deleting your account' },
          { status: 409 }
        )
      }
    }

    // Remove personal data, then the user. If a step fails, the account still exists and can retry.
    await Promise.all([
      UserNotification.deleteMany({ userId }),
      // Students are copied into course enrollment lists with name and email; remove them
      Course.updateMany(
        { 'enrolledStudents.userId': userId },
        { $pull: { enrolledStudents: { userId } } }
      ),
    ])
    if (user.photoPublicId) await cloudinary.uploader.destroy(user.photoPublicId).catch(() => {})
    await User.deleteOne({ _id: userId })

    await destroySession()
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error deleting account:', error)
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 })
  }
}
