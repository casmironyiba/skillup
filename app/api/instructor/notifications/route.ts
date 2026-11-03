import { NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course' // adjust to your path
import InstructorNotification from '@/models/InstructorNotification'
import UserNotification from '@/models/UserNotification'
import { requireInstructor } from '@/lib/auth/requireInstructor'

const CHUNK = 1000
const PRIORITIES = ['low', 'normal', 'high', 'urgent']

// GET: this instructor's courses (with enrolled students) and recent sent notifications
export async function GET() {
  try {
    const auth = await requireInstructor()
    if ('response' in auth) return auth.response

    const [courses, logs] = await Promise.all([
      Course.find({ instructorId: auth.user.id }).lean<any[]>(),
      InstructorNotification.find({ createdBy: auth.user.id })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean<any[]>(),
    ])

    return NextResponse.json({
      courses: courses.map((c) => ({
        id: String(c._id),
        title: c.title,
        description: c.description ?? '',
        enrolledStudents: (c.enrolledStudents ?? []).map((s: any) => ({
          userId: String(s.userId),
          studentName: s.studentName,
          studentEmail: s.studentEmail,
        })),
      })),
      logs: logs.map((l) => ({
        id: String(l._id),
        title: l.title,
        message: l.message,
        priority: l.priority,
        recipientType: l.recipientType,
        courseId: l.courseId,
        recipientCount: l.recipientCount,
        createdAt: new Date(l.createdAt).toISOString(),
      })),
    })
  } catch (error) {
    console.error('Error loading instructor notifications:', error)
    return NextResponse.json({ error: 'Failed to load data' }, { status: 500 })
  }
}

// POST { title, message, priority, courseId, audience: 'course' | 'individual', userIds? }
export async function POST(req: Request) {
  try {
    const auth = await requireInstructor()
    if ('response' in auth) return auth.response
    const instructor = auth.user

    const body = await req.json().catch(() => null)
    const title = String(body?.title ?? '').trim()
    const message = String(body?.message ?? '').trim()
    const priority = body?.priority ?? 'normal'
    const courseId = String(body?.courseId ?? '')
    const audience = body?.audience

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 })
    }
    if (title.length > 120 || message.length > 2000) {
      return NextResponse.json({ error: 'Title or message is too long' }, { status: 400 })
    }
    if (!PRIORITIES.includes(priority) || !['course', 'individual'].includes(audience)) {
      return NextResponse.json({ error: 'Invalid priority or audience' }, { status: 400 })
    }

    await connectDB()

    // Ownership check: the course must belong to this instructor
    const course = await Course.findOne({ _id: courseId, instructorId: instructor.id }).lean<any>()
    if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

    const enrolled: string[] = (course.enrolledStudents ?? []).map((s: any) => String(s.userId))
    let recipientIds = enrolled

    if (audience === 'individual') {
      const requested = new Set<string>(
        Array.isArray(body?.userIds) ? body.userIds.map(String) : []
      )
      recipientIds = enrolled.filter((id) => requested.has(id)) // only real enrollees
    }

    if (recipientIds.length === 0) {
      return NextResponse.json({ error: 'No matching students found' }, { status: 404 })
    }

    const log = await InstructorNotification.create({
      title,
      message,
      priority,
      recipientType: audience === 'individual' ? 'selected-students' : 'course-students',
      courseId,
      courseName: course.title ?? '',
      recipientCount: recipientIds.length,
      recipientIds,
      createdBy: instructor.id,
      createdByName: instructor.name || 'Instructor',
    })
    const sourceId = String(log._id)

    try {
      for (let i = 0; i < recipientIds.length; i += CHUNK) {
        await UserNotification.insertMany(
          recipientIds.slice(i, i + CHUNK).map((userId) => ({
            userId,
            type: 'instructor',
            sourceId,
            title,
            message,
            priority,
            courseId,
            courseName: course.title ?? '',
            isRead: false,
            createdByName: instructor.name || 'Instructor',
          })),
          { ordered: false }
        )
      }
    } catch (error) {
      await Promise.all([
        UserNotification.deleteMany({ sourceId }),
        InstructorNotification.findByIdAndDelete(sourceId),
      ])
      throw error
    }

    return NextResponse.json({ message: 'Notification sent', recipients: recipientIds.length }, { status: 201 })
  } catch (error) {
    console.error('Error sending instructor notification:', error)
    return NextResponse.json({ error: 'Failed to send notification' }, { status: 500 })
  }
}
