import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import StudentFeedback from '@/models/StudentFeedback'
import UserNotification from '@/models/UserNotification'
import { requireInstructor } from '@/lib/auth/requireInstructor'
import { FEEDBACK_LIMITS } from '@/lib/feedbackConstants'

// PATCH { action: "respond", response } | { action: "review" }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireInstructor()
    if ('response' in auth) return auth.response

    const { id } = await params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Feedback not found' }, { status: 404 })
    }

    const body = await req.json().catch(() => null)
    const action = body?.action
    if (action !== 'respond' && action !== 'review') {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    await connectDB()

    // Ownership check: the feedback must be on one of this instructor's courses
    const fb: any = await StudentFeedback.findOne({ _id: id, instructorId: auth.user.id })
    if (!fb) return NextResponse.json({ error: 'Feedback not found' }, { status: 404 })

    const me = new mongoose.Types.ObjectId(auth.user.id)

    if (action === 'respond') {
      const response = String(body?.response ?? '').trim()
      if (!response || response.length > FEEDBACK_LIMITS.message) {
        return NextResponse.json({ error: `Write a response (max ${FEEDBACK_LIMITS.message} characters)` }, { status: 400 })
      }
      fb.response = response
      fb.responseAt = new Date()
      fb.respondedBy = me
      fb.status = 'responded'
    } else if (fb.status === 'submitted') {
      fb.status = 'reviewed'
      fb.reviewedAt = new Date()
      fb.reviewedBy = me
    }

    await fb.save()

    if (action === 'respond') {
      // Goes only to the student, so it reveals nothing to the instructor even for anonymous feedback
      try {
        await UserNotification.create({
          userId: fb.studentId,
          type: 'feedback',
          sourceId: String(fb._id),
          title: 'Your instructor responded to your feedback',
          message: `You have a response on your feedback for ${fb.courseCode || fb.courseName}`,
          priority: 'normal',
          isRead: false,
          createdByName: auth.user.name || 'Instructor',
        })
      } catch (err) {
        console.error('[feedback] student notification failed:', err)
      }
    }

    return NextResponse.json({ ok: true, status: fb.status })
  } catch (error) {
    console.error('Error updating feedback:', error)
    return NextResponse.json({ error: 'Failed to update feedback' }, { status: 500 })
  }
}
