import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name

type Ctx = { params: Promise<{ courseId: string }> }

export async function POST(_req: Request, { params }: Ctx) {
  const { courseId } = await params
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!mongoose.isValidObjectId(courseId)) {
    return NextResponse.json({ error: 'Invalid course' }, { status: 400 })
  }

  await connectDB()

  // Matches only if the caller owns the course AND it is currently rejected
  const updated = await Course.findOneAndUpdate(
    { _id: courseId, instructorId: userId, status: 'Rejected' },
    {
      $set: { status: 'Pending', lastUpdatedAt: new Date(), lastUpdatedBy: 'instructor' },
      $unset: { rejectionReason: '' },
    },
    { new: true }
  ).lean<any>()

  if (!updated) {
    return NextResponse.json(
      { error: 'Course not found, not yours, or not in a rejected state' },
      { status: 404 }
    )
  }
  return NextResponse.json({ ok: true, status: updated.status })
}
