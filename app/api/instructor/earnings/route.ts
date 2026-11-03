import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Order from '@/models/Order'
import Course from '@/models/Course' // adjust to your path
import { requireInstructor } from '@/lib/auth/requireInstructor'

const RANGE_DAYS: Record<string, number | null> = { '30d': 30, '90d': 90, '12m': 365, all: null }
const NET = { $subtract: ['$amount', { $ifNull: ['$platformFee', 0] }] }

export async function GET(req: Request) {
  try {
    const auth = await requireInstructor()
    if ('response' in auth) return auth.response

    const range = new URL(req.url).searchParams.get('range') ?? '30d'
    if (!(range in RANGE_DAYS)) {
      return NextResponse.json({ error: 'Invalid range' }, { status: 400 })
    }
    const days = RANGE_DAYS[range]

    await connectDB()

    // aggregate() does not cast ids, so convert explicitly
    const instructorId = new mongoose.Types.ObjectId(auth.user.id)
    const base: Record<string, any> = { instructorId }
    if (days) base.createdAt = { $gte: new Date(Date.now() - days * 86_400_000) }

    const [byStatus, byCourse, monthly, recent] = await Promise.all([
      Order.aggregate([
        { $match: { ...base, status: { $in: ['paid', 'refunded'] } } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            gross: { $sum: '$amount' },
            fees: { $sum: { $ifNull: ['$platformFee', 0] } },
          },
        },
      ]),
      Order.aggregate([
        { $match: { ...base, status: 'paid' } },
        { $group: { _id: '$courseId', sales: { $sum: 1 }, gross: { $sum: '$amount' }, net: { $sum: NET } } },
        { $sort: { net: -1 } },
        { $limit: 50 },
      ]),
      Order.aggregate([
        { $match: { ...base, status: 'paid' } },
        {
          $group: {
            _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
            net: { $sum: NET },
            sales: { $sum: 1 },
          },
        },
        { $sort: { '_id.y': 1, '_id.m': 1 } },
      ]),
      Order.find({ ...base, status: { $in: ['paid', 'refunded'] } })
        .select('courseId amount platformFee status createdAt') // allowlist: no buyer, no payment ids
        .sort({ createdAt: -1 })
        .limit(20)
        .lean<any[]>(),
    ])

    const courseIds = [
      ...new Set([...byCourse.map((c) => String(c._id)), ...recent.map((r) => String(r.courseId))]),
    ]
    const courses = await Course.find({ _id: { $in: courseIds } }).select('title').lean<any[]>()
    const titles = new Map(courses.map((c) => [String(c._id), c.title as string]))

    const paid = byStatus.find((s) => s._id === 'paid') ?? { count: 0, gross: 0, fees: 0 }
    const refunded = byStatus.find((s) => s._id === 'refunded') ?? { count: 0, gross: 0 }

    return NextResponse.json({
      totals: {
        gross: paid.gross,
        fees: paid.fees,
        net: paid.gross - paid.fees,
        sales: paid.count,
        refundedCount: refunded.count,
        refundedAmount: refunded.gross,
      },
      byCourse: byCourse.map((c) => ({
        courseId: String(c._id),
        title: titles.get(String(c._id)) ?? 'Deleted course',
        sales: c.sales,
        gross: c.gross,
        net: c.net,
      })),
      monthly: monthly.slice(-24).map((m) => ({
        label: `${m._id.y}-${String(m._id.m).padStart(2, '0')}`,
        net: m.net,
        sales: m.sales,
      })),
      recent: recent.map((r) => ({
        id: String(r._id),
        title: titles.get(String(r.courseId)) ?? 'Deleted course',
        net: r.amount - (r.platformFee ?? 0),
        status: r.status,
        createdAt: new Date(r.createdAt).toISOString(),
      })),
    })
  } catch (error) {
    console.error('Error loading earnings:', error)
    return NextResponse.json({ error: 'Failed to load earnings' }, { status: 500 })
  }
}
