// app/api/admin/dashboard/route.ts
// Real platform numbers for the admin dashboard, computed from the Course and User collections.
import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import User from '@/models/User'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export const dynamic = 'force-dynamic'

const DAY = 86_400_000
const RANGES: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 }
const BASE = { instructorId: { $exists: true, $ne: null } } // instructor-created courses only
const STATUSES = ['Draft', 'Pending', 'Edited', 'Approved', 'Published', 'Rejected']

const pct = (current: number, previous: number): number | null =>
  previous === 0 ? (current === 0 ? 0 : null) : Math.round(((current - previous) / previous) * 1000) / 10

/** Bucket keys covering [start, end]: one per day, or one per month for long ranges. */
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

export async function GET(req: NextRequest) {
  try {
    await connectDB()
    const denied = await requireAdmin()
    if (denied) return denied

    const rangeKey = req.nextUrl.searchParams.get('range') || '30d'
    const days = RANGES[rangeKey] ?? 30
    const monthly = days > 90
    const fmt = monthly ? '%Y-%m' : '%Y-%m-%d'

    const now = new Date()
    const start = new Date(now.getTime() - days * DAY)
    const prevStart = new Date(start.getTime() - days * DAY)

    const bucketed = (Model: any, match: Record<string, unknown>) =>
      Model.aggregate([
        { $match: { ...match, createdAt: { $gte: start } } },
        { $group: { _id: { $dateToString: { format: fmt, date: '$createdAt' } }, n: { $sum: 1 } } },
      ])

    const [
      totalCourses,
      statusAgg,
      categoryAgg,
      coursesNow,
      coursesPrev,
      courseSeries,
      totalUsers,
      usersNow,
      usersPrev,
      userSeries,
      roleAgg,
      instructorIds,
      engagementAgg,
      queueRaw,
      topCourses,
      topInstructorsAgg,
      missingCover,
      recentCourses,
      recentUpdates,
      recentUsers,
    ] = await Promise.all([
      Course.countDocuments(BASE),
      Course.aggregate([{ $match: BASE }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Course.aggregate([
        { $match: BASE },
        { $group: { _id: { $ifNull: ['$category', 'Uncategorized'] }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Course.countDocuments({ ...BASE, createdAt: { $gte: start } }),
      Course.countDocuments({ ...BASE, createdAt: { $gte: prevStart, $lt: start } }),
      bucketed(Course, BASE),
      User.countDocuments({}),
      User.countDocuments({ createdAt: { $gte: start } }),
      User.countDocuments({ createdAt: { $gte: prevStart, $lt: start } }),
      bucketed(User, {}),
      User.aggregate([{ $group: { _id: { $ifNull: ['$userType', { $ifNull: ['$role', 'unknown'] }] }, count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Course.distinct('instructorId', BASE),
      Course.aggregate([
        { $match: BASE },
        {
          $group: {
            _id: null,
            enrolled: { $sum: { $ifNull: ['$enrolledCount', 0] } },
            // An estimate: list price x enrolled students on published courses (not actual payments)
            estRevenue: {
              $sum: {
                $cond: [
                  { $eq: ['$status', 'Published'] },
                  { $multiply: [{ $ifNull: ['$price', 0] }, { $ifNull: ['$enrolledCount', 0] }] },
                  0,
                ],
              },
            },
            avgRating: { $avg: { $cond: [{ $and: [{ $eq: ['$status', 'Published'] }, { $gt: ['$rating', 0] }] }, '$rating', null] } },
          },
        },
      ]),
      Course.find({ ...BASE, status: { $in: ['Pending', 'Edited'] } })
        .sort({ createdAt: 1 })
        .limit(100)
        .select('title image category status instructorId createdAt lastUpdatedAt')
        .lean<any[]>(),
      Course.find({ ...BASE, status: 'Published' })
        .sort({ enrolledCount: -1 })
        .limit(5)
        .select('title image category price rating enrolledCount instructorId')
        .lean<any[]>(),
      Course.aggregate([
        { $match: BASE },
        {
          $group: {
            _id: '$instructorId',
            courses: { $sum: 1 },
            published: { $sum: { $cond: [{ $eq: ['$status', 'Published'] }, 1, 0] } },
            enrolled: { $sum: { $ifNull: ['$enrolledCount', 0] } },
          },
        },
        { $sort: { enrolled: -1, published: -1 } },
        { $limit: 5 },
      ]),
      Course.countDocuments({ ...BASE, $or: [{ image: { $exists: false } }, { image: null }, { image: '' }] }),
      Course.find(BASE).sort({ createdAt: -1 }).limit(6).select('title instructorId createdAt').lean<any[]>(),
      Course.find({ ...BASE, lastUpdatedAt: { $exists: true } })
        .sort({ lastUpdatedAt: -1 })
        .limit(8)
        .select('title status instructorId createdAt lastUpdatedAt lastUpdatedBy')
        .lean<any[]>(),
      User.find({}).sort({ createdAt: -1 }).limit(5).select('name username role userType createdAt').lean<any[]>(),
    ])

    /* ----- one user lookup for every instructor we mention ----- */
    const wanted = new Set<string>()
    ;[...queueRaw, ...topCourses, ...recentCourses, ...recentUpdates].forEach((c) => c.instructorId && wanted.add(String(c.instructorId)))
    topInstructorsAgg.forEach((i: any) => i._id && wanted.add(String(i._id)))
    const people = await User.find({ _id: { $in: [...wanted].filter((id) => mongoose.isValidObjectId(id)) } })
      .select('name username email avatar photoURL')
      .lean<any[]>()
    const who = new Map(people.map((u) => [String(u._id), u]))
    const nameOf = (id: unknown) => {
      const u = who.get(String(id))
      return u?.name || u?.username || 'Unknown instructor'
    }

    /* ----- time series, zero-filled ----- */
    const uMap = new Map<string, number>(userSeries.map((r: any) => [r._id, r.n]))
    const cMap = new Map<string, number>(courseSeries.map((r: any) => [r._id, r.n]))
    const series = bucketKeys(start, now, monthly).map((key) => ({ key, users: uMap.get(key) ?? 0, courses: cMap.get(key) ?? 0 }))

    /* ----- status + review queue ----- */
    const statusMap: Record<string, number> = Object.fromEntries(STATUSES.map((s) => [s, 0]))
    for (const s of statusAgg) if (s._id in statusMap) statusMap[s._id] = s.count

    const queue = queueRaw
      .map((c) => {
        const since = new Date((c.status === 'Edited' ? c.lastUpdatedAt : null) ?? c.createdAt)
        return {
          _id: String(c._id),
          title: c.title,
          image: c.image,
          category: c.category,
          status: c.status,
          instructor: nameOf(c.instructorId),
          waitingDays: Math.max(0, Math.floor((now.getTime() - since.getTime()) / DAY)),
        }
      })
      .sort((a, b) => b.waitingDays - a.waitingDays)
    const oldestWaiting = queue[0]?.waitingDays ?? 0

    /* ----- categories: top 6, the rest grouped ----- */
    const top6 = categoryAgg.slice(0, 6).map((c: any) => ({ name: c._id, count: c.count }))
    const rest = categoryAgg.slice(6).reduce((n: number, c: any) => n + c.count, 0)
    const categories = rest ? [...top6, { name: 'Other', count: rest }] : top6

    /* ----- activity feed built from real timestamps ----- */
    const activity: { id: string; type: string; at: string; title?: string; who: string; detail?: string }[] = []
    for (const c of recentCourses)
      activity.push({ id: `c-${c._id}`, type: 'course_created', at: new Date(c.createdAt).toISOString(), title: c.title, who: nameOf(c.instructorId) })
    for (const c of recentUpdates) {
      // skip the "update" stamped when the course was created
      if (Math.abs(new Date(c.lastUpdatedAt).getTime() - new Date(c.createdAt).getTime()) < 60_000) continue
      const byAdmin = c.lastUpdatedBy === 'admin'
      activity.push({
        id: `u-${c._id}-${new Date(c.lastUpdatedAt).getTime()}`,
        type: byAdmin ? 'course_reviewed' : 'course_edited',
        at: new Date(c.lastUpdatedAt).toISOString(),
        title: c.title,
        who: byAdmin ? 'An admin' : nameOf(c.instructorId),
        detail: byAdmin ? c.status : undefined,
      })
    }
    for (const u of recentUsers)
      activity.push({ id: `n-${u._id}`, type: 'user_joined', at: new Date(u.createdAt).toISOString(), who: u.name || u.username || 'New user', detail: u.userType ?? u.role })
    activity.sort((a, b) => +new Date(b.at) - +new Date(a.at))

    /* ----- alerts that only appear when the data says so ----- */
    const alerts: { id: string; level: 'critical' | 'warning' | 'info'; message: string }[] = []
    const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
    if (statusMap.Pending > 0)
      alerts.push({
        id: 'pending',
        level: oldestWaiting >= 7 ? 'critical' : 'warning',
        message: `${plural(statusMap.Pending, 'course')} waiting for a first review${oldestWaiting ? ` (oldest has waited ${plural(oldestWaiting, 'day')})` : ''}`,
      })
    if (statusMap.Edited > 0)
      alerts.push({ id: 'edited', level: 'warning', message: `${plural(statusMap.Edited, 'course')} edited by instructors since their last review` })
    if (statusMap.Approved > 0)
      alerts.push({ id: 'approved', level: 'info', message: `${plural(statusMap.Approved, 'approved course')} not published yet` })
    if (missingCover > 0) alerts.push({ id: 'cover', level: 'info', message: `${plural(missingCover, 'course')} missing a cover image` })

    const eng = engagementAgg[0] || {}
    return NextResponse.json({
      range: rangeKey,
      days,
      monthly,
      generatedAt: now.toISOString(),
      totals: {
        users: totalUsers,
        instructors: instructorIds.length,
        courses: totalCourses,
        published: statusMap.Published,
        awaitingReview: statusMap.Pending + statusMap.Edited,
        oldestWaitingDays: oldestWaiting,
        enrolled: eng.enrolled ?? 0,
        estRevenue: eng.estRevenue ?? 0,
        avgRating: eng.avgRating ? Math.round(eng.avgRating * 10) / 10 : null,
      },
      deltas: {
        users: { current: usersNow, previous: usersPrev, pct: pct(usersNow, usersPrev) },
        courses: { current: coursesNow, previous: coursesPrev, pct: pct(coursesNow, coursesPrev) },
      },
      series,
      statusBreakdown: STATUSES.map((status) => ({ status, count: statusMap[status] })),
      categories,
      roles: roleAgg.map((r: any) => ({ role: String(r._id), count: r.count })),
      queue: queue.slice(0, 6),
      topCourses: topCourses.map((c) => ({
        _id: String(c._id),
        title: c.title,
        image: c.image,
        category: c.category,
        price: c.price ?? 0,
        rating: c.rating ?? 0,
        enrolled: c.enrolledCount ?? 0,
        instructor: nameOf(c.instructorId),
      })),
      topInstructors: topInstructorsAgg.map((i: any) => {
        const u = who.get(String(i._id))
        return { _id: String(i._id), name: u?.name || u?.username || 'Unknown instructor', email: u?.email, avatar: u?.photoURL ?? u?.avatar, courses: i.courses, published: i.published, enrolled: i.enrolled }
      }),
      activity: activity.slice(0, 10),
      alerts,
    })
  } catch (err) {
    console.error('[admin/dashboard GET]', err)
    return NextResponse.json({ message: 'Failed to load dashboard' }, { status: 500 })
  }
}
