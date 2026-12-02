import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course' // adjust to your path
import User from '@/models/User'
import CourseProgress from '@/models/CourseProgress'
import { getSessionUserId } from '@/lib/auth/session'
import { canAccessCourse } from '@/lib/courseAccess'

const sid = (x: any) => String(x?.id ?? x?._id)

export async function GET(_req: Request, { params }: { params: Promise<{ courseId: string }> }) {
  try {
    const userId = await getSessionUserId()
    if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { courseId } = await params
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    await connectDB()
    if (!(await canAccessCourse(String(userId), courseId))) {
      return NextResponse.json({ error: 'You are not enrolled in this course' }, { status: 403 })
    }

    const [rows, progress] = await Promise.all([
      Course.aggregate([
        { $match: { _id: new mongoose.Types.ObjectId(courseId) } },
        { $addFields: { studentCount: { $size: { $ifNull: ['$enrolledStudents', []] } } } },
        { $project: { enrolledStudents: 0 } }, // never send other students' names and emails
      ]),
      CourseProgress.findOne({ userId, courseId }).lean<any>(),
    ])

    const c = rows[0]
    if (!c) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

    let instructorName: string = c.instructorName ?? ''
    if (!instructorName && c.instructorId) {
      const inst = await User.findById(c.instructorId).select('name').lean<any>()
      instructorName = inst?.name ?? ''
    }

    const done: Record<string, any> = progress?.sections ?? {}

    return NextResponse.json({
      course: {
        id: String(c._id),
        title: c.title ?? '',
        description: c.description ?? '',
        instructorName,
        rating: typeof c.rating === 'number' ? c.rating : null,
        students: c.studentCount ?? 0,
        level: c.level ?? '',
        duration: c.duration ?? 0,
        chapters: (c.chapters ?? []).map((ch: any) => ({
          id: sid(ch),
          title: ch.title ?? '',
          sections: (ch.sections ?? []).map((s: any) => ({
            id: sid(s),
            title: s.title ?? '',
            duration: s.duration ?? 0,
            isCompleted: !!done[sid(s)]?.completed,
            watchTime: done[sid(s)]?.watchTime ?? 0,
            learningMaterials: (s.learningMaterials ?? []).map((m: any) => ({
              id: sid(m),
              title: m.title ?? '',
              type: String(m.type ?? '').toLowerCase(),
              url: m.url ?? '',
              content: m.content ?? '',
              fileName: m.fileName ?? '',
              fileSize: m.fileSize ?? 0,
            })),
          })),
        })),
      },
      progress: { lastSectionId: progress?.lastSectionId ?? null },
    })
  } catch (error) {
    console.error('Error loading course:', error)
    return NextResponse.json({ error: 'Failed to load course' }, { status: 500 })
  }
}
