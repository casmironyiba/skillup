// lib/courses.ts
// Server-side course reads for pages like the course detail page. Replaces the Firebase getCourseById.
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import Transaction from '@/models/Transaction'
import User from '@/models/User'

export interface PublicCourse {
  id: string
  title: string
  description: string
  image?: string
  level?: string
  duration?: string
  category?: string
  price: number
  currency: string
  instructorId: string
  instructorName: string
}

/** A published course by id, or null. Plain serializable values only, safe to pass to client components. */
export async function getCourseById(id: string): Promise<PublicCourse | null> {
  if (!mongoose.isValidObjectId(id)) return null
  await connectDB()

  const c = await Course.findById(id).select('title description image level duration category price currency instructorId status').lean<any>()
  if (!c || c.status !== 'Published') return null

  const instructor = mongoose.isValidObjectId(c.instructorId) ? await User.findById(c.instructorId).select('name username').lean<any>() : null

  return {
    id: String(c._id),
    title: c.title ?? '',
    description: c.description ?? '',
    image: c.image || undefined,
    level: c.level || undefined,
    duration: c.duration ? String(c.duration) : undefined,
    category: c.category || undefined,
    price: Number(c.price) || 0,
    currency: String(c.currency || process.env.STRIPE_CURRENCY || 'USD').toUpperCase(),
    instructorId: String(c.instructorId ?? ''),
    instructorName: instructor?.name || instructor?.username || 'Instructor',
  }
}

/** True when this user has paid for the course (or teaches it). */
export async function userHasCourseAccess(userId: string, course: Pick<PublicCourse, 'id' | 'instructorId'>): Promise<boolean> {
  if (course.instructorId && course.instructorId === userId) return true
  await connectDB()
  return !!(await Transaction.exists({ userId, courseId: course.id, type: 'purchase', status: 'success' }))
}
