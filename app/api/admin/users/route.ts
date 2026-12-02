// app/api/admin/users/route.ts
// List, bulk-update and bulk-delete users. Creating a user stays on your existing POST /api/users.
import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import Course from '@/models/Course'
import { getSessionUserId } from '@/lib/auth/session'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { ROLE_FIELD, ROLES, escapeRegex, lockoutGuard, toAdminUser } from '@/lib/admin/user'

export const dynamic = 'force-dynamic'

const validIds = (ids: unknown): ids is string[] =>
  Array.isArray(ids) && ids.length > 0 && ids.length <= 100 && ids.every((id) => mongoose.isValidObjectId(id))

const SORT_FIELDS: Record<string, string> = { name: 'name', email: 'email', role: ROLE_FIELD, joined: 'createdAt' }

/* -------------------------------- GET ------------------------------------ */
export async function GET(req: NextRequest) {
  try {
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied
    const me = await getSessionUserId()

    const sp = req.nextUrl.searchParams
    const page = Math.max(1, Number(sp.get('page')) || 1)
    const limit = Math.min(5000, Math.max(1, Number(sp.get('limit')) || 10))
    const search = sp.get('search')?.trim()
    const role = sp.get('role')
    const status = sp.get('status')
    const sortField = SORT_FIELDS[sp.get('sort') || 'joined'] || 'createdAt'
    const dir = sp.get('order') === 'asc' ? 1 : -1

    const filter: Record<string, any> = {}
    if (role && (ROLES as readonly string[]).includes(role)) filter[ROLE_FIELD] = role
    if (status === 'active') filter.isActive = { $ne: false }
    if (status === 'inactive') filter.isActive = false
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i')
      filter.$or = [{ name: rx }, { username: rx }, { email: rx }]
    }

    const [users, total, statsAgg] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ [sortField]: dir, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<any[]>(),
      User.countDocuments(filter),
      User.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $ne: ['$isActive', false] }, 1, 0] } },
            admin: { $sum: { $cond: [{ $eq: [`$${ROLE_FIELD}`, 'admin'] }, 1, 0] } },
            instructor: { $sum: { $cond: [{ $eq: [`$${ROLE_FIELD}`, 'instructor'] }, 1, 0] } },
            student: { $sum: { $cond: [{ $eq: [`$${ROLE_FIELD}`, 'student'] }, 1, 0] } },
          },
        },
      ]),
    ])

    const s = statsAgg[0] || { total: 0, active: 0, admin: 0, instructor: 0, student: 0 }
    return NextResponse.json({
      me: me ? String(me) : null,
      users: users.map(toAdminUser),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      stats: { total: s.total, active: s.active, inactive: s.total - s.active, admin: s.admin, instructor: s.instructor, student: s.student },
    })
  } catch (err) {
    console.error('[admin/users GET]', err)
    return NextResponse.json({ message: 'Failed to load users' }, { status: 500 })
  }
}

/* ------------------------------- PATCH ----------------------------------- */
// Body: { ids: string[], isActive?: boolean, userType?: 'admin' | 'instructor' | 'student' }
export async function PATCH(req: NextRequest) {
  try {
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied
    const me = String(await getSessionUserId())

    const { ids, isActive, userType } = await req.json().catch(() => ({}))
    if (!validIds(ids)) return NextResponse.json({ message: 'Invalid user ids' }, { status: 400 })

    const $set: Record<string, unknown> = {}
    if (typeof isActive === 'boolean') $set.isActive = isActive
    if (userType !== undefined) {
      if (!(ROLES as readonly string[]).includes(userType)) return NextResponse.json({ message: 'Invalid role' }, { status: 400 })
      $set[ROLE_FIELD] = userType
    }
    if (!Object.keys($set).length) return NextResponse.json({ message: 'Nothing to update' }, { status: 400 })

    // Deactivating, or moving someone away from admin, must not lock the platform out
    if ($set.isActive === false || ($set[ROLE_FIELD] && $set[ROLE_FIELD] !== 'admin')) {
      const problem = await lockoutGuard(ids, me)
      if (problem) return NextResponse.json({ message: problem }, { status: 400 })
    }

    const result = await User.updateMany({ _id: { $in: ids } }, { $set }, { runValidators: true })
    return NextResponse.json({ modified: result.modifiedCount, matched: result.matchedCount })
  } catch (err) {
    console.error('[admin/users PATCH]', err)
    return NextResponse.json({ message: 'Failed to update users' }, { status: 500 })
  }
}

/* ------------------------------- DELETE ---------------------------------- */
// Body: { ids: string[] }
export async function DELETE(req: NextRequest) {
  try {
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied
    const me = String(await getSessionUserId())

    const { ids } = await req.json().catch(() => ({}))
    if (!validIds(ids)) return NextResponse.json({ message: 'Invalid user ids' }, { status: 400 })

    const problem = await lockoutGuard(ids, me)
    if (problem) return NextResponse.json({ message: problem }, { status: 400 })

    // Don't orphan courses: instructors who still own courses can't be deleted
    const owners = await Course.distinct('instructorId', { instructorId: { $in: ids } })
    if (owners.length > 0) {
      return NextResponse.json(
        {
          message:
            owners.length === 1
              ? 'This instructor still owns courses. Remove or reassign their courses first, or deactivate the account instead.'
              : `${owners.length} of the selected users still own courses. Remove or reassign those courses first, or deactivate the accounts instead.`,
        },
        { status: 409 }
      )
    }

    // NOTE: if your old deleteUser() action also removed a Firebase Auth account or an avatar from Cloudinary,
    // do that here too, before deleteMany.
    const result = await User.deleteMany({ _id: { $in: ids } })
    return NextResponse.json({ deleted: result.deletedCount })
  } catch (err) {
    console.error('[admin/users DELETE]', err)
    return NextResponse.json({ message: 'Failed to delete users' }, { status: 500 })
  }
}
