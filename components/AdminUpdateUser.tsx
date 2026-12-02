'use client'

import React, { useEffect, useState } from 'react'
import {
  AlertCircle,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  XCircle,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useAuth } from '@/context/AuthContext'
import type { IBaseUser, UserRole } from '@/types/user'

const API = '/api/admin/users'

type Props = {
  id: string
}

type Message = { type: 'success' | 'error'; text: string }

/* -------------------------------------------------------------------------- */
/*  Helpers (outside the component so they are not re-created on every render) */
/* -------------------------------------------------------------------------- */

async function patchUser(id: string, body: { userType?: UserRole; isActive?: boolean }) {
  const res = await fetch(`${API}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new Error(json?.error || json?.message || 'Request failed')
  return json.user as IBaseUser
}

const formatDateTime = (iso?: string) => {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d.toLocaleString()
}

const formatDate = (iso?: string) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString()
}

const ROLE_DOT: Record<UserRole, string> = {
  admin: 'bg-purple-500',
  instructor: 'bg-blue-500',
  student: 'bg-green-500',
}

const BADGES = {
  active: {
    true: { icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50', text: 'Active' },
    false: { icon: XCircle, color: 'text-red-600 bg-red-50', text: 'Inactive' },
  },
  verified: {
    true: { icon: CheckCircle2, color: 'text-blue-600 bg-blue-50', text: 'Verified' },
    false: { icon: Clock, color: 'text-amber-600 bg-amber-50', text: 'Pending' },
  },
  signed: {
    true: { icon: CheckCircle2, color: 'text-green-600 bg-green-50', text: 'Signed In' },
    false: { icon: XCircle, color: 'text-gray-600 bg-gray-50', text: 'Not Signed In' },
  },
} as const

function StatusBadge({ status, type }: { status: boolean; type: keyof typeof BADGES }) {
  const config = BADGES[type][status ? 'true' : 'false']
  const Icon = config.icon
  return (
    <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
      <Icon size={16} />
      {config.text}
    </div>
  )
}

function InfoCard({
  icon: Icon,
  title,
  value,
  color = 'text-gray-600',
}: {
  icon: React.ElementType
  title: string
  value: string | number
  color?: string
}) {
  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg bg-gray-50 ${color}`}>
          <Icon size={20} />
        </div>
        <div>
          <p className="text-sm text-gray-600">{title}</p>
          <p className="font-semibold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  )
}

function FormField({
  label,
  children,
  required = false,
  error,
  hint,
  className = '',
}: {
  label: string
  children: React.ReactNode
  required?: boolean
  error?: string
  hint?: string
  className?: string
}) {
  return (
    <div className={`bg-white rounded-lg p-4 border border-gray-200 shadow-sm ${className}`}>
      <div className="flex items-center gap-2 mb-3">
        <Label
          className={`text-gray-900 font-medium ${required ? 'after:content-["*"] after:text-red-500 after:ml-1' : ''}`}
        >
          {label}
        </Label>
        {hint && (
          <div className="group relative">
            <Info size={16} className="text-gray-400 cursor-help hover:text-blue-500 transition-colors" />
            <div className="absolute left-0 top-6 bg-gray-900 text-white text-xs rounded-lg px-3 py-2 opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap max-w-xs shadow-lg">
              {hint}
            </div>
          </div>
        )}
      </div>
      {children}
      {error && (
        <div className="flex items-center gap-2 mt-2 p-2 bg-red-50 rounded-md">
          <AlertCircle size={14} className="text-red-500" />
          <span className="text-red-600 text-sm">{error}</span>
        </div>
      )}
    </div>
  )
}

