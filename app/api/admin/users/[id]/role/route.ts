// app/api/admin/users/[id]/role/route.ts
import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name

const ROLES = ['student', 'instructor', 'admin'] as const
type Role = (typeof ROLES)[number]
const isRole = (v: unknown): v is Role => typeof v === 'string' && (ROLES as readonly string[]).includes(v)

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actorId = await getSessionUserId()
  if (!actorId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    await connectDB()

    // Only an active admin may change roles. The role is read from the database, never from the client.
    const actor = await User.findById(actorId).select('userType isActive').lean()
    if (!actor || actor.isActive === false || actor.userType !== 'admin') {
      return NextResponse.json({ error: 'Only admins can change roles' }, { status: 403 })
    }

    const { id } = await params
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: 'Invalid user' }, { status: 400 })

    const body: unknown = await req.json().catch(() => null)
    const role = (body as { userType?: unknown } | null)?.userType
    if (!isRole(role)) return NextResponse.json({ error: 'Invalid role' }, { status: 400 })

    // This also guarantees the platform always keeps an admin: the caller is one, and can't demote themselves
    if (String(id) === String(actorId)) {
      return NextResponse.json({ error: 'You can’t change your own role' }, { status: 400 })
    }

    const target = await User.findById(id)
    if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    if (target.userType !== role) {
      target.userType = role
      // save() (not findByIdAndUpdate) so the schema hook clears the profile that belongs to the old role
      await target.save({ validateModifiedOnly: true })
    }

    return NextResponse.json({ user: { id: String(target._id), userType: target.userType } })
  } catch (err) {
    console.error('PATCH /api/admin/users/[id]/role failed:', err)
    return NextResponse.json({ error: 'Failed to change role' }, { status: 500 })
  }
}
