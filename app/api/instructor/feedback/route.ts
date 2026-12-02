import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import StudentFeedback from '@/models/StudentFeedback'
import { requireInstructor } from '@/lib/auth/requireInstructor'
import { FEEDBACK_STATUSES } from '@/lib/feedbackConstants'

// GET /api/instructor/feedback?courseId=&status=&page=1&limit=20
export async function GET(req: Request) {
  try {
    const auth = await requireInstructor()
    if ('response' in auth) return auth.response

    const { searchParams } = new URL(req.url)
    const courseId = searchParams.get('courseId')
    const status = searchParams.get('status')
    const page = Math.max(Number(searchParams.get('page')) || 1, 1)
    const limit = Math.min(Math.max(Number(searchParams.get('limit')) || 20, 1), 50)

    if (courseId && !mongoose.Types.ObjectId.isValid(courseId)) {
      return NextResponse.json({ error: 'Invalid course' }, { status: 400 })
    }
    if (status && !(FEEDBACK_STATUSES as readonly string[]).includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    await connectDB()

    // Scoped by the session: an instructor can only ever read feedback on their own courses
    const base: Record<string, any> = { instructorId: new mongoose.Types.ObjectId(auth.user.id) }
    if (courseId) base.courseId = new mongoose.Types.ObjectId(courseId)
    const filter = status ? { ...base, status } : base

    const [rows, total, agg] = await Promise.all([
      StudentFeedback.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean<any[]>(),
      StudentFeedback.countDocuments(filter),
      StudentFeedback.aggregate([
        { $match: base },
        {
          $facet: {
            status: [{ $group: { _id: '$status', n: { $sum: 1 } } }],
            rating: [{ $match: { rating: { $gt: 0 } } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }],
            sentiment: [{ $group: { _id: '$sentiment', n: { $sum: 1 } } }],
            category: [{ $group: { _id: '$category', n: { $sum: 1 } } }],
          },
        },
      ]),
    ])

    // Names and emails are looked up only for non-anonymous feedback
    const named = [...new Set(rows.filter((r) => !r.isAnonymous).map((r) => String(r.studentId)))]
    const users = named.length ? await User.find({ _id: { $in: named } }).select('name email').lean<any[]>() : []
    const userMap = new Map(users.map((u) => [String(u._id), u]))

    const f = agg[0] ?? {}
    const count = (arr: any[] | undefined, key: string) => arr?.find((x) => x._id === key)?.n ?? 0

    return NextResponse.json({
      feedback: rows.map((r) => {
        const u = r.isAnonymous ? null : userMap.get(String(r.studentId))
        return {
          id: String(r._id),
          courseId: String(r.courseId),
          courseName: r.courseCode ? `${r.courseCode} - ${r.courseName}` : r.courseName,
          category: r.category,
          subject: r.subject,
          message: r.message,
          rating: r.rating ?? 0,
          sentiment: r.sentiment ?? 'neutral',
          status: r.status,
          isAnonymous: !!r.isAnonymous,
          studentName: r.isAnonymous ? 'Anonymous' : u?.name ?? 'Unknown student',
          studentEmail: r.isAnonymous ? null : u?.email ?? null,
          createdAt: new Date(r.createdAt).toISOString(),
          response: r.response ?? null,
          responseAt: r.responseAt ? new Date(r.responseAt).toISOString() : null,
        }
      }),
      total,
      pages: Math.max(Math.ceil(total / limit), 1),
      stats: {
        submitted: count(f.status, 'submitted'),
        reviewed: count(f.status, 'reviewed'),
        responded: count(f.status, 'responded'),
        total: (f.status ?? []).reduce((n: number, s: any) => n + s.n, 0),
        averageRating: f.rating?.[0] ? Math.round(f.rating[0].avg * 10) / 10 : 0,
        sentiment: {
          positive: count(f.sentiment, 'positive'),
          neutral: count(f.sentiment, 'neutral'),
          negative: count(f.sentiment, 'negative'),
        },
        categories: Object.fromEntries((f.category ?? []).map((c: any) => [c._id, c.n])),
      },
    })
  } catch (error) {
    console.error('Error loading instructor feedback:', error)
    return NextResponse.json({ error: 'Failed to load feedback' }, { status: 500 })
  }
}
