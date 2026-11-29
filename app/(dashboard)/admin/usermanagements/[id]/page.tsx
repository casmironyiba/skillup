'use client'

// app/(dashboard)/admin/usermanagements/[id]/page.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Check,
  Copy,
  Mail,
  Pencil,
  Save,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import {
  api,
  Avatar,
  DangerButton,
  displayName,
  fmtDate,
  inputClass,
  ModalShell,
  PrimaryButton,
  RoleBadge,
  RolePicker,
  SecondaryButton,
  Skeleton,
  Spinner,
  StatusPill,
  timeAgo,
  ToastStack,
  useToasts,
  type AdminUser,
  type UserType,
} from '@/components/admin/users/Shared'

const API = '/api/admin/users'
const LIST_ROUTE = '/admin/usermanagements'
const COURSES_ROUTE = '/admin/courses'

const EDUCATION = ['High School', 'Associate Degree', "Bachelor's Degree", "Master's Degree", 'Doctorate', 'Professional Degree', 'Other']

interface DetailResponse {
  user: AdminUser
  isSelf: boolean
  courses: { _id: string; title: string; image?: string; status: string; enrolled: number }[]
  courseStats: { total: number; published: number; awaitingReview: number; enrolled: number } | null
}

type Draft = { name: string; username: string; phoneNumber: string; dateOfBirth: string; educationLevel: string; bio: string; interest: string }
const toDraft = (u: AdminUser): Draft => ({
  name: u.name || '',
  username: u.username || '',
  phoneNumber: u.phoneNumber || '',
  dateOfBirth: u.dateOfBirth || '',
  educationLevel: u.educationLevel || '',
  bio: u.bio || '',
  interest: u.interest || '',
})

const ageFrom = (dob?: string) => {
  if (!dob) return null
  const d = new Date(dob)
  if (isNaN(d.getTime())) return null
  const t = new Date()
  let age = t.getFullYear() - d.getFullYear()
  if (t.getMonth() < d.getMonth() || (t.getMonth() === d.getMonth() && t.getDate() < d.getDate())) age--
  return age >= 0 ? age : null
}

const COURSE_STATUS: Record<string, string> = {
  Draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Pending: 'bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300',
  Edited: 'bg-sky-50 text-sky-800 dark:bg-sky-500/10 dark:text-sky-300',
  Approved: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300',
  Published: 'bg-indigo-50 text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-300',
  Rejected: 'bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300',
}

function Card({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/60">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-700/60">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm font-medium">{children || <span className="font-normal text-slate-400">Not provided</span>}</dd>
    </div>
  )
}

function EditField({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
  )
}

