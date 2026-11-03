// app/api/admin/courses/[courseId]/route.ts
// Full course (including chapters, sections and media URLs) for the admin review drawer. Read-only.
import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import User from '@/models/User'
import { requireAdmin } from '@/lib/auth/requireAdmin'

type Ctx = { params: Promise<{ courseId: string }> }

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const { courseId } = await params
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied

    if (!mongoose.isValidObjectId(courseId)) return NextResponse.json({ message: 'Course not found' }, { status: 404 })
    const course = await Course.findById(courseId).lean<any>()
    if (!course) return NextResponse.json({ message: 'Course not found' }, { status: 404 })

    const u = mongoose.isValidObjectId(course.instructorId)
      ? await User.findById(course.instructorId).select('name email avatar').lean<any>()
      : null

    return NextResponse.json({
      course: {
        ...course,
        _id: String(course._id),
        thumbnail: course.image,
        instructor: u
          ? { _id: String(u._id), name: u.name, email: u.email, avatar: u.avatar }
          : course.instructorName
            ? { _id: String(course.instructorId), name: course.instructorName }
            : null,
      },
    })
  } catch (err) {
    console.error('[admin/courses/[courseId] GET]', err)
    return NextResponse.json({ message: 'Failed to load course' }, { status: 500 })
  }
}
