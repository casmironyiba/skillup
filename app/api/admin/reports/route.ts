// app/api/admin/reports/route.ts
// User-submitted reports. Assumes a Mongoose model at '@/models/Report' with these fields:
//   username, email, uid (optional), message, resolved (Boolean), createdAt (timestamps: true)
// If yours differ, adjust the field names below. The page only reads the normalized shape this route returns.
import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Report from '@/models/Report'
import User from '@/models/User'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { ROLE_FIELD, escapeRegex } from '@/lib/admin/user'

export const dynamic = 'force-dynamic'

const validIds = (ids: unknown): ids is string[] =>
  Array.isArray(ids) && ids.length > 0 && ids.length <= 100 && ids.every((id) => mongoose.isValidObjectId(id))

/* -------------------------------- GET ------------------------------------ */
export async function GET(req: NextRequest) {
  try {
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied

    const sp = req.nextUrl.searchParams
    const page = Math.max(1, Number(sp.get('page')) || 1)
    const limit = Math.min(5000, Math.max(1, Number(sp.get('limit')) || 10))
    const search = sp.get('search')?.trim()
    const status = sp.get('status')
    const dir = sp.get('order') === 'asc' ? 1 : -1

    const filter: Record<string, any> = {}
    if (status === 'resolved') filter.resolved = true
    if (status === 'pending') filter.resolved = { $ne: true }
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i')
      filter.$or = [{ username: rx }, { email: rx }, { message: rx }]
    }

    const [reports, total, statsAgg] = await Promise.all([
      Report.find(filter).sort({ createdAt: dir, _id: 1 }).skip((page - 1) * limit).limit(limit).lean<any[]>(),
      Report.countDocuments(filter),
      Report.aggregate([{ $group: { _id: null, total: { $sum: 1 }, resolved: { $sum: { $cond: [{ $eq: ['$resolved', true] }, 1, 0] } } } }]),
    ])

    // Match reporters to real accounts by email so the admin can open their profile
    const emails = [...new Set(reports.map((r) => String(r.email || '').toLowerCase()).filter(Boolean))]
    const accounts = emails.length
      ? await User.find({ email: { $in: emails } }).select(`name username email avatar photoURL ${ROLE_FIELD}`).lean<any[]>()
      : []
    const byEmail = new Map(accounts.map((u) => [String(u.email).toLowerCase(), u]))

    const s = statsAgg[0] || { total: 0, resolved: 0 }
    return NextResponse.json({
      reports: reports.map((r) => {
        const u = byEmail.get(String(r.email || '').toLowerCase())
        return {
          _id: String(r._id),
          username: r.username || '',
          email: r.email || '',
          uid: r.uid || '',
          message: r.message || '',
          resolved: r.resolved === true,
          createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : undefined,
          reporter: u ? { _id: String(u._id), name: u.name || u.username || u.email, avatar: u.photoURL ?? u.avatar, userType: u[ROLE_FIELD] } : null,
        }
      }),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      stats: { total: s.total, resolved: s.resolved, pending: s.total - s.resolved },
    })
  } catch (err) {
    console.error('[admin/reports GET]', err)
    return NextResponse.json({ message: 'Failed to load reports' }, { status: 500 })
  }
}

/* ------------------------------- PATCH ----------------------------------- */
// Body: { ids: string[], resolved: boolean }
export async function PATCH(req: NextRequest) {
  try {
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied
    const { ids, resolved } = await req.json().catch(() => ({}))
    if (!validIds(ids) || typeof resolved !== 'boolean') return NextResponse.json({ message: 'Invalid request' }, { status: 400 })
    const result = await Report.updateMany({ _id: { $in: ids } }, { $set: { resolved } })
    return NextResponse.json({ modified: result.modifiedCount })
  } catch (err) {
    console.error('[admin/reports PATCH]', err)
    return NextResponse.json({ message: 'Failed to update reports' }, { status: 500 })
  }
}

/* ------------------------------- DELETE ---------------------------------- */
// Body: { ids: string[] }
export async function DELETE(req: NextRequest) {
  try {
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied
    const { ids } = await req.json().catch(() => ({}))
    if (!validIds(ids)) return NextResponse.json({ message: 'Invalid report ids' }, { status: 400 })
    const result = await Report.deleteMany({ _id: { $in: ids } })
    return NextResponse.json({ deleted: result.deletedCount })
  } catch (err) {
    console.error('[admin/reports DELETE]', err)
    return NextResponse.json({ message: 'Failed to delete reports' }, { status: 500 })
  }
}
