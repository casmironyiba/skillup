// lib/admin/userHelpers.ts
import User from '@/models/User'

// The role lives at `userType` on your Mongoose User model (the add-user form posts `userType`).
// If it's named differently, change it here and everything below follows.
export const ROLE_FIELD = 'userType'
export const ROLES = ['admin', 'instructor', 'student'] as const

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** The only shape the browser ever sees. Passwords and tokens never leave the server. */
export function toAdminUser(u: any) {
  return {
    _id: String(u._id),
    name: u.name ?? u.fullName ?? u.displayName ?? '',
    username: u.username ?? '',
    email: u.email ?? '',
    avatar: u.photoURL ?? u.avatar ?? u.image ?? undefined,
    userType: u[ROLE_FIELD] ?? u.publicMetadata?.userType ?? 'student',
    isActive: u.isActive !== false, // a missing flag counts as active
    emailVerified: !!u.emailVerified,
    phoneNumber: u.phoneNumber ?? '',
    bio: u.bio ?? '',
    interest: u.interest ?? '',
    dateOfBirth: u.dateOfBirth ? new Date(u.dateOfBirth).toISOString().slice(0, 10) : '',
    educationLevel: u.educationLevel ?? '',
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : undefined,
    updatedAt: u.updatedAt ? new Date(u.updatedAt).toISOString() : undefined,
  }
}

/**
 * Protects the platform from locking itself out. Returns an error message, or null when the change is safe.
 * Call it for: deleting users, deactivating users, or moving users away from the admin role.
 */
export async function lockoutGuard(ids: string[], currentUserId: string): Promise<string | null> {
  if (ids.map(String).includes(String(currentUserId))) return 'You can’t do that to your own account.'

  const adminsAffected = await User.countDocuments({ _id: { $in: ids }, [ROLE_FIELD]: 'admin' })
  if (adminsAffected === 0) return null

  const adminsLeft = await User.countDocuments({ _id: { $nin: ids }, [ROLE_FIELD]: 'admin', isActive: { $ne: false } })
  return adminsLeft === 0 ? 'At least one active admin must remain.' : null
}
