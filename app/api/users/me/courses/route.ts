import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course' // adjust to your path
import CourseProgress from '@/models/CourseProgress'
import { getSessionUserId } from '@/lib/auth/session'

const sid = (x: any) => String(x?.id ?? x?._id)

export async function GET() {
  try {
    const userId = await getSessionUserId()
    if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const uidStr = String(userId)

    await connectDB()

    const raw = await Course.collection.find({}, { projection: { title: 1, enrolledStudents: 1 } }).limit(5).toArray()
console.log('session user:', uidStr, JSON.stringify(raw, null, 2))
    // aggregate() does not cast ids, so match both string and ObjectId storage
    const courses = await Course.aggregate([
      { $match: { 'enrolledStudents.userId': { $in: [uidStr, new mongoose.Types.ObjectId(uidStr)] } } },
      { $project: { enrolledStudents: 0, 'chapters.sections.learningMaterials': 0 } },
    ])

    const progressRows = courses.length
      ? await CourseProgress.find({ userId: uidStr, courseId: { $in: courses.map((c) => String(c._id)) } }).lean<any[]>()
      : []
    const progressByCourse = new Map(progressRows.map((p) => [String(p.courseId), p]))

    let watchSeconds = 0

    const list = courses.map((c) => {
      const { _id, ...rest } = c
      const chapters = (c.chapters ?? []).map((ch: any) => ({
        ...ch,
        id: sid(ch),
        sections: (ch.sections ?? []).map((s: any) => ({ ...s, id: sid(s) })),
      }))
      const sectionIds: string[] = chapters.flatMap((ch: any) => ch.sections.map((s: any) => s.id))

      const p = progressByCourse.get(String(_id))
      const done: Record<string, any> = p?.sections ?? {}
      const completedSections = sectionIds.filter((id) => done[id]?.completed).length
      const progress = sectionIds.length ? Math.round((completedSections / sectionIds.length) * 100) : 0
      watchSeconds += sectionIds.reduce((n, id) => n + (done[id]?.watchTime ?? 0), 0)

      return {
        ...rest,
        id: String(_id),
        chapters,
        progress,
        completedSections,
        totalSections: sectionIds.length,
        lastActivityAt: p?.updatedAt ? new Date(p.updatedAt).toISOString() : null,
      }
    })

    const completedCourses = list.filter((c) => c.totalSections > 0 && c.progress === 100).length
    const averageProgress = list.length
      ? Math.round(list.reduce((n, c) => n + c.progress, 0) / list.length)
      : 0

    return NextResponse.json({
      courses: list,
      stats: {
        totalCourses: list.length,
        completedCourses,
        learningHours: Math.round(watchSeconds / 360) / 10, // one decimal
        averageProgress,
      },
    })
  } catch (error) {
    console.error('Error loading enrolled courses:', error)
    return NextResponse.json({ error: 'Failed to load your courses' }, { status: 500 })
  }
}
