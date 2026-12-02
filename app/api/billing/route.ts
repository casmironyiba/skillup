// app/api/billing/route.ts
// Everything the student billing page needs, for the signed-in student only.
// The student is identified from the session, never from anything the browser sends.
import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Transaction from '@/models/Transaction'
import Course from '@/models/Course'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'

const DAY = 86_400_000
const PERIODS: Record<string, number | null> = { '7d': 7, '30d': 30, '90d': 90, '12m': 365, all: null }

function bucketKeys(start: Date, end: Date, monthly: boolean): string[] {
  const keys: string[] = []
  const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), monthly ? 1 : start.getUTCDate()))
  while (d.getTime() <= end.getTime()) {
    keys.push(d.toISOString().slice(0, monthly ? 7 : 10))
    if (monthly) d.setUTCMonth(d.getUTCMonth() + 1)
    else d.setUTCDate(d.getUTCDate() + 1)
  }
  return keys
}

const iso = (d: unknown) => (d ? new Date(d as any).toISOString() : undefined)

function normalize(t: any) {
  return {
    id: String(t._id),
    type: t.type as string,
    status: t.status as string,
    amount: t.amount ?? 0,
    currency: (t.currency || 'USD').toUpperCase(),
    title: t.courseName || t.subscriptionType || t.description || (t.type === 'payout' ? 'Payout' : 'Payment'),
    subtitle: t.instructor || undefined,
    courseId: t.courseId ? String(t.courseId) : undefined,
    gateway: t.gateway || undefined,
    paymentMethod: t.paymentMethod || undefined,
    reference: t.reference || t.paymentIntentId || undefined,
    invoiceUrl: t.invoiceUrl || undefined,
    nextBilling: iso(t.nextBilling),
    createdAt: iso(t.createdAt),
  }
}

