import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course' // adjust to your path
import User from '@/models/User'
import UserNotification from '@/models/UserNotification'
import StudentFeedback from '@/models/StudentFeedback'
import { getSessionUserId } from '@/lib/auth/session'
import { isEnrolledStudent } from '@/lib/courseAccess'
import { FEEDBACK_CATEGORIES, FEEDBACK_SENTIMENTS, FEEDBACK_LIMITS } from '@/lib/feedbackConstants'

const PER_HOUR = 5

const toView = (r: any) => ({
  id: String(r._id),
  courseId: String(r.courseId),
  courseName: r.courseCode ? `${r.courseCode} - ${r.courseName}` : r.courseName,
  category: r.category,
  subject: r.subject,
  message: r.message,
  rating: r.rating ?? 0,
  sentiment: r.sentiment ?? 'neutral',
  isAnonymous: !!r.isAnonymous,
  status: r.status,
  createdAt: new Date(r.createdAt).toISOString(),
  response: r.response ?? null,
  responseAt: r.responseAt ? new Date(r.responseAt).toISOString() : null,
})

async function sessionId() {
  const id = await getSessionUserId()
  return id && mongoose.Types.ObjectId.isValid(String(id)) ? String(id) : null
}

// GET: the signed-in student's own feedback history
export async function GET() {
  try {
    const userId = await sessionId()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const rows = await StudentFeedback.find({ studentId: userId }).sort({ createdAt: -1 }).limit(100).lean<any[]>()
    return NextResponse.json({ feedback: rows.map(toView) })
  } catch (error) {
    console.error('Error loading feedback history:', error)
    return NextResponse.json({ error: 'Failed to load your feedback' }, { status: 500 })
  }
}

// POST { courseId, category, subject, message, rating?, sentiment?, isAnonymous? }
export async function POST(req: Request) {
  try {
    const userId = await sessionId()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json().catch(() => null)
    const courseId = String(body?.courseId ?? '')
    const subject = String(body?.subject ?? '').trim()
    const message = String(body?.message ?? '').trim()
    const rating = Number(body?.rating ?? 0)
    const sentiment = body?.sentiment ?? 'neutral'
    const isAnonymous = body?.isAnonymous === true

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return NextResponse.json({ error: 'Select a course' }, { status: 400 })
    }
    if (!(FEEDBACK_CATEGORIES as readonly string[]).includes(body?.category)) {
      return NextResponse.json({ error: 'Select a feedback category' }, { status: 400 })
    }
    if (subject.length < FEEDBACK_LIMITS.minSubject || subject.length > FEEDBACK_LIMITS.subject) {
      return NextResponse.json({ error: `Subject must be ${FEEDBACK_LIMITS.minSubject}-${FEEDBACK_LIMITS.subject} characters` }, { status: 400 })
    }
    if (message.length < FEEDBACK_LIMITS.minMessage || message.length > FEEDBACK_LIMITS.message) {
      return NextResponse.json({ error: `Feedback must be ${FEEDBACK_LIMITS.minMessage}-${FEEDBACK_LIMITS.message} characters` }, { status: 400 })
    }
    if (!Number.isInteger(rating) || rating < 0 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 0 and 5' }, { status: 400 })
    }
    if (!(FEEDBACK_SENTIMENTS as readonly string[]).includes(sentiment)) {
      return NextResponse.json({ error: 'Invalid sentiment' }, { status: 400 })
    }

    await connectDB()

    if (!(await isEnrolledStudent(userId, courseId))) {
      return NextResponse.json({ error: 'You are not enrolled in this course' }, { status: 403 })
    }

    const recent = await StudentFeedback.countDocuments({
      studentId: userId,
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
    })
    if (recent >= PER_HOUR) {
      return NextResponse.json({ error: 'You have sent a lot of feedback recently. Please try again later.' }, { status: 429 })
    }

    const course = await Course.findById(courseId).select('title code instructorId').lean<any>()
    if (!course?.instructorId) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

    const feedback = await StudentFeedback.create({
      studentId: userId,
      courseId,
      instructorId: course.instructorId,
      courseName: course.title ?? 'Course',
      courseCode: course.code || undefined,
      category: body.category,
      subject,
      message,
      rating,
      sentiment,
      isAnonymous,
    })

    // Tell the instructor. A notification failure must never lose the feedback itself.
    try {
      const student = isAnonymous ? null : await User.findById(userId).select('name').lean<any>()
      await UserNotification.create({
        userId: course.instructorId,
        type: 'feedback',
        sourceId: String(feedback._id),
        title: 'New student feedback',
        message: `New feedback on ${course.code || course.title}: ${subject}`,
        priority: 'normal',
        isRead: false,
        createdByName: isAnonymous ? 'Anonymous student' : student?.name || 'A student',
      })
    } catch (err) {
      console.error('[feedback] instructor notification failed:', err)
    }

    return NextResponse.json({ ok: true, id: String(feedback._id) }, { status: 201 })
  } catch (error) {
    console.error('Error submitting feedback:', error)
    return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 })
  }
}
