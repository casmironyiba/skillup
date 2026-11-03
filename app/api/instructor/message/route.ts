import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import CourseProgress from '@/models/CourseProgress'
import Message from '@/models/Message'
import UserNotification from '@/models/UserNotification'
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name

export async function POST(req: Request) {
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const message = typeof body?.message === 'string' ? body.message.trim() : ''
  const { courseId, recipientId } = body ?? {}

  if (!message || message.length > 2000) {
    return NextResponse.json({ error: 'Message must be 1–2000 characters' }, { status: 400 })
  }
  if (!mongoose.isValidObjectId(courseId)) {
    return NextResponse.json({ error: 'Invalid course' }, { status: 400 })
  }
  if (recipientId !== 'all' && !mongoose.isValidObjectId(recipientId)) {
    return NextResponse.json({ error: 'Invalid recipient' }, { status: 400 })
  }

  await connectDB()

  // Only the course's own instructor may message its students
  const course = await Course.findById(courseId).select('instructorId title').lean<any>()
  if (!course || String(course.instructorId) !== userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Recipients come from real enrollments, never from the client
  const enrollments = await CourseProgress.find({ courseId }).select('userId').lean<any[]>()
  let recipientIds = enrollments.map((e) => String(e.userId))
  if (recipientId !== 'all') {
    if (!recipientIds.includes(String(recipientId))) {
      return NextResponse.json({ error: 'Student is not enrolled in this course' }, { status: 400 })
    }
    recipientIds = [String(recipientId)]
  }
  if (recipientIds.length === 0) {
    return NextResponse.json({ error: 'No students to message' }, { status: 400 })
  }

  const type = recipientId === 'all' ? 'broadcast' : 'individual'
  const preview = message.length > 100 ? message.slice(0, 100) + '...' : message

  await Message.insertMany(
    recipientIds.map((rid) => ({
      senderId: userId,
      recipientId: rid,
      courseId,
      message,
      type,
      read: false,
    }))
  )
  await UserNotification.insertMany(
    recipientIds.map((rid) => ({
      userId: rid,
      title: 'New Message from Instructor',
      message: preview,
      courseId,
      type: 'message',
      read: false,
    }))
  )

  return NextResponse.json({ ok: true, sent: recipientIds.length })
}

