import { NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import Course from '@/models/Course'
import CourseProgress from '@/models/CourseProgress'
import Review from '@/models/Review' // remove this and the review parts if you have no reviews yet
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function timeAgo(date: Date) {
  const diff = Date.now() - date.getTime()
  const hours = Math.floor(diff / 3_600_000)
  const days = Math.floor(diff / 86_400_000)
  if (days > 0) return `${days}d ago`
  return `${Math.max(1, hours)}h ago`
}

export async function GET() {
  // The instructor is always the signed-in user, never an id from the client
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    await connectDB()

    const [user, courses] = await Promise.all([
      User.findById(userId).select('name displayName instructorProfile').lean<any>(),
      Course.find({ instructorId: userId }).select('title price category').lean<any[]>(),
    ])
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const courseIds = courses.map((c) => c._id)
    const courseById = new Map(courses.map((c) => [String(c._id), c]))

    const [enrollments, reviews] = await Promise.all([
      courseIds.length ? CourseProgress.find({ courseId: { $in: courseIds } }).lean<any[]>() : [],
      courseIds.length ? Review.find({ courseId: { $in: courseIds } }).lean<any[]>() : [],
    ])

    const priceOf = (courseId: any) => courseById.get(String(courseId))?.price ?? 0
    const isDone = (e: any) => (e.totalProgress ?? 0) >= 100

    // Metrics
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const allStudents = new Set<string>()
    const newStudents = new Set<string>()
    let monthlyEarnings = 0
    let completed = 0

    for (const e of enrollments) {
      allStudents.add(String(e.userId))
      if (isDone(e)) completed++
      if (e.createdAt && new Date(e.createdAt) >= monthStart) {
        newStudents.add(String(e.userId))
        monthlyEarnings += priceOf(e.courseId)
      }
    }

    const totalReviews = reviews.length
    const avgRating = totalReviews
      ? Math.round((reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / totalReviews) * 10) / 10
      : 0

    const metrics = {
      monthlyEarnings,
      newStudents: newStudents.size,
      completionRate: enrollments.length ? Math.round((completed / enrollments.length) * 100) : 0,
      courseViews: 0, // no views are recorded yet; see the note below
      avgRating,
      totalReviews,
      totalStudents: allStudents.size,
      totalCourses: courses.length,
    }

    // Profile
    const ip = user.instructorProfile ?? {}
    const profile = {
      name: user.name || user.displayName,
      title: ip.title || ip.bio || 'Instructor',
      rating: avgRating,
      totalStudents: allStudents.size,
      totalCourses: courses.length,
    }

    // Weekly revenue, last 7 days
    const weeklyStats = Array.from({ length: 7 }, (_, i) => {
      const day = new Date()
      day.setDate(day.getDate() - (6 - i))
      const start = new Date(day)
      start.setHours(0, 0, 0, 0)
      const end = new Date(day)
      end.setHours(23, 59, 59, 999)

      const revenue = enrollments.reduce((sum, e) => {
        const at = e.createdAt ? new Date(e.createdAt) : null
        return at && at >= start && at <= end ? sum + priceOf(e.courseId) : sum
      }, 0)
      return { name: DAYS[day.getDay()], revenue }
    })

    // Performance by topic (course category)
    const topics = new Map<string, { enrollments: number; done: number; rating: number; reviews: number }>()
    for (const c of courses) {
      const topic = c.category || 'General'
      if (!topics.has(topic)) topics.set(topic, { enrollments: 0, done: 0, rating: 0, reviews: 0 })
    }
    for (const e of enrollments) {
      const t = topics.get(courseById.get(String(e.courseId))?.category || 'General')
      if (t) {
        t.enrollments++
        if (isDone(e)) t.done++
      }
    }
    for (const r of reviews) {
      const t = topics.get(courseById.get(String(r.courseId))?.category || 'General')
      if (t) {
        t.rating += r.rating || 0
        t.reviews++
      }
    }
    const topicPerformance = Array.from(topics, ([topic, t]) => ({
      topic,
      completion: t.enrollments ? Math.round((t.done / t.enrollments) * 100) : 0,
      satisfaction: t.reviews ? Math.round((t.rating / t.reviews) * 10) / 10 : 0,
    })).slice(0, 4)

    // Recent activity: newest 10 events across enrollments, completions and reviews
    const events: { at: Date; type: string; userId: any; courseId: any; id: string; rating?: number }[] = []
    for (const e of enrollments) {
      if (e.createdAt) {
        events.push({ at: new Date(e.createdAt), type: 'enrollment', userId: e.userId, courseId: e.courseId, id: `enrollment-${e._id}` })
      }
      if (isDone(e) && e.lastWatchedAt) {
        events.push({ at: new Date(e.lastWatchedAt), type: 'completion', userId: e.userId, courseId: e.courseId, id: `completion-${e._id}` })
      }
    }
    for (const r of reviews) {
      if (r.createdAt) {
        events.push({ at: new Date(r.createdAt), type: 'review', userId: r.userId, courseId: r.courseId, id: `review-${r._id}`, rating: r.rating })
      }
    }
    events.sort((a, b) => b.at.getTime() - a.at.getTime())
    const latest = events.slice(0, 10)

    const students = await User.find({ _id: { $in: latest.map((ev) => ev.userId) } })
      .select('name displayName')
      .lean<any[]>()
    const studentById = new Map(students.map((s) => [String(s._id), s]))

    const recentActivity = latest.map((ev) => {
      const s = studentById.get(String(ev.userId))
      return {
        id: ev.id,
        type: ev.type,
        student: s?.name || s?.displayName || 'Unknown Student',
        course: courseById.get(String(ev.courseId))?.title ?? 'Unknown Course',
        time: timeAgo(ev.at),
        ...(ev.rating !== undefined && { rating: ev.rating }),
      }
    })

    return NextResponse.json({ profile, metrics, weeklyStats, topicPerformance, recentActivity })
  } catch (err) {
    console.error('GET /api/instructor/dashboard failed:', err)
    return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 })
  }
}
