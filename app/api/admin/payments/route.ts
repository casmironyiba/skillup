import { NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import Order from '@/models/Order'
import User from '@/models/User'
import Course from '@/models/Course' // adjust to your path
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { escapeRegex } from '@/lib/escapeRegex'

const STATUSES = ['paid', 'pending', 'refunded', 'failed']
const NET = { $subtract: ['$amount', { $ifNull: ['$platformFee', 0] }] }

// GET /api/admin/payments?search=&status=&page=1&limit=20
export async function GET(req: Request) {
  try {
    const denied = await requireAdmin()
    if (denied) return denied

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')?.trim()
    const status = searchParams.get('status')
    const page = Math.max(Number(searchParams.get('page')) || 1, 1)
    const limit = Math.min(Math.max(Number(searchParams.get('limit')) || 20, 1), 50)

    const filter: Record<string, any> = {}
    if (status) {
      if (!STATUSES.includes(status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
      }
      filter.status = status
    }

    await connectDB()

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i')
      const buyers = await User.find({ $or: [{ name: rx }, { email: rx }] })
        .select('_id')
        .limit(100)
        .lean<any[]>()
      filter.$or = [{ userId: { $in: buyers.map((b) => b._id) } }, { stripePaymentIntentId: search }]
    }

    const [rows, total, byStatus, topInstructors] = await Promise.all([
      Order.find(filter)
        .select('userId courseId instructorId amount platformFee status stripePaymentIntentId createdAt')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<any[]>(),
      Order.countDocuments(filter),
      Order.aggregate([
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
        { $match: { status: 'paid' } },
        { $group: { _id: '$instructorId', sales: { $sum: 1 }, gross: { $sum: '$amount' }, net: { $sum: NET } } },
        { $sort: { net: -1 } },
        { $limit: 10 },
      ]),
    ])

    // Resolve names in three batched queries
    const userIds = [
      ...new Set([
        ...rows.flatMap((r) => [String(r.userId), String(r.instructorId)]),
        ...topInstructors.map((t) => String(t._id)),
      ]),
    ]
    const courseIds = [...new Set(rows.map((r) => String(r.courseId)))]
    const [users, courses] = await Promise.all([
      User.find({ _id: { $in: userIds } }).select('name email').lean<any[]>(),
      Course.find({ _id: { $in: courseIds } }).select('title').lean<any[]>(),
    ])
    const userMap = new Map(users.map((u) => [String(u._id), u]))
    const titles = new Map(courses.map((c) => [String(c._id), c.title as string]))

    const stat = (s: string) => byStatus.find((x) => x._id === s) ?? { count: 0, gross: 0, fees: 0 }
    const paid = stat('paid')

    return NextResponse.json({
      payments: rows.map((r) => ({
        id: String(r._id),
        buyerName: userMap.get(String(r.userId))?.name ?? '',
        buyerEmail: userMap.get(String(r.userId))?.email ?? '',
        courseTitle: titles.get(String(r.courseId)) ?? 'Deleted course',
        instructorName: userMap.get(String(r.instructorId))?.name ?? '',
        amount: r.amount,
        platformFee: r.platformFee ?? 0,
        net: r.amount - (r.platformFee ?? 0),
        status: r.status,
        paymentRef: r.stripePaymentIntentId ?? '',
        createdAt: new Date(r.createdAt).toISOString(),
      })),
      total,
      pages: Math.max(Math.ceil(total / limit), 1),
      stats: {
        gross: paid.gross,
        platformFees: paid.fees,
        owedToInstructors: paid.gross - paid.fees,
        paidOrders: paid.count,
        refundedCount: stat('refunded').count,
        refundedAmount: stat('refunded').gross,
        pendingCount: stat('pending').count,
        failedCount: stat('failed').count,
      },
      topInstructors: topInstructors.map((t) => ({
        instructorId: String(t._id),
        name: userMap.get(String(t._id))?.name ?? 'Unknown',
        sales: t.sales,
        gross: t.gross,
        net: t.net,
      })),
    })
  } catch (error) {
    console.error('Error loading payments:', error)
    return NextResponse.json({ error: 'Failed to load payments' }, { status: 500 })
  }
}
