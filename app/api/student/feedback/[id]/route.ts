import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import StudentFeedback from '@/models/StudentFeedback'
import { getSessionUserId } from '@/lib/auth/session'

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await getSessionUserId()
    if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { id } = await params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Feedback not found' }, { status: 404 })
    }

    await connectDB()
    const fb = await StudentFeedback.findOne({ _id: id, studentId: userId }).select('status').lean<any>()
    if (!fb) return NextResponse.json({ error: 'Feedback not found' }, { status: 404 })
    if (fb.status !== 'submitted') {
      return NextResponse.json({ error: 'This feedback has already been reviewed, so it can no longer be deleted' }, { status: 409 })
    }

    // The status condition makes this safe even if the instructor reviews it at this very moment
    const result = await StudentFeedback.deleteOne({ _id: id, studentId: userId, status: 'submitted' })
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'This feedback has already been reviewed, so it can no longer be deleted' }, { status: 409 })
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error deleting feedback:', error)
    return NextResponse.json({ error: 'Failed to delete feedback' }, { status: 500 })
  }
}
