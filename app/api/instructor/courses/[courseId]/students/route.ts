import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import CourseProgress from '@/models/CourseProgress'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name

type Ctx = { params: Promise<{ courseId: string }> }

export async function GET(_req: Request, { params }: Ctx) {
  const { courseId } = await params
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!mongoose.isValidObjectId(courseId)) {
    return NextResponse.json({ error: 'Invalid course' }, { status: 400 })
  }

  await connectDB()
  const course = await Course.findById(courseId).select('instructorId').lean<any>()
  if (!course || String(course.instructorId) !== userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const enrollments = await CourseProgress.find({ courseId }).lean<any[]>()
  const users = await User.find({ _id: { $in: enrollments.map((e) => e.userId) } })
    .select('name displayName email photoURL')
    .lean<any[]>()
  const byId = new Map(users.map((u) => [String(u._id), u]))

  const students = enrollments
    .filter((e) => byId.has(String(e.userId)))
    .map((e) => {
      const u = byId.get(String(e.userId))
      return {
        id: String(e._id),
        userId: String(e.userId),
        name: u.name || u.displayName,
        email: u.email,
        profileImage: u.photoURL,
        enrolledAt: e.createdAt,
        progress: e.totalProgress ?? 0,
        completedLessons: (e.completedSections ?? []).length,
        lastAccessedAt: e.lastWatchedAt,
      }
    })

  return NextResponse.json({ students })
}
