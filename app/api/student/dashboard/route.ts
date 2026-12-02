// app/api/student/dashboard/route.ts
import { NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import CourseProgress from '@/models/CourseProgress'
import User from '@/models/User' // adjust to your user model
import { getSessionUserId } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'

const pct = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)))

export async function GET() {
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    await connectDB()

    const [user, progressDocs] = await Promise.all([
      User.findById(userId).select('name').lean<any>(),
      CourseProgress.find({ userId }).lean<any[]>(),
    ])

    const courses = await Course.find({
      _id: { $in: progressDocs.map((p) => p.courseId) },
    })
      .select('title category')
      .lean<any[]>()
    const byId = new Map(courses.map((c) => [String(c._id), c]))

    const rows = progressDocs
      .map((p) => {
        const course = byId.get(String(p.courseId))
        if (!course) return null
        return { p, course, progress: pct(p.totalProgress) }
      })
      .filter(Boolean) as { p: any; course: any; progress: number }[]

    const completed = rows.filter((r) => r.progress >= 100).length
    const inProgress = rows.filter((r) => r.progress > 0 && r.progress < 100).length
    const average = rows.length
      ? Math.round(rows.reduce((sum, r) => sum + r.progress, 0) / rows.length)
      : 0

    const byRecent = [...rows].sort(
      (a, b) =>
        new Date(b.p.lastWatchedAt ?? 0).getTime() - new Date(a.p.lastWatchedAt ?? 0).getTime()
    )

    return NextResponse.json({
      profile: { name: user?.name ?? 'Student', level: 'Beginner' },
      metrics: {
        coursesEnrolled: rows.length,
        coursesCompleted: completed,
        coursesInProgress: inProgress,
        totalLearningHours: 0, // needs a watch-time field to compute
        certificatesEarned: completed,
        averageProgress: average,
        currentStreak: 0,
        longestStreak: 0,
      },
      courseProgress: byRecent.map((r) => ({
        courseId: String(r.course._id),
        courseTitle: r.course.title ?? '',
        category: r.course.title ?? '', // SkillProgressBar reads .category for its label
        progress: r.progress,
      })),
      recentActivity: byRecent
        .filter((r) => r.p.lastWatchedAt)
        .slice(0, 5)
        .map((r) => ({
          id: String(r.p._id),
          type: r.progress >= 100 ? 'certificate_earned' : 'lesson_completed',
          courseTitle: r.course.title ?? '',
          title: r.course.title ?? '',
          time: new Date(r.p.lastWatchedAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          }),
        })),
      weeklyProgress: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
        day,
        hours: 0, // needs a per-day watch log
        lessons: 0,
      })),
    })
  } catch (err) {
    console.error('GET /api/student/dashboard failed:', err)
    return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 })
  }
}
