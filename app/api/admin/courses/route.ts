// app/api/admin/courses/route.ts
// Admin moderation of courses that INSTRUCTORS create. Admins never create or edit course content here.
import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { v2 as cloudinary } from 'cloudinary'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import User from '@/models/User'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import type { CourseStatus } from '@/types/user'

/* ---------------------------- cloudinary --------------------------------- */
// Uploads happen in the browser with an unsigned preset, so only secure_urls are stored.
// Deleting needs signed, server-side access: set CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET (no NEXT_PUBLIC_ prefix).
const OWN_CLOUD = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
const CAN_DESTROY = !!(OWN_CLOUD && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)

cloudinary.config({
  cloud_name: OWN_CLOUD,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
})

type ResourceType = 'image' | 'video' | 'raw'
type CloudAsset = { resourceType: ResourceType; publicId: string }

const CLOUD_URL = /^https?:\/\/res\.cloudinary\.com\/([^/]+)\/(image|video|raw)\/upload\/(.+)$/

/** https://res.cloudinary.com/<cloud>/<type>/upload/[transforms/][v123/]folder/name.ext -> { type, public_id } */
function parseCloudinaryUrl(url: string): CloudAsset | null {
  const m = url.match(CLOUD_URL)
  if (!m) return null
  const [, cloud, resourceType, rest] = m
  if (OWN_CLOUD && cloud !== OWN_CLOUD) return null // never touch assets from another account
  const segments = rest.split('?')[0].split('/')
  const v = segments.findIndex((seg) => /^v\d+$/.test(seg))
  const idSegments = v >= 0 ? segments.slice(v + 1) : segments
  let publicId = decodeURIComponent(idSegments.join('/'))
  if (resourceType !== 'raw') publicId = publicId.replace(/\.[^/.]+$/, '') // raw ids keep their extension
  return publicId ? { resourceType: resourceType as ResourceType, publicId } : null
}

/** Walk a whole course (image, videoUrl, chapters, sections...) and collect every Cloudinary asset. */
function collectAssets(value: unknown, found = new Map<string, CloudAsset>()) {
  if (typeof value === 'string') {
    const asset = parseCloudinaryUrl(value)
    if (asset) found.set(`${asset.resourceType}:${asset.publicId}`, asset)
  } else if (Array.isArray(value)) {
    value.forEach((v) => collectAssets(v, found))
  } else if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    Object.values(value).forEach((v) => collectAssets(v, found)) // skips ObjectId, Date, etc.
  }
  return found
}

/** Delete in batches of 100 per resource type. Returns how many failed. */
async function destroyAssets(assets: CloudAsset[]) {
  let failed = 0
  for (const type of ['image', 'video', 'raw'] as ResourceType[]) {
    const ids = assets.filter((a) => a.resourceType === type).map((a) => a.publicId)
    for (let i = 0; i < ids.length; i += 100) {
      const chunk = ids.slice(i, i + 100)
      try {
        const res = await cloudinary.api.delete_resources(chunk, { resource_type: type, invalidate: true })
        failed += Object.values(res.deleted || {}).filter((d) => d !== 'deleted' && d !== 'not_found').length
      } catch (e) {
        console.error('[cloudinary cleanup]', type, e)
        failed += chunk.length
      }
    }
  }
  return failed
}

/* ------------------------------ config ----------------------------------- */
// 'Edited' = an instructor changed a course after it was reviewed (set by the instructor PATCH route).
const STATUSES: readonly CourseStatus[] = ['Draft', 'Pending', 'Edited', 'Approved', 'Published', 'Rejected']

type AdminAction = 'Approved' | 'Published' | 'Rejected'

// What an admin may do, and which statuses each action may start from.
const ADMIN_TRANSITIONS: Record<AdminAction, CourseStatus[]> = {
  Approved: ['Pending', 'Edited', 'Rejected', 'Published'], // Published -> Approved is "unpublish"
  Published: ['Approved'],
  Rejected: ['Pending', 'Edited', 'Approved'],
}

// Own-property check, so values like "constructor" or "toString" can't pass as actions
const isAdminAction = (s: unknown): s is AdminAction =>
  typeof s === 'string' && Object.prototype.hasOwnProperty.call(ADMIN_TRANSITIONS, s)

const BASE_FILTER = { instructorId: { $exists: true, $ne: null } } // instructor-created courses only

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const validIds = (ids: unknown): ids is string[] =>
  Array.isArray(ids) && ids.length > 0 && ids.length <= 200 && ids.every((id) => mongoose.isValidObjectId(id))

const SORTS: Record<string, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  title: { title: 1 },
  price_desc: { price: -1 },
  price_asc: { price: 1 },
  popular: { enrollmentCount: -1 },
}

