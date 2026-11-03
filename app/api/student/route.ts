import { NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import Course from '@/models/Course'
import CourseProgress from '@/models/CourseProgress' // adjust to your model
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function timeAgo(date: Date) {
  const diff = Date.now() - date.getTime()
  const hours = Math.floor(diff / 3_600_000)
  const days = Math.floor(diff / 86_400_000)
  if (days > 0) return `${days}d ago`
  return hours < 1 ? 'Just now' : `${hours}h ago`
}

export async function GET() {
  // The student is always the signed-in user. Never trust an id from the client.
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectDB()

  const [user, enrollments] = await Promise.all([
    User.findById(userId).select('name displayName email photoURL streak studentProfile').lean<any>(),
    CourseProgress.find({ studentId: userId }).lean<any[]>(),
  ])
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const courses = await Course.find({ _id: { $in: enrollments.map((e) => e.courseId) } })
    .select('title category')
    .lean<any[]>()
  const courseMap = new Map(courses.map((c) => [String(c._id), c]))

  // Profile
  const sp = user.studentProfile ?? {}
  const profile = {
    name: user.name || user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    level: sp.level || 'Beginner',
    interests: sp.interests || [],
    goals: sp.goals || [],
    streak: user.streak || 0,
    bio: sp.bio,
  }

  // Metrics
  let completed = 0
  let inProgress = 0
  let totalProgress = 0
  let totalMinutes = 0
  for (const e of enrollments) {
    const progress = e.progress || 0
    totalProgress += progress
    totalMinutes += e.timeSpent || 0
    if (progress === 100 || e.isCompleted) completed++
    else if (progress > 0) inProgress++
  }
  const metrics = {
    coursesEnrolled: enrollments.length,
    coursesCompleted: completed,
    coursesInProgress: inProgress,
    totalLearningHours: Math.round(totalMinutes / 60),
    certificatesEarned: completed, // swap for a real Certificate count once you have that model
    averageProgress: enrollments.length ? Math.round(totalProgress / enrollments.length) : 0,
    currentStreak: user.streak || 0,
    longestStreak: user.longestStreak || user.streak || 0,
  }

  // In-progress breakdown (least to most, top 5)
  const courseProgress = enrollments
    .filter((e) => e.progress > 0 && e.progress < 100 && courseMap.has(String(e.courseId)))
    .sort((a, b) => a.progress - b.progress)
    .slice(0, 5)
    .map((e) => {
      const c = courseMap.get(String(e.courseId))
      return {
        courseId: String(e.courseId),
        courseTitle: c.title,
        progress: e.progress,
        category: c.category || 'General',
      }
    })

  // Recent activity, derived from enrollments (same fallback the old hook used)
  const recentActivity = [...enrollments]
    .filter((e) => e.enrolledAt && courseMap.has(String(e.courseId)))
    .sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime())
    .slice(0, 5)
    .map((e) => ({
      id: `enrollment-${e._id}`,
      type: 'course_started' as const,
      courseTitle: courseMap.get(String(e.courseId)).title,
      title: 'Started course',
      time: timeAgo(new Date(e.enrolledAt)),
    }))

  // Weekly progress needs a per-session log. Until you track one, return real zeros.
  const weeklyProgress = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return { day: DAYS[d.getDay()], hours: 0, lessons: 0 }
  })

  return NextResponse.json({ profile, metrics, courseProgress, recentActivity, weeklyProgress })
}
