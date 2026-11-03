import { NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name
import { COURSE_CODE_RE, normalizeCourseCode } from '@/lib/courseCode'

export async function GET(req: Request) {
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const code = normalizeCourseCode(new URL(req.url).searchParams.get('code') ?? '')
  if (!COURSE_CODE_RE.test(code)) {
    return NextResponse.json({ available: false, error: 'Invalid course code' }, { status: 400 })
  }

  await connectDB()
  const taken = await Course.exists({ code })
  return NextResponse.json({ available: !taken })
}

