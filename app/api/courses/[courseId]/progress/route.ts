import { NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import CourseProgress from '@/models/CourseProgress' // adjust to your model
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name

type Ctx = { params: Promise<{ courseId: string }> }

export async function GET(_req: Request, { params }: Ctx) {
  const { courseId } = await params
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectDB()
  const doc = await CourseProgress.findOne({ studentId: userId, courseId }).lean<any>()
  if (!doc) return NextResponse.json({ progress: null })

  return NextResponse.json({
    progress: {
      chapters: doc.chapters ?? [],
      courseId,
      userId,
      lastUpdated: doc.lastAccessed,
      totalTimeSpent: doc.timeSpent ?? 0,
    },
  })
}

export async function PUT(req: Request, { params }: Ctx) {
  const { courseId } = await params
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  if (!Array.isArray(body?.chapters) || body.chapters.length > 500) {
    return NextResponse.json({ error: 'Invalid progress data' }, { status: 400 })
  }

  await connectDB()
  const course = await Course.findById(courseId).select('chapters sections').lean<any>()
  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  // Count only sections that really exist in the course, so progress can't be inflated
  const sectionIds = new Set<string>()
  for (const ch of course.chapters ?? []) {
    for (const s of ch.sections ?? []) sectionIds.add(String(s.id ?? s._id))
  }
  for (const s of course.sections ?? []) sectionIds.add(String(s.id ?? s._id))

  let done = 0
  for (const ch of body.chapters) {
    for (const s of ch?.sections ?? []) {
      if (s?.completed && sectionIds.has(String(s.sectionId))) done++
    }
  }
  const total = sectionIds.size
  const progress = total ? Math.min(100, Math.round((done / total) * 100)) : 0

  // No upsert: progress only exists for courses the student is enrolled in
  const updated = await CourseProgress.findOneAndUpdate(
    { studentId: userId, courseId },
    {
      $set: {
        chapters: body.chapters,
        progress,
        isCompleted: progress === 100,
        lastAccessed: new Date(),
      },
    },
    { new: true }
  ).lean<any>()

  if (!updated) return NextResponse.json({ error: 'Not enrolled in this course' }, { status: 403 })
  return NextResponse.json({ ok: true, progress })
}
