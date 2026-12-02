'use client'

// app/(dashboard)/admin/usermanagements/page.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  GraduationCap,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserCog,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react'
import AddUserModal from '@/components/admin/users/AddUserModal'
import {
  api,
  Avatar,
  csvCell,
  DangerButton,
  displayName,
  fmtDate,
  ModalShell,
  PrimaryButton,
  RoleBadge,
  RolePicker,
  SecondaryButton,
  Skeleton,
  Spinner,
  StatusPill,
  ToastStack,
  useDebounce,
  useToasts,
  type AdminUser,
  type UserType,
} from '@/components/admin/users/Shared'

const API = '/api/admin/users'
const DETAIL_ROUTE = '/admin/usermanagements' // detail page lives at `${DETAIL_ROUTE}/[id]`
const PAGE_SIZES = [10, 20, 50]

type SortKey = 'name' | 'email' | 'role' | 'joined'
interface Stats {
  total: number
  active: number
  inactive: number
  admin: number
  instructor: number
  student: number
}
interface ListResponse {
  me: string | null
  users: AdminUser[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
  stats: Stats
}

function pageWindow(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const out: (number | '…')[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) out.push('…')
  for (let i = start; i <= end; i++) out.push(i)
  if (end < total - 1) out.push('…')
  out.push(total)
  return out
}

function Checkbox({ checked, indeterminate, onChange, label, disabled }: { checked: boolean; indeterminate?: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate && !checked
  }, [indeterminate, checked])
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800"
    />
  )
}

function Select({ value, onChange, label, children }: { value: string; onChange: (v: string) => void; label: string; children: React.ReactNode }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900 xl:w-auto"
    >
      {children}
    </select>
  )
}

