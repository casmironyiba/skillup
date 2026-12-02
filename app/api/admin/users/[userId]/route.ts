// app/api/admin/users/[userId]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import Course from '@/models/Course'
import { getSessionUserId } from '@/lib/auth/session'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { ROLE_FIELD, ROLES, lockoutGuard, toAdminUser } from '@/lib/admin/user'

export const dynamic = 'force-dynamic'
type Ctx = { params: Promise<{ userId: string }> }

/* -------------------------------- GET ------------------------------------ */
export async function GET(_req: NextRequest, { params }: Ctx) {
  try {
    const { userId } = await params
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied
    const me = await getSessionUserId()

    if (!mongoose.isValidObjectId(userId)) return NextResponse.json({ message: 'User not found' }, { status: 404 })
    const user = await User.findById(userId).select('-password').lean<any>()
    if (!user) return NextResponse.json({ message: 'User not found' }, { status: 404 })

    const out = toAdminUser(user)
    let courses: any[] = []
    let courseStats = null
    if (out.userType === 'instructor') {
      const all = await Course.find({ instructorId: userId }).sort({ createdAt: -1 }).select('title image status enrolledCount createdAt').lean<any[]>()
      courses = all.slice(0, 10).map((c) => ({ _id: String(c._id), title: c.title, image: c.image, status: c.status, enrolled: c.enrolledCount ?? 0 }))
      courseStats = {
        total: all.length,
        published: all.filter((c) => c.status === 'Published').length,
        awaitingReview: all.filter((c) => c.status === 'Pending' || c.status === 'Edited').length,
        enrolled: all.reduce((n, c) => n + (c.enrolledCount ?? 0), 0),
      }
    }

    return NextResponse.json({ user: out, isSelf: String(me) === userId, courses, courseStats })
  } catch (err) {
    console.error('[admin/users/:id GET]', err)
    return NextResponse.json({ message: 'Failed to load user' }, { status: 500 })
  }
}

/* ------------------------------- PATCH ----------------------------------- */
// Edits profile fields, role and status. Email is intentionally not editable here: it's the sign-in identity.
export async function PATCH(req: NextRequest, { params }: Ctx) {
  try {
    const { userId } = await params
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied
    const me = String(await getSessionUserId())

    if (!mongoose.isValidObjectId(userId)) return NextResponse.json({ message: 'User not found' }, { status: 404 })
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') return NextResponse.json({ message: 'Invalid body' }, { status: 400 })

    const bad = (message: string) => NextResponse.json({ message }, { status: 400 })
    const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim().length <= max ? v.trim() : null)
    const $set: Record<string, unknown> = {}

    if (body.name !== undefined) {
      const v = text(body.name, 80)
      if (v === null || v.length < 2) return bad('Name must be 2–80 characters')
      $set.name = v
    }
    if (body.username !== undefined) {
      const v = text(body.username, 30)
      if (v === null || v.length < 3 || !/^[a-zA-Z0-9._-]+$/.test(v)) return bad('Username must be 3–30 characters: letters, numbers, dot, dash or underscore')
      $set.username = v
    }
    if (body.phoneNumber !== undefined) {
      const v = text(body.phoneNumber, 30)
      if (v === null) return bad('Phone number is too long')
      $set.phoneNumber = v
    }
    if (body.bio !== undefined) {
      const v = text(body.bio, 1000)
      if (v === null) return bad('Bio can be at most 1000 characters')
      $set.bio = v
    }
    if (body.interest !== undefined) {
      const v = text(body.interest, 300)
      if (v === null) return bad('Interests can be at most 300 characters')
      $set.interest = v
    }
    if (body.educationLevel !== undefined) {
      const v = text(body.educationLevel, 50)
      if (v === null) return bad('Invalid education level')
      $set.educationLevel = v
    }
    if (body.dateOfBirth !== undefined) {
      if (body.dateOfBirth === '' || body.dateOfBirth === null) $set.dateOfBirth = null
      else {
        const d = new Date(body.dateOfBirth)
        if (isNaN(d.getTime()) || d > new Date()) return bad('Invalid date of birth')
        $set.dateOfBirth = d
      }
    }
    if (body.userType !== undefined) {
      if (!(ROLES as readonly string[]).includes(body.userType)) return bad('Invalid role')
      $set[ROLE_FIELD] = body.userType
    }
    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') return bad('Invalid status')
      $set.isActive = body.isActive
    }
    if (!Object.keys($set).length) return bad('Nothing to update')

    if ($set.isActive === false || ($set[ROLE_FIELD] && $set[ROLE_FIELD] !== 'admin')) {
      const problem = await lockoutGuard([userId], me)
      if (problem) return bad(problem)
    }

    const updated = await User.findByIdAndUpdate(userId, { $set }, { new: true, runValidators: true }).select('-password').lean<any>()
    if (!updated) return NextResponse.json({ message: 'User not found' }, { status: 404 })
    return NextResponse.json({ user: toAdminUser(updated) })
  } catch (err: any) {
    if (err?.code === 11000) return NextResponse.json({ message: 'That username is already taken' }, { status: 409 })
    if (err?.name === 'ValidationError') {
      return NextResponse.json({ message: Object.values(err.errors).map((e: any) => e.message).join(', ') }, { status: 400 })
    }
    console.error('[admin/users/:id PATCH]', err)
    return NextResponse.json({ message: 'Failed to update user' }, { status: 500 })
  }
}
/* ------------------------------- DELETE ---------------------------------- */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  try {
    const { userId } = await params
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied
    const me = String(await getSessionUserId())

    if (!mongoose.isValidObjectId(userId)) return NextResponse.json({ message: 'User not found' }, { status: 404 })

    // Same lock-out rules as deactivating: not yourself, not the last active admin
    const problem = await lockoutGuard([userId], me)
    if (problem) return NextResponse.json({ message: problem }, { status: 400 })

    // Deleting an instructor would leave their courses with no owner
    const courseCount = await Course.countDocuments({ instructorId: userId })
    if (courseCount > 0) {
      return NextResponse.json(
        { message: `This instructor still has ${courseCount} course${courseCount === 1 ? '' : 's'}. Delete or reassign them first.` },
        { status: 409 }
      )
    }

    const result = await User.deleteOne({ _id: userId })
    if (!result.deletedCount) return NextResponse.json({ message: 'User not found' }, { status: 404 })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin/users/:id DELETE]', err)
    return NextResponse.json({ message: 'Failed to delete user' }, { status: 500 })
  }
}