function Avatar({ user }: { user: IBaseUser }) {
  const name = user.name || user.username || user.email
  if (user.photoURL) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.photoURL} alt={name} className="w-24 h-24 rounded-full object-cover" />
  }
  return (
    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-3xl font-bold">
      {name.charAt(0).toUpperCase()}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export default function AdminUpdateUser({ id }: Props) {
  const { user: me } = useAuth()

  const [user, setUser] = useState<IBaseUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [role, setRole] = useState<UserRole | ''>('')
  const [roleError, setRoleError] = useState('')
  const [saving, setSaving] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)

  const isSelf = !!me && String(me.id) === id // the server also blocks self lock-out and self demotion

  // Load the user
  useEffect(() => {
    const controller = new AbortController()
    ;(async () => {
      try {
        setLoading(true)
        setLoadError(null)
        const res = await fetch(`${API}/${id}`, { signal: controller.signal })
        const json = await res.json().catch(() => null)
        if (!res.ok) throw new Error(json?.error || 'Failed to load user')
        setUser(json.user)
        setRole(json.user.userType)
      } catch (e: any) {
        if (e?.name !== 'AbortError') setLoadError(e?.message || 'Failed to load user')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    })()
    return () => controller.abort()
  }, [id])

  // Messages disappear after 3 seconds
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(null), 3000)
    return () => clearTimeout(t)
  }, [message])

  // Takes effect immediately, so it is saved straight away
  const handleActiveToggle = async (next: boolean) => {
    if (!user) return
    const previous = user.isActive
    setUser({ ...user, isActive: next }) // optimistic
    setUpdatingStatus(true)
    try {
      const updated = await patchUser(id, { isActive: next })
      setUser(updated)
      setMessage({ type: 'success', text: `User ${next ? 'activated' : 'deactivated'} successfully` })
    } catch (e: any) {
      setUser((u) => (u ? { ...u, isActive: previous } : u)) // revert
      setMessage({ type: 'error', text: e?.message || 'Error updating user status' })
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!role) {
      setRoleError('Role selection is required')
      return
    }
    setSaving(true)
    try {
      const updated = await patchUser(id, { userType: role })
      setUser(updated)
      setRole(updated.userType)
      setMessage({ type: 'success', text: `Role updated to ${updated.userType}` })
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Error updating role' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (loadError || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900">Couldn’t load this user</h2>
          <p className="text-sm text-gray-600 mt-2">{loadError ?? 'User not found'}</p>
        </div>
      </div>
    )
  }

  const displayName = user.name || user.username || 'Unknown User'
  const roleUnchanged = role === user.userType

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <div className="w-2 h-8 bg-blue-500 rounded-full" />
            User Management Dashboard
          </h1>
          <p className="text-gray-600 mt-2">Update user roles and manage account status</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Profile */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-6">
              <div className="text-center mb-6">
                <div className="mx-auto mb-4 w-24 h-24">
                  <Avatar user={user} />
                </div>
                <h2 className="text-xl font-bold text-gray-900">{displayName}</h2>
                {user.username && <p className="text-gray-600">@{user.username}</p>}
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Account Status</span>
                  <StatusBadge status={user.isActive} type="active" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Email Status</span>
                  <StatusBadge status={user.isEmailVerified} type="verified" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Login Status</span>
                  <StatusBadge status={user.hasSignedIn} type="signed" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <InfoCard icon={CalendarPlus} title="Joined" value={formatDate(user.createdAt)} color="text-blue-600" />
                <InfoCard icon={Flame} title="Streak" value={`${user.streak} days`} color="text-orange-600" />
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Account control */}
              <FormField
                label="Account Control"
                hint="Toggle to activate/deactivate user account. Inactive users cannot access the system."
                className="border-l-4 border-l-blue-500"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Switch
                      checked={user.isActive}
                      onCheckedChange={handleActiveToggle}
                      disabled={updatingStatus || isSelf}
                      className="data-[state=checked]:bg-emerald-500"
                    />
                    <div>
                      <span className={`font-medium ${user.isActive ? 'text-emerald-600' : 'text-red-600'}`}>
                        {user.isActive ? 'Account Active' : 'Account Inactive'}
                      </span>
                      <p className="text-sm text-gray-600">
                        {isSelf
                          ? "You can't deactivate your own account"
                          : user.isActive
                          ? 'User can access all features'
                          : 'User access is restricted'}
                      </p>
                    </div>
                  </div>
                  {updatingStatus && (
                    <div className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full" />
                  )}
                </div>
              </FormField>

              {/* Basic information (read-only) */}
              <div className="grid md:grid-cols-2 gap-6">
                <FormField label="Full Name" hint="User's display name in the system">
                  <Input type="text" className="border-gray-300" value={user.name || ''} readOnly />
                </FormField>
                <FormField label="Username" hint="Unique identifier for the user">
                  <Input type="text" className="border-gray-300" value={user.username || ''} readOnly />
                </FormField>
              </div>

              <FormField label="Email Address" hint="Primary contact email for the user">
                <Input type="email" className="border-gray-300" value={user.email} readOnly />
              </FormField>

              {/* Additional information */}
              <div className="grid md:grid-cols-2 gap-6">
                <FormField label="Last Login" hint="When the user last accessed their account">
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-md">
                    <Calendar size={16} className="text-gray-500" />
                    <span className="text-gray-700">{formatDateTime(user.lastLoggedIn) ?? 'Never logged in'}</span>
                  </div>
                </FormField>

                <FormField label="User Type" hint="Current user classification in the system">
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-md">
                    <div className={`w-3 h-3 rounded-full ${ROLE_DOT[user.userType]}`} />
                    <span className="text-gray-700 capitalize">{user.userType}</span>
                  </div>
                </FormField>
              </div>

              {/* Role */}
              <FormField
                label="Role Assignment"
                required
                error={roleError}
                hint="Select the user's role to determine their permissions and access level"
                className="border-l-4 border-l-amber-500"
              >
                <select
                  className={`w-full p-3 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-blue-500 transition-colors disabled:bg-gray-100 ${
                    roleError ? 'border-red-500' : ''
                  }`}
                  value={role}
                  disabled={isSelf}
                  onChange={(e) => {
                    setRole(e.target.value as UserRole)
                    setRoleError('')
                  }}
                >
                  <option value="" disabled>
                    Choose a role...
                  </option>
                  <option value="admin">🔧 Admin - Full system access & management</option>
                  <option value="instructor">👨‍🏫 Instructor - Course creation & management</option>
                  <option value="student">🎓 Student - Learning access & progress tracking</option>
                </select>
                {isSelf && <p className="text-sm text-gray-500 mt-2">You cant change your own role.</p>}
                {!isSelf && !roleUnchanged && role && (
                  <p className="text-sm text-amber-700 mt-2">
                    Changing the role removes profile details that belong to the old role.
                  </p>
                )}
              </FormField>

              <div className="flex gap-4 pt-6">
                <button
                  type="submit"
                  disabled={saving || isSelf || roleUnchanged}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-6 rounded-lg transition-colors shadow-sm disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                      Updating Role...
                    </div>
                  ) : (
                    'Update User Role'
                  )}
                </button>
              </div>

              {message && (
                <div
                  className={`p-4 rounded-lg border ${
                    message.type === 'success'
                      ? 'bg-green-50 border-green-200 text-green-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                    <span className="font-medium">{message.text}</span>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