export default function UserManagementPage() {
  const [data, setData] = useState<ListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [role, setRole] = useState<'all' | UserType>('all')
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [sort, setSort] = useState<SortKey>('joined')
  const [order, setOrder] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const debouncedSearch = useDebounce(search)

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set())
  const [addOpen, setAddOpen] = useState(false)
  const [roleTargets, setRoleTargets] = useState<AdminUser[] | null>(null)
  const [roleValue, setRoleValue] = useState<UserType>('student')
  const [deleteTargets, setDeleteTargets] = useState<AdminUser[] | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [busy, setBusy] = useState(false)
  const { toasts, toast } = useToasts()
  const abortRef = useRef<AbortController | null>(null)

  /* ------------------------------ fetching ------------------------------- */
  const query = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), limit: String(limit), sort, order })
    if (debouncedSearch.trim()) p.set('search', debouncedSearch.trim())
    if (role !== 'all') p.set('role', role)
    if (status !== 'all') p.set('status', status)
    return p
  }, [page, limit, sort, order, debouncedSearch, role, status])

  const load = useCallback(
    async (silent = false) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      silent ? setRefreshing(true) : setLoading(true)
      try {
        const res = await api<ListResponse>(`${API}?${query.toString()}`, { signal: controller.signal })
        if (!Array.isArray(res?.users)) throw new Error(`Unexpected response from ${API}`)
        setData(res)
        setError(null)
      } catch (e: any) {
        if (e?.name === 'AbortError') return
        setError(e?.message || 'Failed to load users')
      } finally {
        if (abortRef.current === controller) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [query]
  )

  useEffect(() => {
    load()
    return () => abortRef.current?.abort()
  }, [load])

  useEffect(() => setSelected(new Set()), [query])

  /* ------------------------------ mutations ------------------------------ */
  const markBusy = (ids: string[], on: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)))
      return next
    })

  const mutate = async (ids: string[], patch: { isActive?: boolean; userType?: string }, success: string) => {
    markBusy(ids, true)
    try {
      await api(API, { method: 'PATCH', body: JSON.stringify({ ids, ...patch }) })
      toast('success', success)
      setSelected(new Set())
      await load(true)
      return true
    } catch (e: any) {
      toast('error', e?.message || 'Update failed')
      return false
    } finally {
      markBusy(ids, false)
    }
  }

  const confirmRole = async () => {
    if (!roleTargets) return
    setBusy(true)
    const ok = await mutate(
      roleTargets.map((u) => u._id),
      { userType: roleValue },
      roleTargets.length > 1 ? `${roleTargets.length} users are now ${roleValue}s` : `${displayName(roleTargets[0])} is now ${roleValue === 'admin' ? 'an' : 'a'} ${roleValue}`
    )
    setBusy(false)
    if (ok) setRoleTargets(null)
  }

  const confirmDelete = async () => {
    if (!deleteTargets) return
    const ids = deleteTargets.map((u) => u._id)
    setBusy(true)
    setDeleteError('')
    try {
      await api(API, { method: 'DELETE', body: JSON.stringify({ ids }) })
      toast('success', ids.length > 1 ? `${ids.length} users deleted` : 'User deleted')
      setDeleteTargets(null)
      setSelected(new Set())
      if (data && ids.length >= data.users.length && page > 1) setPage((p) => p - 1)
      else await load(true)
    } catch (e: any) {
      setDeleteError(e?.message || 'Could not delete')
    } finally {
      setBusy(false)
    }
  }

  const exportCsv = async () => {
    try {
      const p = new URLSearchParams(query)
      p.set('page', '1')
      p.set('limit', '5000')
      const res = await api<ListResponse>(`${API}?${p.toString()}`)
      const rows: unknown[][] = [
        ['Name', 'Username', 'Email', 'Role', 'Status', 'Email verified', 'Joined'],
        ...res.users.map((u) => [u.name, u.username, u.email, u.userType, u.isActive ? 'Active' : 'Inactive', u.emailVerified ? 'Yes' : 'No', u.createdAt ? new Date(u.createdAt).toISOString() : '']),
      ]
      const blob = new Blob([rows.map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `users-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast('success', `Exported ${res.users.length} users`)
    } catch (e: any) {
      toast('error', e?.message || 'Export failed')
    }
  }

  /* ------------------------------- derived -------------------------------- */
  const users = data?.users ?? []
  const me = data?.me ?? null
  const stats = data?.stats
  const pagination = data?.pagination
  const hasFilters = !!search || role !== 'all' || status !== 'all'
  const selectable = users.filter((u) => u._id !== me)
  const allSelected = selectable.length > 0 && selectable.every((u) => selected.has(u._id))
  const selectedUsers = users.filter((u) => selected.has(u._id))

  const setFilter = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v)
    setPage(1)
  }
  const resetFilters = () => {
    setSearch('')
    setRole('all')
    setStatus('all')
    setPage(1)
  }
  const toggleSort = (key: SortKey) => {
    if (sort === key) setOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
    else {
      setSort(key)
      setOrder(key === 'joined' ? 'desc' : 'asc')
    }
    setPage(1)
  }
  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  const openRole = (targets: AdminUser[]) => {
    setRoleValue((targets.length === 1 ? targets[0].userType : 'student') as UserType)
    setRoleTargets(targets)
  }

  const statCards: { label: string; value?: number; icon: React.ReactNode; tone: string; active: boolean; apply: () => void }[] = [
    { label: 'All users', value: stats?.total, icon: <Users className="h-5 w-5" />, tone: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-200', active: role === 'all' && status === 'all', apply: () => { setRole('all'); setStatus('all'); setPage(1) } },
    { label: 'Active', value: stats?.active, icon: <UserCheck className="h-5 w-5" />, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300', active: role === 'all' && status === 'active', apply: () => { setRole('all'); setStatus('active'); setPage(1) } },
    { label: 'Admins', value: stats?.admin, icon: <Shield className="h-5 w-5" />, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300', active: role === 'admin' && status === 'all', apply: () => { setRole('admin'); setStatus('all'); setPage(1) } },
    { label: 'Instructors', value: stats?.instructor, icon: <GraduationCap className="h-5 w-5" />, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300', active: role === 'instructor' && status === 'all', apply: () => { setRole('instructor'); setStatus('all'); setPage(1) } },
    { label: 'Students', value: stats?.student, icon: <Users className="h-5 w-5" />, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300', active: role === 'student' && status === 'all', apply: () => { setRole('student'); setStatus('all'); setPage(1) } },
  ]

  const SortHead = ({ label, k, className = '' }: { label: string; k: SortKey; className?: string }) => (
    <th className={`px-4 py-3 ${className}`} aria-sort={sort === k ? (order === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200">
        {label}
        {sort === k && (order === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />)}
      </button>
    </th>
  )

  /* ------------------------------- render -------------------------------- */
  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="max-w-sm text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-rose-500" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Couldn’t load users</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error}</p>
          <PrimaryButton className="mt-6" onClick={() => load()}>
            <RefreshCw className="h-4 w-4" /> Try again
          </PrimaryButton>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:p-8">
      <ToastStack toasts={toasts} />

      <div className="mx-auto max-w-[1400px] space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Users</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Manage accounts, roles and access across the platform.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SecondaryButton onClick={() => load(true)} disabled={refreshing}>
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </SecondaryButton>
            <SecondaryButton onClick={exportCsv}>
              <Download className="h-4 w-4" /> Export CSV
            </SecondaryButton>
            <PrimaryButton onClick={() => setAddOpen(true)}>
              <UserPlus className="h-4 w-4" /> Add user
            </PrimaryButton>
          </div>
        </header>

        {/* Stats (click to filter) */}
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {statCards.map((c) => (
            <button
              key={c.label}
              onClick={c.apply}
              aria-pressed={c.active}
              className={`rounded-xl border bg-white p-4 text-left transition dark:bg-slate-800/60 ${
                c.active ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
              }`}
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${c.tone}`}>{c.icon}</span>
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{c.label}</p>
              {c.value === undefined ? <Skeleton className="mt-1 h-8 w-12" /> : <p className="text-3xl font-semibold tabular-nums">{c.value}</p>}
            </button>
          ))}
        </section>

        {/* Toolbar */}
        <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60 xl:flex-row xl:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search by name, username or email"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:flex">
            <Select value={role} onChange={setFilter((v: string) => setRole(v as any))} label="Role">
              <option value="all">All roles</option>
              <option value="admin">Admins</option>
              <option value="instructor">Instructors</option>
              <option value="student">Students</option>
            </Select>
            <Select value={status} onChange={setFilter((v: string) => setStatus(v as any))} label="Status">
              <option value="all">Any status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
            {hasFilters && (
              <button onClick={resetFilters} className="h-11 rounded-lg px-3 text-sm font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10">
                Clear filters
              </button>
            )}
          </div>
        </section>

        {/* Bulk bar */}
        {selected.size > 0 && (
          <div className="sticky top-3 z-30 flex flex-wrap items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 shadow-sm dark:border-indigo-500/30 dark:bg-indigo-950/60">
            <span className="text-sm font-medium text-indigo-900 dark:text-indigo-200">{selected.size} selected</span>
            <div className="flex flex-wrap gap-2">
              <button disabled={busyIds.size > 0} onClick={() => mutate([...selected], { isActive: true }, `${selected.size} user${selected.size === 1 ? '' : 's'} activated`)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-600">
                <UserCheck className="h-4 w-4" /> Activate
              </button>
              <button disabled={busyIds.size > 0} onClick={() => mutate([...selected], { isActive: false }, `${selected.size} user${selected.size === 1 ? '' : 's'} deactivated`)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-600">
                <UserX className="h-4 w-4" /> Deactivate
              </button>
              <button onClick={() => openRole(selectedUsers)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-600">
                <UserCog className="h-4 w-4" /> Change role
              </button>
              <button onClick={() => { setDeleteError(''); setDeleteTargets(selectedUsers) }} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50 dark:bg-transparent dark:text-rose-300 dark:ring-rose-500/40">
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            </div>
            <button onClick={() => setSelected(new Set())} className="ml-auto text-sm text-indigo-700 hover:underline dark:text-indigo-300">
              Clear selection
            </button>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="space-y-px overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/60">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/4" />
                  <Skeleton className="h-3 w-1/6" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-14 text-center dark:border-slate-700 dark:bg-slate-800/40">
            <Users className="mx-auto mb-3 h-10 w-10 text-slate-400" />
            <h3 className="text-lg font-semibold">{hasFilters ? 'No users match these filters' : 'No users yet'}</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-400">{hasFilters ? 'Try a different search or clear the filters.' : 'Add the first account to get started.'}</p>
            <div className="mt-4 flex justify-center gap-2">
              {hasFilters && <SecondaryButton onClick={resetFilters}>Clear filters</SecondaryButton>}
              <PrimaryButton onClick={() => setAddOpen(true)}>
                <UserPlus className="h-4 w-4" /> Add user
              </PrimaryButton>
            </div>
          </div>
        ) : (
          <div className={`overflow-hidden rounded-xl border border-slate-200 bg-white transition-opacity dark:border-slate-700 dark:bg-slate-800/60 ${refreshing ? 'opacity-70' : ''}`}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="w-12 px-4 py-3">
                      <Checkbox checked={allSelected} indeterminate={selected.size > 0} onChange={() => setSelected(allSelected ? new Set() : new Set(selectable.map((u) => u._id)))} label="Select all on this page" />
                    </th>
                    <SortHead label="User" k="name" />
                    <SortHead label="Email" k="email" />
                    <SortHead label="Role" k="role" />
                    <th className="px-4 py-3">Status</th>
                    <SortHead label="Joined" k="joined" />
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {users.map((u) => {
                    const isMe = u._id === me
                    const rowBusy = busyIds.has(u._id)
                    return (
                      <tr key={u._id} className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${selected.has(u._id) ? 'bg-indigo-50/60 dark:bg-indigo-500/5' : ''}`}>
                        <td className="px-4 py-3">
                          <Checkbox checked={selected.has(u._id)} disabled={isMe} onChange={() => toggleOne(u._id)} label={`Select ${displayName(u)}`} />
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`${DETAIL_ROUTE}/${u._id}`} className="group flex items-center gap-3">
                            <Avatar user={u} size={40} />
                            <div className="min-w-0">
                              <p className="flex items-center gap-2 text-sm font-medium group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                                <span className="truncate">{displayName(u)}</span>
                                {isMe && <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">You</span>}
                              </p>
                              {u.username && <p className="truncate text-xs text-slate-500 dark:text-slate-400">@{u.username}</p>}
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                            <span className="max-w-[240px] truncate">{u.email}</span>
                            {u.emailVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" aria-label="Email verified" />}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <RoleBadge role={u.userType} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <button
                              role="switch"
                              aria-checked={u.isActive}
                              aria-label={u.isActive ? `Deactivate ${displayName(u)}` : `Activate ${displayName(u)}`}
                              disabled={isMe || rowBusy}
                              onClick={() => mutate([u._id], { isActive: !u.isActive }, `${displayName(u)} ${u.isActive ? 'deactivated' : 'activated'}`)}
                              className={`relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-50 ${u.isActive ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                            >
                              <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${u.isActive ? 'translate-x-4' : ''}`} />
                            </button>
                            <StatusPill active={u.isActive} />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">{fmtDate(u.createdAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <button disabled={isMe || rowBusy} onClick={() => openRole([u])} title={isMe ? 'You can’t change your own role' : 'Change role'} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40 dark:hover:bg-slate-700 dark:hover:text-white">
                              <UserCog className="h-4 w-4" />
                            </button>
                            <button disabled={isMe || rowBusy} onClick={() => { setDeleteError(''); setDeleteTargets([u]) }} title={isMe ? 'You can’t delete your own account' : 'Delete user'} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:bg-rose-500/10">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.total > 0 && (
          <footer className="flex flex-col items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400 sm:flex-row">
            <div className="flex items-center gap-3">
              <span>
                Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
              </span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value))
                  setPage(1)
                }}
                aria-label="Rows per page"
                className="rounded-lg border border-slate-200 bg-white py-1.5 pl-2 pr-7 text-sm dark:border-slate-600 dark:bg-slate-800"
              >
                {PAGE_SIZES.map((n) => (
                  <option key={n} value={n}>
                    {n} per page
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page" className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-slate-700">
                <ChevronLeft className="h-4 w-4" />
              </button>
              {pageWindow(pagination.page, pagination.totalPages).map((p, i) =>
                p === '…' ? (
                  <span key={`gap-${i}`} className="px-1.5">
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    aria-current={p === pagination.page ? 'page' : undefined}
                    className={`h-9 min-w-9 rounded-lg px-2 text-sm font-medium tabular-nums ${p === pagination.page ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                  >
                    {p}
                  </button>
                )
              )}
              <button disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} aria-label="Next page" className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-slate-700">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </footer>
        )}
      </div>

      {/* Add user */}
      {addOpen && (
        <AddUserModal
          onClose={() => setAddOpen(false)}
          onCreated={() => {
            toast('success', 'User created')
            load(true)
          }}
        />
      )}

      {/* Change role */}
      {roleTargets && (
        <ModalShell
          title={roleTargets.length > 1 ? `Change role for ${roleTargets.length} users` : 'Change role'}
          description={roleTargets.length === 1 ? displayName(roleTargets[0]) : undefined}
          onClose={() => !busy && setRoleTargets(null)}
        >
          <div className="space-y-4 overflow-y-auto px-6 py-5">
            <RolePicker value={roleValue} onChange={setRoleValue} />
            {roleValue === 'admin' && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">Admins can manage every user and course. Only promote people you trust.</p>}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4 dark:border-slate-800">
            <SecondaryButton onClick={() => setRoleTargets(null)} disabled={busy}>
              Cancel
            </SecondaryButton>
            <PrimaryButton onClick={confirmRole} disabled={busy}>
              {busy && <Spinner />} Save role
            </PrimaryButton>
          </div>
        </ModalShell>
      )}

      {/* Delete */}
      {deleteTargets && (
        <ModalShell
          title={deleteTargets.length > 1 ? `Delete ${deleteTargets.length} users` : 'Delete user'}
          onClose={() => !busy && setDeleteTargets(null)}
        >
          <div className="space-y-3 px-6 py-5 text-sm text-slate-600 dark:text-slate-400">
            <p>
              {deleteTargets.length > 1 ? (
                'These accounts will be permanently removed.'
              ) : (
                <>
                  <b className="text-slate-900 dark:text-slate-100">{displayName(deleteTargets[0])}</b> ({deleteTargets[0].email}) will be permanently removed.
                </>
              )}{' '}
              This can’t be undone. To keep the data but block access, deactivate the account instead.
            </p>
            {deleteTargets.some((u) => u.userType === 'admin') && <p className="rounded-lg bg-amber-50 p-3 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">The selection includes an admin account.</p>}
            {deleteError && (
              <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200">
                {deleteError}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4 dark:border-slate-800">
            <SecondaryButton onClick={() => setDeleteTargets(null)} disabled={busy}>
              Cancel
            </SecondaryButton>
            <DangerButton onClick={confirmDelete} disabled={busy}>
              {busy && <Spinner />} Delete
            </DangerButton>
          </div>
        </ModalShell>
      )}
    </div>
  )
}