/* -------------------------------- GET ------------------------------------ */
export async function GET(req: NextRequest) {
  try {
    const denied = await requireAdmin()
    if (denied) return denied
    await connectDB()

    const sp = req.nextUrl.searchParams
    const page = Math.max(1, Number(sp.get('page')) || 1)
    const limit = Math.min(5000, Math.max(1, Number(sp.get('limit')) || 10))
    const search = sp.get('search')?.trim()
    const status = sp.get('status')
    const category = sp.get('category')
    const instructor = sp.get('instructor')
    const level = sp.get('level')
    const sort = SORTS[sp.get('sort') || 'newest'] || SORTS.newest

    const filter: Record<string, any> = { ...BASE_FILTER }
    if (status && (STATUSES as readonly string[]).includes(status)) filter.status = status
    if (category) filter.category = category
    if (level) filter.level = level
    if (instructor && mongoose.isValidObjectId(instructor)) filter.instructorId = instructor // narrow to one instructor

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i')
      const matching = await User.find({ $or: [{ name: rx }, { email: rx }] })
        .select('_id')
        .limit(100)
        .lean()
      filter.$or = [
        { title: rx },
        { category: rx },
        { description: rx },
        { instructorId: { $in: matching.map((u: any) => u._id) } },
      ]
    }

    const [courses, total, statusCounts, categories, instructorIds] = await Promise.all([
      // chapters/sections can be large; the review drawer loads them separately from /api/admin/courses/[courseId]
      Course.find(filter).select('-chapters -sections').sort(sort).skip((page - 1) * limit).limit(limit).lean<any[]>(),
      Course.countDocuments(filter),
      Course.aggregate([{ $match: BASE_FILTER }, { $group: { _id: '$status', count: { $sum: 1 } } }]), // ignores current filters
      Course.distinct('category', BASE_FILTER),
      Course.distinct('instructorId', BASE_FILTER),
    ])

    // One lookup serves both the instructor dropdown and the per-row instructor details.
    const users = await User.find({ _id: { $in: instructorIds.filter((id: any) => mongoose.isValidObjectId(id)) } })
      .select('name email avatar')
      .sort({ name: 1 })
      .lean<any[]>()
    const byId = new Map(users.map((u) => [String(u._id), u]))

    const stats: Record<string, number> = { total: 0, Draft: 0, Pending: 0, Edited: 0, Approved: 0, Published: 0, Rejected: 0 }
    for (const s of statusCounts) {
      if (s._id in stats) stats[s._id] = s.count
      stats.total += s.count
    }

    return NextResponse.json({
      courses: courses.map((c) => {
        const u = byId.get(String(c.instructorId))
        return {
          ...c,
          _id: String(c._id),
          thumbnail: c.image,
          instructor: u
            ? { _id: String(u._id), name: u.name, email: u.email, avatar: u.avatar }
            : c.instructorName
              ? { _id: String(c.instructorId), name: c.instructorName } // older docs that stored the name on the course
              : null,
        }
      }),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      stats,
      filters: {
        categories: categories.filter(Boolean).sort(),
        instructors: users.map((u) => ({ _id: String(u._id), name: u.name })),
      },
    })
  } catch (err) {
    console.error('[admin/courses GET]', err)
    return NextResponse.json({ message: 'Failed to load courses' }, { status: 500 })
  }
}

/* ------------------------------- PATCH ----------------------------------- */
// Body: { ids: string[], status: 'Approved' | 'Published' | 'Rejected', rejectionReason?: string }
export async function PATCH(req: NextRequest) {
  try {
    const denied = await requireAdmin()
    if (denied) return denied
    await connectDB()

    const { ids, status, rejectionReason } = await req.json().catch(() => ({}))
    if (!validIds(ids)) return NextResponse.json({ message: 'Invalid course ids' }, { status: 400 })
    if (!isAdminAction(status)) return NextResponse.json({ message: 'Invalid status' }, { status: 400 })
    if (status === 'Rejected' && (typeof rejectionReason !== 'string' || !rejectionReason.trim()))
      return NextResponse.json({ message: 'A rejection reason is required' }, { status: 400 })

    const base = { status, lastUpdatedAt: new Date(), lastUpdatedBy: 'admin' as const }

    // Only courses currently in a valid starting state move; anything the instructor just edited is skipped, not overwritten.
    const result = await Course.updateMany(
      { _id: { $in: ids }, ...BASE_FILTER, status: { $in: ADMIN_TRANSITIONS[status] } },
      status === 'Rejected'
        ? { $set: { ...base, rejectionReason: rejectionReason.trim().slice(0, 1000) } }
        : { $set: base, $unset: { rejectionReason: 1 } }, // approving/publishing clears an old reason
      { runValidators: true }
    )

    return NextResponse.json({ modified: result.modifiedCount, requested: ids.length })
  } catch (err) {
    console.error('[admin/courses PATCH]', err)
    return NextResponse.json({ message: 'Failed to update courses' }, { status: 500 })
  }
}

/* ------------------------------- DELETE ---------------------------------- */
// Body: { ids: string[] } — removes the courses, then every Cloudinary file referenced inside them
export async function DELETE(req: NextRequest) {
  try {
    const denied = await requireAdmin()
    if (denied) return denied
    await connectDB()

    const { ids } = await req.json().catch(() => ({}))
    if (!validIds(ids)) return NextResponse.json({ message: 'Invalid course ids' }, { status: 400 })

    const courses = await Course.find({ _id: { $in: ids }, ...BASE_FILTER }).lean()
    const assets = [...collectAssets(courses).values()]

    // DB first: it is the source of truth. A Cloudinary hiccup must not leave half-deleted courses.
    const result = await Course.deleteMany({ _id: { $in: courses.map((c: any) => c._id) } })

    let assetsFailed = 0
    if (assets.length) {
      if (CAN_DESTROY) assetsFailed = await destroyAssets(assets)
      else {
        assetsFailed = assets.length
        console.warn('[admin/courses DELETE] CLOUDINARY_API_KEY/SECRET not set; Cloudinary files were left in place')
      }
    }

    return NextResponse.json({ deleted: result.deletedCount, assetsFound: assets.length, assetsFailed })
  } catch (err) {
    console.error('[admin/courses DELETE]', err)
    return NextResponse.json({ message: 'Failed to delete courses' }, { status: 500 })
  }
}