export default function UserDetailPage() {
  const params = useParams()
  const router = useRouter()
  const userId = params?.id as string

  const [detail, setDetail] = useState<DetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<{ message: string; status?: number } | null>(null)
  const [tab, setTab] = useState<'profile' | 'courses' | 'account'>('profile')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [roleDraft, setRoleDraft] = useState<UserType>('student')
  const [busy, setBusy] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [copied, setCopied] = useState(false)
  const { toasts, toast } = useToasts()

  const user = detail?.user ?? null
  const isSelf = !!detail?.isSelf

  const load = useCallback(async () => {
    try {
      const res = await api<DetailResponse>(`${API}/${userId}`)
      setDetail(res)
      setRoleDraft(res.user.userType as UserType)
      setError(null)
    } catch (e: any) {
      setError({ message: e?.message || 'Failed to load user', status: e?.status })
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (userId) load()
  }, [userId, load])

  const changed = useMemo(() => {
    if (!draft || !user) return {} as Partial<Draft>
    const base = toDraft(user)
    return Object.fromEntries((Object.keys(draft) as (keyof Draft)[]).filter((k) => draft[k] !== base[k]).map((k) => [k, draft[k]])) as Partial<Draft>
  }, [draft, user])
  const dirty = editing && Object.keys(changed).length > 0

  // warn before closing the tab with unsaved edits
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const patch = async (body: Record<string, unknown>, success: string) => {
    const res = await api<{ user: AdminUser }>(`${API}/${userId}`, { method: 'PATCH', body: JSON.stringify(body) })
    setDetail((d) => (d ? { ...d, user: res.user } : d))
    setRoleDraft(res.user.userType as UserType)
    toast('success', success)
    return res.user
  }

  const saveProfile = async () => {
    if (!dirty) return setEditing(false)
    setSaving(true)
    try {
      await patch(changed, 'Profile saved')
      setEditing(false)
    } catch (e: any) {
      toast('error', e?.message || 'Could not save')
    } finally {
      setSaving(false)
    }
  }

  const setActive = async (isActive: boolean) => {
    setBusy(true)
    try {
      await patch({ isActive }, isActive ? 'Account activated' : 'Account deactivated')
    } catch (e: any) {
      toast('error', e?.message || 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  const saveRole = async () => {
    setBusy(true)
    try {
      await patch({ userType: roleDraft }, `Role changed to ${roleDraft}`)
      load() // instructor courses tab may appear or disappear
    } catch (e: any) {
      toast('error', e?.message || 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    setBusy(true)
    setDeleteError('')
    try {
      await api(API, { method: 'DELETE', body: JSON.stringify({ ids: [userId] }) })
      router.push(LIST_ROUTE)
    } catch (e: any) {
      setDeleteError(e?.message || 'Could not delete')
      setBusy(false)
    }
  }

  const startEdit = () => {
    if (!user) return
    setDraft(toDraft(user))
    setEditing(true)
    setTab('profile')
  }
  const cancelEdit = () => {
    setEditing(false)
    setDraft(null)
  }
  const set = (k: keyof Draft, v: string) => setDraft((d) => (d ? { ...d, [k]: v } : d))

  /* ------------------------------- states -------------------------------- */
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 dark:bg-slate-950 lg:p-8">
        <div className="mx-auto max-w-[1200px] space-y-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-36 rounded-xl" />
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-96 rounded-xl lg:col-span-2" />
            <Skeleton className="h-96 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !user || !detail) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="max-w-sm text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-rose-500" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">{error?.status === 404 ? 'User not found' : 'Couldn’t load this user'}</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error?.status === 404 ? 'This account doesn’t exist or was deleted.' : error?.message}</p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href={LIST_ROUTE} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
              <ArrowLeft className="h-4 w-4" /> Back to users
            </Link>
            {error?.status !== 404 && <PrimaryButton onClick={() => { setLoading(true); load() }}>Try again</PrimaryButton>}
          </div>
        </div>
      </div>
    )
  }

  const age = ageFrom(user.dateOfBirth)
  const isInstructor = user.userType === 'instructor'
  const tabs = [
    { key: 'profile' as const, label: 'Profile' },
    ...(isInstructor ? [{ key: 'courses' as const, label: `Courses${detail.courseStats ? ` (${detail.courseStats.total})` : ''}` }] : []),
    { key: 'account' as const, label: 'Account' },
  ]
  const activeTab = tabs.some((t) => t.key === tab) ? tab : 'profile'

  return (
    <div className="min-h-screen w-full bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:p-8">
      <ToastStack toasts={toasts} />

      <div className="mx-auto max-w-[1200px] space-y-6">
        <Link href={LIST_ROUTE} className="group inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" /> Back to users
        </Link>

        {/* Header */}
        <header className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/60 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar user={user} size={88} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="truncate text-2xl font-semibold tracking-tight">{displayName(user)}</h1>
                {isSelf && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">You</span>}
              </div>
              {user.username && <p className="text-sm text-slate-500 dark:text-slate-400">@{user.username}</p>}
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                <Mail className="h-4 w-4 text-slate-400" /> {user.email}
                {user.emailVerified && <BadgeCheck className="h-4 w-4 text-emerald-500" aria-label="Email verified" />}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <RoleBadge role={user.userType} />
                <StatusPill active={user.isActive} />
                {user.educationLevel && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">{user.educationLevel}</span>}
                {age !== null && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">{age} years old</span>}
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              {editing ? (
                <>
                  <SecondaryButton onClick={cancelEdit} disabled={saving}>
                    <X className="h-4 w-4" /> Cancel
                  </SecondaryButton>
                  <PrimaryButton onClick={saveProfile} disabled={saving || !dirty}>
                    {saving ? <Spinner /> : <Save className="h-4 w-4" />} Save changes
                  </PrimaryButton>
                </>
              ) : (
                <SecondaryButton onClick={startEdit}>
                  <Pencil className="h-4 w-4" /> Edit profile
                </SecondaryButton>
              )}
            </div>
          </div>

          {/* Tabs */}
          <nav className="-mb-5 mt-6 flex gap-1 border-t border-slate-100 pt-1 dark:border-slate-700/60 sm:-mb-6" aria-label="Sections">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                aria-current={activeTab === t.key ? 'page' : undefined}
                className={`border-b-2 px-4 py-3 text-sm font-medium transition ${activeTab === t.key ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400' : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </header>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* ------------------------------ Profile ------------------------------ */}
            {activeTab === 'profile' && (
              <>
                <Card title="Personal information">
                  {editing && draft ? (
                    <div className="grid gap-5 sm:grid-cols-2">
                      <EditField label="Full name">
                        <input className={inputClass} value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="Full name" />
                      </EditField>
                      <EditField label="Username">
                        <input className={inputClass} value={draft.username} onChange={(e) => set('username', e.target.value)} placeholder="username" />
                      </EditField>
                      <EditField label="Email address" hint="Email is the sign-in identity, so it can’t be changed here.">
                        <input className={inputClass} value={user.email} disabled />
                      </EditField>
                      <EditField label="Phone number">
                        <input className={inputClass} type="tel" value={draft.phoneNumber} onChange={(e) => set('phoneNumber', e.target.value)} placeholder="+234…" />
                      </EditField>
                      <EditField label="Date of birth">
                        <input className={inputClass} type="date" max={new Date().toISOString().slice(0, 10)} value={draft.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} />
                      </EditField>
                      <EditField label="Education level">
                        <select className={inputClass} value={draft.educationLevel} onChange={(e) => set('educationLevel', e.target.value)}>
                          <option value="">Not specified</option>
                          {EDUCATION.map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                      </EditField>
                    </div>
                  ) : (
                    <dl className="grid gap-5 sm:grid-cols-2">
                      <Row label="Full name">{user.name}</Row>
                      <Row label="Username">{user.username && `@${user.username}`}</Row>
                      <Row label="Email">
                        <span className="break-all">{user.email}</span>
                      </Row>
                      <Row label="Phone number">{user.phoneNumber}</Row>
                      <Row label="Date of birth">
                        {user.dateOfBirth && (
                          <>
                            {fmtDate(user.dateOfBirth)}
                            {age !== null && <span className="ml-2 font-normal text-slate-500">({age} years)</span>}
                          </>
                        )}
                      </Row>
                      <Row label="Education level">{user.educationLevel}</Row>
                    </dl>
                  )}
                </Card>

                <Card title="About and interests">
                  {editing && draft ? (
                    <div className="space-y-5">
                      <EditField label="Bio" hint={`${draft.bio.length}/1000`}>
                        <textarea className={`${inputClass} h-28 resize-none py-2.5`} maxLength={1000} value={draft.bio} onChange={(e) => set('bio', e.target.value)} placeholder="A short bio" />
                      </EditField>
                      <EditField label="Interests" hint="Separate with commas, for example: Design, Python, Football">
                        <input className={inputClass} maxLength={300} value={draft.interest} onChange={(e) => set('interest', e.target.value)} />
                      </EditField>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      <div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Bio</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{user.bio || <span className="text-slate-400">No bio yet</span>}</p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Interests</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {user.interest ? (
                            user.interest
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean)
                              .map((s) => (
                                <span key={s} className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-300">
                                  {s}
                                </span>
                              ))
                          ) : (
                            <span className="text-sm text-slate-400">None listed</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </Card>
              </>
            )}

            {/* ------------------------------ Courses ------------------------------ */}
            {activeTab === 'courses' && (
              <Card
                title="Courses by this instructor"
                action={
                  <Link href={COURSES_ROUTE} className="text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">
                    Open course review
                  </Link>
                }
              >
                {detail.courses.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">No courses yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {detail.courses.map((c) => (
                      <li key={c._id} className="flex items-center gap-4 py-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c.image || '/placeholder-course.jpg'} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-slate-100 object-cover dark:bg-slate-700" loading="lazy" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{c.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{c.enrolled} enrolled</p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${COURSE_STATUS[c.status] || COURSE_STATUS.Draft}`}>{c.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {detail.courseStats && detail.courseStats.total > detail.courses.length && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Showing the {detail.courses.length} most recent of {detail.courseStats.total}.</p>}
              </Card>
            )}

            {/* ------------------------------ Account ------------------------------ */}
            {activeTab === 'account' && (
              <>
                <Card title="Role and access">
                  <div className="space-y-4">
                    <RolePicker value={roleDraft} onChange={setRoleDraft} />
                    {isSelf && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">You can’t change your own role.</p>}
                    <div className="flex justify-end">
                      <PrimaryButton onClick={saveRole} disabled={busy || isSelf || roleDraft === user.userType}>
                        {busy && <Spinner />} Save role
                      </PrimaryButton>
                    </div>
                  </div>
                </Card>

                <Card title="Account details">
                  <dl className="grid gap-5 sm:grid-cols-2">
                    <Row label="User ID">
                      <span className="break-all font-mono text-xs">{user._id}</span>
                    </Row>
                    <Row label="Email verified">{user.emailVerified ? 'Yes' : 'Not yet'}</Row>
                    <Row label="Created">{fmtDate(user.createdAt, true)}</Row>
                    <Row label="Last updated">{fmtDate(user.updatedAt, true)}</Row>
                  </dl>
                </Card>

                <section className="rounded-xl border border-rose-200 bg-white p-5 dark:border-rose-500/30 dark:bg-slate-800/60">
                  <h2 className="text-base font-semibold text-rose-700 dark:text-rose-300">Danger zone</h2>
                  <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-medium">Delete this account</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Permanently removes the user. To block access but keep the data, deactivate instead.</p>
                    </div>
                    <DangerButton disabled={isSelf} onClick={() => { setDeleteError(''); setDeleteOpen(true) }}>
                      <Trash2 className="h-4 w-4" /> Delete user
                    </DangerButton>
                  </div>
                  {isSelf && <p className="mt-3 text-xs text-slate-500">You can’t delete your own account.</p>}
                </section>
              </>
            )}
          </div>

          {/* ------------------------------- Sidebar ------------------------------ */}
          <aside className="space-y-6">
            <Card title="At a glance">
              <dl className="space-y-4 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Member since</dt>
                  <dd className="font-medium">{fmtDate(user.createdAt)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Last updated</dt>
                  <dd className="font-medium">{timeAgo(user.updatedAt)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                  <dd className={`font-medium ${user.emailVerified ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>{user.emailVerified ? 'Verified' : 'Not verified'}</dd>
                </div>
                {detail.courseStats && (
                  <>
                    <div className="border-t border-slate-100 pt-4 dark:border-slate-700/60" />
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500 dark:text-slate-400">Courses</dt>
                      <dd className="font-medium tabular-nums">{detail.courseStats.total}</dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500 dark:text-slate-400">Published</dt>
                      <dd className="font-medium tabular-nums">{detail.courseStats.published}</dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500 dark:text-slate-400">Awaiting review</dt>
                      <dd className="font-medium tabular-nums">{detail.courseStats.awaitingReview}</dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500 dark:text-slate-400">Total enrolled</dt>
                      <dd className="font-medium tabular-nums">{detail.courseStats.enrolled}</dd>
                    </div>
                  </>
                )}
              </dl>
            </Card>

            <Card title="Quick actions">
              <div className="space-y-2.5">
                <SecondaryButton className="w-full justify-start" disabled={busy || isSelf} onClick={() => setActive(!user.isActive)}>
                  {user.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                  {user.isActive ? 'Deactivate account' : 'Activate account'}
                </SecondaryButton>
                <a href={`mailto:${user.email}`} className="inline-flex w-full items-center justify-start gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                  <Mail className="h-4 w-4" /> Send email
                </a>
                <SecondaryButton
                  className="w-full justify-start"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(user._id)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1800)
                    } catch {}
                  }}
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy user ID'}
                </SecondaryButton>
                {isInstructor && (
                  <Link href={COURSES_ROUTE} className="inline-flex w-full items-center justify-start gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                    <BookOpen className="h-4 w-4" /> Review their courses
                  </Link>
                )}
              </div>
              {isSelf && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Status changes are disabled on your own account.</p>}
            </Card>
          </aside>
        </div>
      </div>

      {/* Delete confirmation */}
      {deleteOpen && (
        <ModalShell title="Delete user" onClose={() => !busy && setDeleteOpen(false)}>
          <div className="space-y-3 px-6 py-5 text-sm text-slate-600 dark:text-slate-400">
            <p>
              <b className="text-slate-900 dark:text-slate-100">{displayName(user)}</b> ({user.email}) will be permanently removed. This can’t be undone.
            </p>
            {deleteError && (
              <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200">
                {deleteError}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4 dark:border-slate-800">
            <SecondaryButton onClick={() => setDeleteOpen(false)} disabled={busy}>
              Cancel
            </SecondaryButton>
            <DangerButton onClick={confirmDelete} disabled={busy}>
              {busy && <Spinner />} Delete user
            </DangerButton>
          </div>
        </ModalShell>
      )}
    </div>
  )
}
