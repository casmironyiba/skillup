import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name

type Ctx = { params: Promise<{ courseId: string }> }

const LEVELS = ['Beginner', 'Intermediate', 'Advanced']
const cloudPrefix = `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/`
const serialize = ({ _id, __v, ...course }: any) => ({ ...course, id: String(_id) })

async function loadOwnCourse(courseId: string, userId: string) {
  if (!mongoose.isValidObjectId(courseId)) return null
  return Course.findOne({ _id: courseId, instructorId: userId }).lean<any>()
}

export async function GET(_req: Request, { params }: Ctx) {
  const { courseId } = await params
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectDB()
  const course = await loadOwnCourse(courseId, userId)
  // Same answer for "missing" and "not yours", so ids can't be probed
  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  return NextResponse.json({ course: serialize(course) })
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { courseId } = await params
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
  }

  await connectDB()
  const existing = await loadOwnCourse(courseId, userId)
  if (!existing) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  // A media URL is accepted if it is unchanged (old Firebase URLs) or on your Cloudinary account
  const okUrl = (url: unknown, current?: string) =>
    typeof url === 'string' && (url === current || url.startsWith(cloudPrefix))

  const update: Record<string, unknown> = {}
  const bad = (msg: string) => NextResponse.json({ error: msg }, { status: 400 })

  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.length > 150) return bad('Invalid title')
    update.title = body.title.trim()
  }
  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || !body.description.trim() || body.description.length > 5000) return bad('Invalid description')
    update.description = body.description.trim()
  }
  if (body.category !== undefined) {
    if (typeof body.category !== 'string' || !body.category || body.category.length > 50) return bad('Invalid category')
    update.category = body.category
  }
  if (body.level !== undefined) {
    if (!LEVELS.includes(body.level)) return bad('Invalid level')
    update.level = body.level
  }
  if (body.price !== undefined) {
    if (typeof body.price !== 'number' || !isFinite(body.price) || body.price < 0 || body.price > 100000) return bad('Invalid price')
    update.price = body.price
  }
  if (body.image !== undefined) {
    if (!okUrl(body.image, existing.image)) return bad('Invalid image URL')
    update.image = body.image
  }
  if (body.videoUrl !== undefined) {
    if (!Array.isArray(body.videoUrl) || body.videoUrl.length > 1 ||
        !body.videoUrl.every((u: unknown) => okUrl(u, existing.videoUrl?.[0]))) return bad('Invalid video URL')
    update.videoUrl = body.videoUrl
  }
  if (body.chapters !== undefined) {
    if (!Array.isArray(body.chapters) || body.chapters.length > 200) return bad('Invalid chapters')
    update.chapters = body.chapters
  }
  if (body.sections !== undefined) {
    if (!Array.isArray(body.sections) || body.sections.length > 2000) return bad('Invalid sections')
    update.sections = body.sections
  }
  // `code` is deliberately not editable after creation

  let updated: any
  try {
    updated = await Course.findOneAndUpdate(
      { _id: courseId, instructorId: userId },
      {
        $set: {
          ...update,
          status: 'Edited', // marks the course for admin review; 'Edited' must be allowed by your schema enum
          lastUpdatedAt: new Date(),
          lastUpdatedBy: 'instructor',
        },
      },
      // runValidators: updates are checked against the schema too (blank titles, bad enums)
      { new: true, runValidators: true }
    ).lean<any>()
  } catch (err: any) {
    if (err?.name === 'ValidationError') {
      const fields = Object.keys(err.errors)
      console.error('Course update validation failed on:', fields)
      const message = Object.values(err.errors).map((e: any) => e.message).join(', ')
      return NextResponse.json({ error: message, fields }, { status: 400 })
    }
    console.error('PATCH /api/instructor/courses/[courseId] failed:', err)
    return NextResponse.json({ error: 'Failed to update course' }, { status: 500 })
  }

  if (!updated) return NextResponse.json({ error: 'Course not found' }, { status: 404 })
  return NextResponse.json({ course: serialize(updated) })
}
