import { NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import CourseProgress from '@/models/CourseProgress'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name
import { COURSE_CODE_RE, COURSE_CODE_HINT, normalizeCourseCode } from '@/lib/courseCode'
import { toClientChapters } from '@/lib/courseTree'

const LEVELS = ['Beginner', 'Intermediate', 'Advanced']
const cloudPrefix = `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/`
// Top-level `_id` becomes `id`, and so does every chapter / section / material `_id` (the editor keys by `id`)
const serialize = ({ _id, __v, ...course }: any) => ({
  ...course,
  id: String(_id),
  chapters: toClientChapters(course.chapters),
})

export async function GET() {
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    await connectDB()

    const docs = await Course.find({ instructorId: userId })
      .sort({ createdAt: -1 })
      .lean<any[]>()

    // One grouped query for all enrollment counts
    const counts = docs.length
      ? await CourseProgress.aggregate([
          { $match: { courseId: { $in: docs.map((d) => d._id) } } },
          { $group: { _id: '$courseId', count: { $sum: 1 } } },
        ])
      : []
    const countById = new Map(counts.map((c) => [String(c._id), c.count as number]))

    const courses = docs.map((doc) => ({
      ...serialize(doc),
      instructorId: String(doc.instructorId ?? userId),
      title: doc.title ?? '',
      description: doc.description ?? '',
      enrollmentCount: countById.get(String(doc._id)) ?? 0,
    }))

    return NextResponse.json({ courses })
  } catch (err) {
    console.error('GET /api/instructor/courses failed:', err)
    return NextResponse.json({ error: 'Failed to load courses' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectDB()

  // Authorize first: only active instructors (and admins) can create courses.
  // userType must be in the select, otherwise Mongo never returns it.
  const user = await User.findById(userId).select('name email userType isActive').lean<any>()
  const role = user?.userType
  if (!user || user.isActive === false || (role !== 'instructor' && role !== 'admin')) {
    return NextResponse.json({ error: 'Only instructors can create courses' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
  }
  const bad = (msg: string) => NextResponse.json({ error: msg }, { status: 400 })

  const { title, description, category, level, price, image, videoUrl, chapters } = body

  if (typeof title !== 'string' || !title.trim() || title.length > 150) return bad('Invalid title')
  if (typeof description !== 'string' || !description.trim() || description.length > 5000) return bad('Invalid description')
  if (typeof category !== 'string' || !category || category.length > 50) return bad('Invalid category')
  if (!LEVELS.includes(level)) return bad('Invalid level')

  const code = typeof body.code === 'string' ? normalizeCourseCode(body.code) : ''
  if (!COURSE_CODE_RE.test(code)) return bad(`Course code must be ${COURSE_CODE_HINT}`)

  if (typeof price !== 'number' || !isFinite(price) || price < 0 || price > 100000) return bad('Invalid price')
  if (typeof image !== 'string' || !image.startsWith(cloudPrefix)) return bad('Invalid image URL')
  if (!Array.isArray(videoUrl) || videoUrl.length !== 1 ||
      typeof videoUrl[0] !== 'string' || !videoUrl[0].startsWith(cloudPrefix)) return bad('Invalid preview video URL')
  if (!Array.isArray(chapters) || chapters.length > 200) return bad('Invalid chapters')

  if (await Course.exists({ code })) {
    return NextResponse.json({ error: 'That course code is already in use' }, { status: 409 })
  }

  let created: any
  try {
    created = await Course.create({
      code,
      instructorId: userId, // from the session, never from the client
      instructorName: user.name || user.email || 'Unknown Instructor',
      title: title.trim(),
      description: description.trim(),
      category,
      level,
      price,
      image,
      thumbnails: [image],
      videoUrl,
      coursePreview: { videoUrl: videoUrl[0], title: `${title.trim()} - Course Preview`, thumbnail: image },
      chapters,
      status: 'Pending',
      lastUpdatedBy: 'instructor',
    })
  } catch (err: any) {
    // Someone took the same code between the check above and the save
    if (err?.code === 11000) {
      return NextResponse.json({ error: 'That course code is already in use' }, { status: 409 })
    }
    // A schema rule failed: say which paths, in the response and in the terminal
    if (err?.name === 'ValidationError') {
      const fields = Object.keys(err.errors)
      console.error('Course validation failed on:', fields)
      const message = Object.values(err.errors).map((e: any) => e.message).join(', ')
      return NextResponse.json({ error: message, fields }, { status: 400 })
    }
    console.error('POST /api/instructor/courses failed:', err)
    return NextResponse.json({ error: 'Failed to create course' }, { status: 500 })
  }

  return NextResponse.json({ course: serialize(created.toObject()) }, { status: 201 })
}
//
// import { NextResponse } from 'next/server'
// import connectDB from '@/lib/connectDB'
// import Course from '@/models/Course'
// import CourseProgress from '@/models/CourseProgress'
// import User from '@/models/User'
// import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name
// import { COURSE_CODE_RE, COURSE_CODE_HINT, normalizeCourseCode } from '@/lib/courseCode'
//
// const LEVELS = ['Beginner', 'Intermediate', 'Advanced']
// const cloudPrefix = `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/`
// const serialize = ({ _id, __v, ...course }: any) => ({ ...course, id: String(_id) })
//
// export async function GET() {
//   const userId = await getSessionUserId()
//   if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//
//   try {
//     await connectDB()
//
//     const docs = await Course.find({ instructorId: userId })
//       .sort({ createdAt: -1 })
//       .lean<any[]>()
//
//     // One grouped query for all enrollment counts
//     const counts = docs.length
//       ? await CourseProgress.aggregate([
//           { $match: { courseId: { $in: docs.map((d) => d._id) } } },
//           { $group: { _id: '$courseId', count: { $sum: 1 } } },
//         ])
//       : []
//     const countById = new Map(counts.map((c) => [String(c._id), c.count as number]))
//
//     const courses = docs.map((doc) => ({
//       ...serialize(doc),
//       instructorId: String(doc.instructorId ?? userId),
//       title: doc.title ?? '',
//       description: doc.description ?? '',
//       enrollmentCount: countById.get(String(doc._id)) ?? 0,
//     }))
//
//     return NextResponse.json({ courses })
//   } catch (err) {
//     console.error('GET /api/instructor/courses failed:', err)
//     return NextResponse.json({ error: 'Failed to load courses' }, { status: 500 })
//   }
// }
//
// export async function POST(req: Request) {
//   const userId = await getSessionUserId()
//   if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//
//   await connectDB()
//
//   // Authorize first: only active instructors (and admins) can create courses.
//   // userType must be in the select, otherwise Mongo never returns it.
//   const user = await User.findById(userId).select('name email userType isActive').lean<any>()
//   const role = user?.userType
//   if (!user || user.isActive === false || (role !== 'instructor' && role !== 'admin')) {
//     return NextResponse.json({ error: 'Only instructors can create courses' }, { status: 403 })
//   }
//
//   const body = await req.json().catch(() => null)
//   if (!body || typeof body !== 'object') {
//     return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
//   }
//   const bad = (msg: string) => NextResponse.json({ error: msg }, { status: 400 })
//
//   const { title, description, category, level, price, image, videoUrl, chapters } = body
//
//   if (typeof title !== 'string' || !title.trim() || title.length > 150) return bad('Invalid title')
//   if (typeof description !== 'string' || !description.trim() || description.length > 5000) return bad('Invalid description')
//   if (typeof category !== 'string' || !category || category.length > 50) return bad('Invalid category')
//   if (!LEVELS.includes(level)) return bad('Invalid level')
//
//   const code = typeof body.code === 'string' ? normalizeCourseCode(body.code) : ''
//   if (!COURSE_CODE_RE.test(code)) return bad(`Course code must be ${COURSE_CODE_HINT}`)
//
//   if (typeof price !== 'number' || !isFinite(price) || price < 0 || price > 100000) return bad('Invalid price')
//   if (typeof image !== 'string' || !image.startsWith(cloudPrefix)) return bad('Invalid image URL')
//   if (!Array.isArray(videoUrl) || videoUrl.length !== 1 ||
//       typeof videoUrl[0] !== 'string' || !videoUrl[0].startsWith(cloudPrefix)) return bad('Invalid preview video URL')
//   if (!Array.isArray(chapters) || chapters.length > 200) return bad('Invalid chapters')
//
//   if (await Course.exists({ code })) {
//     return NextResponse.json({ error: 'That course code is already in use' }, { status: 409 })
//   }
//
//   let created: any
//   try {
//     created = await Course.create({
//       code,
//       instructorId: userId, // from the session, never from the client
//       instructorName: user.name || user.email || 'Unknown Instructor',
//       title: title.trim(),
//       description: description.trim(),
//       category,
//       level,
//       price,
//       image,
//       thumbnails: [image],
//       videoUrl,
//       coursePreview: { videoUrl: videoUrl[0], title: `${title.trim()} - Course Preview`, thumbnail: image },
//       chapters,
//       status: 'Pending',
//       lastUpdatedBy: 'instructor',
//     })
//   } catch (err: any) {
//     // Someone took the same code between the check above and the save
//     if (err?.code === 11000) {
//       return NextResponse.json({ error: 'That course code is already in use' }, { status: 409 })
//     }
//     // A schema rule failed: say which paths, in the response and in the terminal
//     if (err?.name === 'ValidationError') {
//       const fields = Object.keys(err.errors)
//       console.error('Course validation failed on:', fields)
//       const message = Object.values(err.errors).map((e: any) => e.message).join(', ')
//       return NextResponse.json({ error: message, fields }, { status: 400 })
//     }
//     console.error('POST /api/instructor/courses failed:', err)
//     return NextResponse.json({ error: 'Failed to create course' }, { status: 500 })
//   }
//
//   return NextResponse.json({ course: serialize(created.toObject()) }, { status: 201 })
// }
//
