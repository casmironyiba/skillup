import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import CourseProgress from '@/models/CourseProgress'
import { getSessionUserId } from '@/lib/auth/session'
import { canAccessCourse } from '@/lib/courseAccess'

const SECTION_ID = /^[A-Za-z0-9_-]{1,64}$/ // also keeps "." and "$" out of Mongo update paths

// PUT { sectionId, watchTime?: seconds, completed?: boolean }
export async function PUT(req: Request, { params }: { params: Promise<{ courseId: string }> }) {
  try {
    const userId = await getSessionUserId()
    if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { courseId } = await params
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    const body = await req.json().catch(() => null)
    const sectionId = String(body?.sectionId ?? '')
    if (!SECTION_ID.test(sectionId)) {
      return NextResponse.json({ error: 'Invalid section' }, { status: 400 })
    }

    const watchTime = body?.watchTime == null ? null : Number(body.watchTime)
    if (watchTime !== null && (!Number.isFinite(watchTime) || watchTime < 0 || watchTime > 86_400)) {
      return NextResponse.json({ error: 'Invalid watch time' }, { status: 400 })
    }
    const completed = typeof body?.completed === 'boolean' ? body.completed : null

    await connectDB()
    if (!(await canAccessCourse(String(userId), courseId))) {
      return NextResponse.json({ error: 'You are not enrolled in this course' }, { status: 403 })
    }

    const key = `sections.${sectionId}`
    const set: Record<string, unknown> = {
      lastSectionId: sectionId,
      [`${key}.updatedAt`]: new Date(),
    }
    if (watchTime !== null) set[`${key}.watchTime`] = watchTime
    if (completed !== null) {
      set[`${key}.completed`] = completed
      set[`${key}.completedAt`] = completed ? new Date() : null
    }

    await CourseProgress.updateOne({ userId, courseId }, { $set: set }, { upsert: true })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error saving progress:', error)
    return NextResponse.json({ error: 'Failed to save progress' }, { status: 500 })
  }
}
// import { NextResponse } from 'next/server'
// import connectDB from '@/lib/connectDB'
// import Course from '@/models/Course'
// import CourseProgress from '@/models/CourseProgress' // adjust to your model
// import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name
//
// type Ctx = { params: Promise<{ courseId: string }> }
//
// export async function GET(_req: Request, { params }: Ctx) {
//   const { courseId } = await params
//   const userId = await getSessionUserId()
//   if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//
//   await connectDB()
//   const doc = await CourseProgress.findOne({ studentId: userId, courseId }).lean<any>()
//   if (!doc) return NextResponse.json({ progress: null })
//
//   return NextResponse.json({
//     progress: {
//       chapters: doc.chapters ?? [],
//       courseId,
//       userId,
//       lastUpdated: doc.lastAccessed,
//       totalTimeSpent: doc.timeSpent ?? 0,
//     },
//   })
// }
//
// export async function PUT(req: Request, { params }: Ctx) {
//   const { courseId } = await params
//   const userId = await getSessionUserId()
//   if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//
//   const body = await req.json().catch(() => null)
//   if (!Array.isArray(body?.chapters) || body.chapters.length > 500) {
//     return NextResponse.json({ error: 'Invalid progress data' }, { status: 400 })
//   }
//
//   await connectDB()
//   const course = await Course.findById(courseId).select('chapters sections').lean<any>()
//   if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })
//
//   // Count only sections that really exist in the course, so progress can't be inflated
//   const sectionIds = new Set<string>()
//   for (const ch of course.chapters ?? []) {
//     for (const s of ch.sections ?? []) sectionIds.add(String(s.id ?? s._id))
//   }
//   for (const s of course.sections ?? []) sectionIds.add(String(s.id ?? s._id))
//
//   let done = 0
//   for (const ch of body.chapters) {
//     for (const s of ch?.sections ?? []) {
//       if (s?.completed && sectionIds.has(String(s.sectionId))) done++
//     }
//   }
//   const total = sectionIds.size
//   const progress = total ? Math.min(100, Math.round((done / total) * 100)) : 0
//
//   // No upsert: progress only exists for courses the student is enrolled in
//   const updated = await CourseProgress.findOneAndUpdate(
//     { studentId: userId, courseId },
//     {
//       $set: {
//         chapters: body.chapters,
//         progress,
//         isCompleted: progress === 100,
//         lastAccessed: new Date(),
//       },
//     },
//     { new: true }
//   ).lean<any>()
//
//   if (!updated) return NextResponse.json({ error: 'Not enrolled in this course' }, { status: 403 })
//   return NextResponse.json({ ok: true, progress })
// }
