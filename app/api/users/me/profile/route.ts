import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session'
import { toSafeUser } from '@/lib/auth/sanitize'

const toProfile = (u: any) => {
  const sp = u.studentProfile ?? {}
  const ip = u.instructorProfile ?? {}
  const ap = u.adminProfile ?? {}
  return {
    // common
    name: u.name ?? '',
    email: u.email ?? '',
    bio: u.bio ?? '',
    phone: u.phone ?? '',
    notes: u.notes ?? '',
    // student
    dateOfBirth: sp.dateOfBirth ? new Date(sp.dateOfBirth).toISOString().slice(0, 10) : '',
    education: sp.education ?? '',
    interests: sp.interests ?? [],
    goals: sp.goals ?? [],
    // instructor
    specializations: ip.specializations ?? [],
    experience: ip.experience ?? '',
    certifications: ip.certifications ?? [],
    languages: ip.languages ?? [],
    timeZone: ip.timeZone ?? '',
    personalWebsite: ip.personalWebsite ?? '',
    linkedinProfile: ip.linkedinProfile ?? '',
    // admin (adminLevel and permissions are read-only here)
    department: ap.department ?? '',
    jobTitle: ap.jobTitle ?? '',
    adminLevel: ap.adminLevel ?? '',
    permissions: ap.permissions ?? [],
  }
}

const cleanList = (v: unknown): string[] =>
  Array.isArray(v)
    ? [...new Set(v.map((x) => String(x).trim().slice(0, 60)).filter(Boolean))].slice(0, 20)
    : []

class BadInput extends Error {}

// Reads a trimmed string from the body, enforcing a max length
function text(body: any, key: string, max: number): string {
  const v = String(body[key] ?? '').trim()
  if (v.length > max) throw new BadInput(`${key} is too long (max ${max})`)
  return v
}

// Only http(s) links, so a stored "javascript:" URL can never become a clickable link
function url(body: any, key: string): string {
  const v = text(body, key, 200)
  if (!v) return ''
  try {
    const u = new URL(v)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error()
  } catch {
    throw new BadInput(`${key} must be a valid http(s) link`)
  }
  return v
}

async function sessionId() {
  const id = await getSessionUserId()
  return id && mongoose.Types.ObjectId.isValid(String(id)) ? String(id) : null
}

export async function GET() {
  try {
    const userId = await sessionId()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const user = await User.findById(userId).lean<any>()
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    return NextResponse.json({ profile: toProfile(user) })
  } catch (error) {
    console.error('Error loading profile:', error)
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const userId = await sessionId()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    await connectDB()
    const user: any = await User.findById(userId)
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Common fields (whitelisted: never userType, email, etc.)
    if ('name' in body) {
      const name = text(body, 'name', 100)
      if (!name) throw new BadInput('Name is required')
      user.name = name
    }
    if ('bio' in body) user.bio = text(body, 'bio', 1000)
    if ('phone' in body) user.phone = text(body, 'phone', 30)
    if ('notes' in body) user.notes = text(body, 'notes', 2000)

    // Role-specific fields. Client keys that don't belong to the user's role are ignored.
    if (user.userType === 'student') {
      const next = { ...(user.studentProfile?.toObject?.() ?? {}) }
      if ('education' in body) next.education = text(body, 'education', 200)
      if ('interests' in body) next.interests = cleanList(body.interests)
      if ('goals' in body) next.goals = cleanList(body.goals)
      if ('dateOfBirth' in body) {
        if (!body.dateOfBirth) {
          next.dateOfBirth = undefined
        } else {
          const d = new Date(body.dateOfBirth)
          if (isNaN(d.getTime()) || d > new Date()) throw new BadInput('Invalid date of birth')
          next.dateOfBirth = d
        }
      }
      user.studentProfile = next
    } else if (user.userType === 'instructor') {
      const next = { ...(user.instructorProfile?.toObject?.() ?? {}) }
      if ('experience' in body) next.experience = text(body, 'experience', 2000)
      if ('timeZone' in body) next.timeZone = text(body, 'timeZone', 60)
      if ('personalWebsite' in body) next.personalWebsite = url(body, 'personalWebsite')
      if ('linkedinProfile' in body) next.linkedinProfile = url(body, 'linkedinProfile')
      if ('specializations' in body) next.specializations = cleanList(body.specializations)
      if ('certifications' in body) next.certifications = cleanList(body.certifications)
      if ('languages' in body) next.languages = cleanList(body.languages)
      user.instructorProfile = next
    } else if (user.userType === 'admin') {
      const next = { ...(user.adminProfile?.toObject?.() ?? {}) }
      if ('department' in body) next.department = text(body, 'department', 100)
      if ('jobTitle' in body) next.jobTitle = text(body, 'jobTitle', 100)
      // adminLevel and permissions are deliberately never read from the request body
      user.adminProfile = next
    }

    await user.save()
    return NextResponse.json({ user: toSafeUser(user), profile: toProfile(user) })
  } catch (error) {
    if (error instanceof BadInput) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    console.error('Error updating profile:', error)
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 })
  }
}