export async function GET(req: NextRequest) {
  try {
    await connectDB()
    const me = await getSessionUserId()
    if (!me) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

    const sp = req.nextUrl.searchParams
    const page = Math.max(1, Number(sp.get('page')) || 1)
    const limit = Math.min(5000, Math.max(1, Number(sp.get('limit')) || 10))
    const periodKey = sp.get('period') && sp.get('period')! in PERIODS ? sp.get('period')! : '30d'
    const status = sp.get('status')
    const type = sp.get('type')
    const search = sp.get('search')?.trim().toLowerCase()

    const now = new Date()
    const days = PERIODS[periodKey]
    const start = days ? new Date(now.getTime() - days * DAY) : null
    const prevStart = days && start ? new Date(start.getTime() - days * DAY) : null

    // A student has at most a few hundred transactions, so one query and in-memory maths keeps this simple and exact.
    const all = await Transaction.find({ userId: me }).sort({ createdAt: -1 }).limit(5000).lean<any[]>()
    const at = (t: any) => new Date(t.createdAt).getTime()

    const inPeriod = start ? all.filter((t) => at(t) >= start.getTime()) : all
    const prev = prevStart && start ? all.filter((t) => at(t) >= prevStart.getTime() && at(t) < start.getTime()) : []

    /* ----- totals per currency, with the previous period for comparison ----- */
    const spentMap = new Map<string, { amount: number; previous: number }>()
    const bump = (cur: string, key: 'amount' | 'previous', n: number) => {
      const e = spentMap.get(cur) ?? { amount: 0, previous: 0 }
      e[key] += n
      spentMap.set(cur, e)
    }
    inPeriod.filter((t) => t.status === 'success' && t.type !== 'payout').forEach((t) => bump((t.currency || 'USD').toUpperCase(), 'amount', t.amount ?? 0))
    prev.filter((t) => t.status === 'success' && t.type !== 'payout').forEach((t) => bump((t.currency || 'USD').toUpperCase(), 'previous', t.amount ?? 0))
    const spent = [...spentMap.entries()].map(([currency, v]) => ({ currency, ...v })).sort((a, b) => b.amount - a.amount)
    const primaryCurrency = spent[0]?.currency || (all[0]?.currency || 'USD').toUpperCase()

    /* ----- spending over time (primary currency) ----- */
    const monthly = !days || days > 90
    const earliest = all.length ? new Date(all[all.length - 1].createdAt) : now
    const seriesStart = start ?? new Date(Math.max(earliest.getTime(), now.getTime() - 730 * DAY))
    const bucket = new Map<string, number>()
    for (const t of inPeriod) {
      if (t.status !== 'success' || t.type === 'payout' || (t.currency || 'USD').toUpperCase() !== primaryCurrency) continue
      const key = new Date(t.createdAt).toISOString().slice(0, monthly ? 7 : 10)
      bucket.set(key, (bucket.get(key) ?? 0) + (t.amount ?? 0))
    }
    const series = bucketKeys(seriesStart, now, monthly).map((key) => ({ key, amount: Math.round((bucket.get(key) ?? 0) * 100) / 100 }))

    /* ----- the filtered, paged list ----- */
    let rows = inPeriod.filter((t) => t.type !== 'payout')
    if (status && ['success', 'pending', 'failed', 'refunded'].includes(status)) rows = rows.filter((t) => t.status === status)
    if (type && ['purchase', 'subscription'].includes(type)) rows = rows.filter((t) => t.type === type)
    if (search) {
      rows = rows.filter((t) =>
        [t.courseName, t.subscriptionType, t.description, t.instructor, t.reference, t.paymentIntentId, String(t._id)].some((v) => String(v ?? '').toLowerCase().includes(search))
      )
    }
    const total = rows.length
    const pageRows = rows.slice((page - 1) * limit, page * limit)

    /* ----- courses this student has bought (all time, one entry per course) ----- */
    const bought = new Map<string, any>()
    for (const t of all) {
      if (t.status === 'success' && t.type === 'purchase' && t.courseId && !bought.has(String(t.courseId))) bought.set(String(t.courseId), t)
    }
    const courseDocs = await Course.find({ _id: { $in: [...bought.keys()].filter((id) => mongoose.isValidObjectId(id)) } })
      .select('title slug image category instructorId')
      .lean<any[]>()
    const courseById = new Map(courseDocs.map((c) => [String(c._id), c]))
    const instructorDocs = await User.find({ _id: { $in: courseDocs.map((c) => c.instructorId).filter((id) => mongoose.isValidObjectId(id)) } })
      .select('name username')
      .lean<any[]>()
    const instructorName = new Map(instructorDocs.map((u) => [String(u._id), u.name || u.username]))

    const courses = [...bought.entries()].map(([courseId, t]) => {
      const c = courseById.get(courseId)
      return {
        courseId,
        slug: c?.slug,
        title: c?.title || t.courseName || 'Course',
        image: c?.image,
        category: c?.category,
        instructor: (c && instructorName.get(String(c.instructorId))) || t.instructor,
        available: !!c,
        purchasedAt: iso(t.createdAt),
        amount: t.amount ?? 0,
        currency: (t.currency || 'USD').toUpperCase(),
        transaction: normalize(t),
      }
    })

    /* ----- subscriptions that renew in the future ----- */
    const upcoming: { title: string; amount: number; currency: string; nextBilling: string }[] = []
    const seenSub = new Set<string>()
    for (const t of all) {
      if (t.type !== 'subscription' || t.status !== 'success' || !t.nextBilling || new Date(t.nextBilling) <= now) continue
      const k = t.subscriptionType || String(t._id)
      if (seenSub.has(k)) continue
      seenSub.add(k)
      upcoming.push({ title: t.subscriptionType || 'Subscription', amount: t.amount ?? 0, currency: (t.currency || 'USD').toUpperCase(), nextBilling: iso(t.nextBilling)! })
    }
    upcoming.sort((a, b) => +new Date(a.nextBilling) - +new Date(b.nextBilling))

    const student = await User.findById(me).select('name username email').lean<any>()

    const countOf = (s: string) => inPeriod.filter((t) => t.type !== 'payout' && t.status === s).length
    return NextResponse.json({
      student: { name: student?.name || student?.username || '', email: student?.email || '' },
      period: periodKey,
      monthly,
      primaryCurrency,
      summary: {
        spent,
        total: inPeriod.filter((t) => t.type !== 'payout').length,
        success: countOf('success'),
        pending: countOf('pending'),
        failed: countOf('failed'),
        refunded: countOf('refunded'),
        coursesOwned: courses.length,
      },
      series,
      recent: inPeriod.filter((t) => t.type !== 'payout').slice(0, 5).map(normalize),
      transactions: pageRows.map(normalize),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      courses,
      upcoming,
    })
  } catch (err) {
    console.error('[billing GET]', err)
    return NextResponse.json({ message: 'Failed to load billing' }, { status: 500 })
  }
}
