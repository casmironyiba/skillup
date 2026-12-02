'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Undo2,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import Image from 'next/image'

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

type CourseStatus = 'Draft' | 'Pending' | 'Edited' | 'Approved' | 'Published' | 'Rejected'

interface Instructor {
  _id: string
  name: string
  email?: string
  avatar?: string
}

interface AdminCourse {
  _id: string
  title: string
  slug?: string
  description?: string
  category?: string
  level?: string
  price?: number
  thumbnail?: string // Cloudinary secure_url
  videoUrl?: string[] | string
  status: CourseStatus
  rejectionReason?: string | null
  enrolledCount?: number
  rating?: number
  instructor?: Instructor | null
  createdAt: string
  updatedAt?: string
}

interface FullCourse extends AdminCourse {
  chapters?: any[]
  sections?: any[]
  code?: string
}

interface Stats {
  total: number
  Draft: number
  Pending: number
  Edited: number
  Approved: number
  Published: number
  Rejected: number
}

interface ListResponse {
  courses: AdminCourse[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
  stats: Stats
  filters: { categories: string[]; instructors: { _id: string; name: string }[] }
}

type SortKey = 'newest' | 'oldest' | 'title' | 'price_desc' | 'price_asc' | 'popular'
type ViewMode = 'table' | 'grid'
type ToastItem = { id: number; type: 'success' | 'error'; message: string }

/* -------------------------------------------------------------------------- */
/*  Config + helpers                                                          */
/* -------------------------------------------------------------------------- */

const API = '/api/admin/courses'
const CURRENCY = 'USD' // change to your store currency, e.g. 'NGN'
const PAGE_SIZES = [10, 20, 50]
const STATUS_TABS: ('all' | CourseStatus)[] = ['all', 'Pending', 'Edited', 'Approved', 'Published', 'Rejected', 'Draft']

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'popular', label: 'Most enrolled' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'title', label: 'Title A–Z' },
]

const STATUS_STYLES: Record<CourseStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  Pending: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30',
  Edited: 'bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/30',
  Approved: 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30',
  Published: 'bg-indigo-50 text-indigo-800 ring-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/30',
  Rejected: 'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30',
}

const STATUS_ICON: Record<CourseStatus, React.ReactNode> = {
  Draft: <BookOpen className="h-3.5 w-3.5" />,
  Pending: <Clock className="h-3.5 w-3.5" />,
  Edited: <Pencil className="h-3.5 w-3.5" />,
  Approved: <Check className="h-3.5 w-3.5" />,
  Published: <CheckCircle2 className="h-3.5 w-3.5" />,
  Rejected: <XCircle className="h-3.5 w-3.5" />,
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`)
  return data as T
}

/** Serve smaller, auto-optimised images from Cloudinary. */
const cld = (url?: string, w = 96, h = 96) =>
  url && url.includes('res.cloudinary.com') && url.includes('/upload/')
    ? url.replace('/upload/', `/upload/c_fill,w_${w},h_${h},q_auto,f_auto/`)
    : url || '/placeholder-course.jpg'

const money = (n?: number) =>
  !n
    ? 'Free'
    : new Intl.NumberFormat(undefined, { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(n)

const fmtDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

const initials = (name?: string) =>
  (name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`

function useDebounce<T>(value: T, delay = 350) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

/* -------------------------------------------------------------------------- */
/*  Small presentational pieces                                               */
/* -------------------------------------------------------------------------- */

const StatusBadge = ({ status }: { status: CourseStatus }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}
  >
    {STATUS_ICON[status]}
    {status}
  </span>
)

const InstructorChip = ({ instructor }: { instructor?: Instructor | null }) => (
  <div className="flex items-center gap-2.5">
    {instructor?.avatar ? (
      // eslint-disable-next-line @next/next/no-img-element
      <Image src={cld(instructor.avatar, 64, 64)} alt="" className="h-7 w-7 rounded-full object-cover" />
    ) : (
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-[11px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
        {initials(instructor?.name)}
      </span>
    )}
    <div className="min-w-0">
      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
        {instructor?.name || 'Unknown instructor'}
      </p>
      {instructor?.email && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{instructor.email}</p>}
    </div>
  </div>
)

const Skeleton = ({ className = '' }: { className?: string }) => (
  <div className={`animate-pulse rounded-md bg-slate-200/70 dark:bg-slate-700/60 ${className}`} />
)

const Checkbox = ({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean
  indeterminate?: boolean
  onChange: () => void
  label: string
}) => {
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
      onChange={onChange}
      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
    />
  )
}

const Modal = ({
  title,
  icon,
  onClose,
  children,
}: {
  title: string
  icon?: React.ReactNode
  onClose: () => void
  children: React.ReactNode
}) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    role="dialog"
    aria-modal="true"
    aria-label={title}
  >
    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-800">
      <div className="mb-4 flex items-center gap-3">
        {icon}
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
      </div>
      {children}
    </div>
  </div>
)

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function AdminCourses() {
  // data
  const [data, setData] = useState<ListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // filters
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | CourseStatus>('all')
  const [category, setCategory] = useState('all')
  const [instructor, setInstructor] = useState('all')
  const [level, setLevel] = useState('all')
  const [sort, setSort] = useState<SortKey>('newest')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const debouncedSearch = useDebounce(search)

  // ui
  const [view, setView] = useState<ViewMode>('table')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [detail, setDetail] = useState<AdminCourse | null>(null)
  const [full, setFull] = useState<FullCourse | null>(null)
  const [fullLoading, setFullLoading] = useState(false)
  const [fullError, setFullError] = useState<string | null>(null)
  const [lightbox, setLightbox] = useState<string | null>(null)
  const [rejectTargets, setRejectTargets] = useState<AdminCourse[] | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [deleteTargets, setDeleteTargets] = useState<AdminCourse[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set())
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const abortRef = useRef<AbortController | null>(null)

  /* ------------------------------ toasts --------------------------------- */
  const toast = useCallback((type: ToastItem['type'], message: string) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, type, message }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500)
  }, [])

  /* ------------------------------ fetching ------------------------------- */
  const query = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), limit: String(limit), sort })
    if (debouncedSearch.trim()) p.set('search', debouncedSearch.trim())
    if (status !== 'all') p.set('status', status)
    if (category !== 'all') p.set('category', category)
    if (instructor !== 'all') p.set('instructor', instructor)
    if (level !== 'all') p.set('level', level)
    return p
  }, [page, limit, sort, debouncedSearch, status, category, instructor, level])

  const load = useCallback(
    async (silent = false) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      silent ? setRefreshing(true) : setLoading(true)
      try {
        const raw = await api<Partial<ListResponse>>(`${API}?${query.toString()}`, { signal: controller.signal })
        if (!Array.isArray(raw?.courses)) {
          throw new Error(`Unexpected response from ${API}. Expected { courses, pagination, stats, filters }.`)
        }
        // Fill any missing parts so a partial response can never crash the page
        const res: ListResponse = {
          courses: raw.courses,
          pagination: raw.pagination ?? { page, limit, total: raw.courses.length, totalPages: 1 },
          stats: raw.stats ?? { total: raw.courses.length, Draft: 0, Pending: 0, Edited: 0, Approved: 0, Published: 0, Rejected: 0 },
          filters: { categories: raw.filters?.categories ?? [], instructors: raw.filters?.instructors ?? [] },
        }
        setData(res)
        setError(null)
        // keep the open drawer in sync with fresh data
        setDetail((d) => (d ? res.courses.find((c) => c._id === d._id) ?? d : d))
      } catch (e: any) {
        if (e?.name === 'AbortError') return
        setError(e?.message || 'Failed to load courses')
      } finally {
        if (abortRef.current === controller) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [query, page, limit]
  )

  useEffect(() => {
    load()
    return () => abortRef.current?.abort()
  }, [load])

  // load the full course (chapters, sections, media) whenever a course is opened
  useEffect(() => {
    const id = detail?._id
    setFull(null)
    setFullError(null)
    if (!id) return
    const controller = new AbortController()
    setFullLoading(true)
    api<{ course: FullCourse }>(`${API}/${id}`, { signal: controller.signal })
      .then((r) => setFull(r.course))
      .catch((e) => e?.name !== 'AbortError' && setFullError(e?.message || 'Could not load course content'))
      .finally(() => !controller.signal.aborted && setFullLoading(false))
    return () => controller.abort()
  }, [detail?._id])

  // clear selection whenever the result set changes
  useEffect(() => setSelected(new Set()), [query])

  // Esc closes the top-most layer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (lightbox) setLightbox(null)
      else if (rejectTargets) setRejectTargets(null)
      else if (deleteTargets) setDeleteTargets(null)
      else if (detail) setDetail(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, rejectTargets, deleteTargets, detail])

  /* ------------------------------ mutations ------------------------------ */
  const markBusy = (ids: string[], on: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)))
      return next
    })

  const changeStatus = async (ids: string[], next: 'Approved' | 'Published' | 'Rejected', reason?: string) => {
    markBusy(ids, true)
    try {
      const res = await api<{ modified: number }>(API, { method: 'PATCH', body: JSON.stringify({ ids, status: next, rejectionReason: reason }) })
      if (res.modified === 0) throw new Error('Nothing changed. The instructor may have just edited this course, so the list was refreshed.')
      const label = { Approved: 'approved', Published: 'published', Rejected: 'rejected' }[next]
      const skipped = ids.length - res.modified
      toast('success', `${res.modified > 1 ? `${res.modified} courses` : 'Course'} ${label}${skipped > 0 ? ` (${skipped} skipped: status had changed)` : ''}`)
      setSelected(new Set())
      await load(true)
    } catch (e: any) {
      toast('error', e?.message || 'Could not update course')
      load(true)
    } finally {
      markBusy(ids, false)
    }
  }

  const confirmReject = async () => {
    if (!rejectTargets || !rejectionReason.trim()) return
    setBusy(true)
    await changeStatus(
      rejectTargets.map((c) => c._id),
      'Rejected',
      rejectionReason.trim()
    )
    setBusy(false)
    setRejectTargets(null)
    setRejectionReason('')
  }

  const confirmDelete = async () => {
    if (!deleteTargets) return
    const ids = deleteTargets.map((c) => c._id)
    setBusy(true)
    try {
      await api(API, { method: 'DELETE', body: JSON.stringify({ ids }) })
      toast('success', ids.length > 1 ? `${ids.length} courses deleted` : 'Course deleted')
      setDeleteTargets(null)
      if (detail && ids.includes(detail._id)) setDetail(null)
      setSelected(new Set())
      // if we emptied the page, step back one
      if (data && ids.length >= data.courses.length && page > 1) setPage((p) => p - 1)
      else await load(true)
    } catch (e: any) {
      toast('error', e?.message || 'Could not delete course')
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
      const rows = [
        ['Title', 'Instructor', 'Instructor email', 'Category', 'Level', 'Status', 'Price', 'Enrolled', 'Rating', 'Created'],
        ...res.courses.map((c) => [
          c.title,
          c.instructor?.name,
          c.instructor?.email,
          c.category,
          c.level,
          c.status,
          c.price ?? 0,
          c.enrolledCount ?? 0,
          c.rating ?? '',
          c.createdAt ? new Date(c.createdAt).toISOString() : '',
        ]),
      ]
      const blob = new Blob([rows.map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `courses-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast('success', `Exported ${res.courses.length} courses`)
    } catch (e: any) {
      toast('error', e?.message || 'Export failed')
    }
  }

  /* ------------------------------ derived -------------------------------- */
  const courses = data?.courses ?? []
  const stats = data?.stats
  const pagination = data?.pagination
  const hasFilters = !!search || status !== 'all' || category !== 'all' || instructor !== 'all' || level !== 'all'
  const allOnPage = courses.length > 0 && courses.every((c) => selected.has(c._id))
  const selectedCourses = courses.filter((c) => selected.has(c._id))
  const promoUrl = detail ? toArray<string>((full?.videoUrl ?? detail.videoUrl) as string | string[]).find(isUrl) : undefined

  const resetFilters = () => {
    setSearch('')
    setStatus('all')
    setCategory('all')
    setInstructor('all')
    setLevel('all')
    setPage(1)
  }
  const setFilter = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v)
    setPage(1)
  }
  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  const toggleAll = () => setSelected(allOnPage ? new Set() : new Set(courses.map((c) => c._id)))

  /* --------------------------- row action buttons ------------------------ */
  const ActionButtons = ({ course, size = 'sm' }: { course: AdminCourse; size?: 'sm' | 'md' }) => {
    const disabled = busyIds.has(course._id)
    const base = `rounded-lg p-2 text-slate-400 transition-colors disabled:opacity-40 ${size === 'md' ? 'p-2.5' : ''}`
    const s = course.status
    return (
      <div className="flex items-center gap-1">
        <button className={`${base} hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white`} title="View details" onClick={() => setDetail(course)}>
          <Eye className="h-4 w-4" />
        </button>
        {(s === 'Pending' || s === 'Edited' || s === 'Rejected') && (
          <button disabled={disabled} className={`${base} hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/10`} title="Approve" onClick={() => changeStatus([course._id], 'Approved')}>
            <Check className="h-4 w-4" />
          </button>
        )}
        {s === 'Approved' && (
          <button disabled={disabled} className={`${base} hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10`} title="Publish" onClick={() => changeStatus([course._id], 'Published')}>
            <CheckCircle2 className="h-4 w-4" />
          </button>
        )}
        {s === 'Published' && (
          <button disabled={disabled} className={`${base} hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-500/10`} title="Unpublish" onClick={() => changeStatus([course._id], 'Approved')}>
            <Undo2 className="h-4 w-4" />
          </button>
        )}
        {(s === 'Pending' || s === 'Edited' || s === 'Approved') && (
          <button disabled={disabled} className={`${base} hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10`} title="Reject" onClick={() => setRejectTargets([course])}>
            <X className="h-4 w-4" />
          </button>
        )}
        <button disabled={disabled} className={`${base} hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10`} title="Delete" onClick={() => setDeleteTargets([course])}>
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    )
  }

  /* ------------------------------- stat cards ---------------------------- */
  const statCards: { key: 'all' | CourseStatus; label: string; value?: number; tone: string }[] = [
    { key: 'all', label: 'All courses', value: stats?.total, tone: 'text-slate-900 dark:text-white' },
    { key: 'Pending', label: 'Awaiting review', value: stats?.Pending, tone: 'text-amber-600 dark:text-amber-400' },
    { key: 'Edited', label: 'Edited since review', value: stats?.Edited, tone: 'text-sky-600 dark:text-sky-400' },
    { key: 'Approved', label: 'Approved', value: stats?.Approved, tone: 'text-emerald-600 dark:text-emerald-400' },
    { key: 'Published', label: 'Published', value: stats?.Published, tone: 'text-indigo-600 dark:text-indigo-400' },
    { key: 'Rejected', label: 'Rejected', value: stats?.Rejected, tone: 'text-rose-600 dark:text-rose-400' },
  ]

  /* ------------------------------- render -------------------------------- */
  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="max-w-sm text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-rose-500" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Couldn’t load courses</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error}</p>
          <button
            onClick={() => load()}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:p-8">
      {/* Toasts */}
      <div className="fixed right-4 top-4 z-[60] flex w-80 flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm shadow-lg ${
              t.type === 'success'
                ? 'border-emerald-200 bg-white text-emerald-900 dark:border-emerald-500/30 dark:bg-slate-800 dark:text-emerald-200'
                : 'border-rose-200 bg-white text-rose-900 dark:border-rose-500/30 dark:bg-slate-800 dark:text-rose-200'
            }`}
          >
            {t.type === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
            <span className="font-medium">{t.message}</span>
          </div>
        ))}
      </div>

      <div className="mx-auto max-w-[1400px] space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Instructor courses</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Courses created by instructors across the platform. Review their submissions, publish approved ones, and remove anything that shouldn’t be listed.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => load(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>
        </header>

        {/* Stats (click to filter) */}
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {statCards.map((c) => {
            const active = status === c.key
            return (
              <button
                key={c.key}
                onClick={() => setFilter(setStatus)(c.key)}
                className={`rounded-xl border bg-white p-4 text-left transition dark:bg-slate-800/60 ${
                  active
                    ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                }`}
              >
                <p className="text-sm text-slate-500 dark:text-slate-400">{c.label}</p>
                {c.value === undefined ? (
                  <Skeleton className="mt-2 h-8 w-12" />
                ) : (
                  <p className={`mt-1 text-3xl font-semibold tabular-nums ${c.tone}`}>{c.value}</p>
                )}
              </button>
            )
          })}
        </section>

        {/* Toolbar */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search by title, category, or instructor"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:flex">
              <Select value={instructor} onChange={setFilter(setInstructor)} label="Instructor">
                <option value="all">All instructors</option>
                {data?.filters?.instructors?.map((i) => (
                  <option key={i._id} value={i._id}>
                    {i.name}
                  </option>
                ))}
              </Select>
              <Select value={category} onChange={setFilter(setCategory)} label="Category">
                <option value="all">All categories</option>
                {data?.filters?.categories?.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Select value={level} onChange={setFilter(setLevel)} label="Level">
                <option value="all">All levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </Select>
              <Select value={sort} onChange={(v: string) => setSort(v as SortKey)} label="Sort by">
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-600" role="group" aria-label="Layout">
              {(['table', 'grid'] as ViewMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setView(m)}
                  aria-pressed={view === m}
                  title={m === 'table' ? 'Table view' : 'Grid view'}
                  className={`rounded-md p-2 ${view === m ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
                >
                  {m === 'table' ? <List className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
                </button>
              ))}
            </div>
          </div>

          {/* Status tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((s) => {
              const count = s === 'all' ? stats?.total : stats?.[s]
              return (
                <button
                  key={s}
                  onClick={() => setFilter(setStatus)(s)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    status === s
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {s === 'all' ? 'All' : s}
                  {count !== undefined && (
                    <span className={`rounded-full px-1.5 text-xs tabular-nums ${status === s ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-700'}`}>{count}</span>
                  )}
                </button>
              )
            })}
            {hasFilters && (
              <button onClick={resetFilters} className="ml-auto text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">
                Clear filters
              </button>
            )}
          </div>
        </section>

        {/* Bulk action bar */}
        {selected.size > 0 && (
          <div className="sticky top-3 z-30 flex flex-wrap items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 shadow-sm dark:border-indigo-500/30 dark:bg-indigo-950/60">
            <span className="text-sm font-medium text-indigo-900 dark:text-indigo-200">{selected.size} selected</span>
            <div className="flex flex-wrap items-center gap-2">
              <BulkBtn onClick={() => changeStatus([...selected], 'Approved')}>Approve</BulkBtn>
              <BulkBtn onClick={() => changeStatus([...selected], 'Published')}>Publish</BulkBtn>
              <BulkBtn onClick={() => setRejectTargets(selectedCourses)}>Reject</BulkBtn>
              <BulkBtn danger onClick={() => setDeleteTargets(selectedCourses)}>
                Delete
              </BulkBtn>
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
                <Skeleton className="h-12 w-12 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/5" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-14 text-center dark:border-slate-700 dark:bg-slate-800/40">
            <BookOpen className="mx-auto mb-3 h-10 w-10 text-slate-400" />
            <h3 className="text-lg font-semibold">{hasFilters ? 'No courses match these filters' : 'No courses yet'}</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-400">
              {hasFilters ? 'Try a different search or clear the filters to see everything.' : 'Courses show up here as soon as an instructor creates one.'}
            </p>
            {hasFilters && (
              <button onClick={resetFilters} className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white dark:bg-slate-100 dark:text-slate-900">
                Clear filters
              </button>
            )}
          </div>
        ) : view === 'table' ? (
          <div className={`overflow-hidden rounded-xl border border-slate-200 bg-white transition-opacity dark:border-slate-700 dark:bg-slate-800/60 ${refreshing ? 'opacity-70' : ''}`}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="w-12 px-4 py-3">
                      <Checkbox checked={allOnPage} indeterminate={selected.size > 0} onChange={toggleAll} label="Select all on this page" />
                    </th>
                    <th className="px-4 py-3">Course</th>
                    <th className="px-4 py-3">Instructor</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Students</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {courses.map((c) => (
                    <tr key={c._id} className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${selected.has(c._id) ? 'bg-indigo-50/60 dark:bg-indigo-500/5' : ''}`}>
                      <td className="px-4 py-3">
                        <Checkbox checked={selected.has(c._id)} onChange={() => toggleOne(c._id)} label={`Select ${c.title}`} />
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => setDetail(c)} className="flex items-center gap-3 text-left">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={cld(c.thumbnail)} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-slate-100 object-cover dark:bg-slate-700" loading="lazy" />
                          <div className="min-w-0">
                            <p className="max-w-[280px] truncate text-sm font-medium hover:text-indigo-600 dark:hover:text-indigo-400">{c.title}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {[c.category, c.level].filter(Boolean).join(' · ') || 'Uncategorized'}
                            </p>
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <InstructorChip instructor={c.instructor} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.status} />
                        {c.status === 'Rejected' && c.rejectionReason && (
                          <p className="mt-1 max-w-[200px] truncate text-xs text-rose-600 dark:text-rose-400" title={c.rejectionReason}>
                            {c.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm tabular-nums">{money(c.price)}</td>
                      <td className="px-4 py-3 text-sm tabular-nums text-slate-600 dark:text-slate-300">{c.enrolledCount ?? 0}</td>
                      <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">{fmtDate(c.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <ActionButtons course={c} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 ${refreshing ? 'opacity-70' : ''}`}>
            {courses.map((c) => (
              <article
                key={c._id}
                className={`group flex flex-col overflow-hidden rounded-xl border bg-white dark:bg-slate-800/60 ${
                  selected.has(c._id) ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="relative aspect-[16/9] bg-slate-100 dark:bg-slate-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cld(c.thumbnail, 640, 360)} alt="" className="h-full w-full object-cover" loading="lazy" />
                  <div className="absolute left-3 top-3 rounded-md bg-white/90 p-1 backdrop-blur dark:bg-slate-900/80">
                    <Checkbox checked={selected.has(c._id)} onChange={() => toggleOne(c._id)} label={`Select ${c.title}`} />
                  </div>
                  <div className="absolute right-3 top-3">
                    <StatusBadge status={c.status} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <button onClick={() => setDetail(c)} className="line-clamp-2 text-left font-medium hover:text-indigo-600 dark:hover:text-indigo-400">
                      {c.title}
                    </button>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{[c.category, c.level].filter(Boolean).join(' · ')}</p>
                  </div>
                  <InstructorChip instructor={c.instructor} />
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-700">
                    <div className="text-sm">
                      <span className="font-semibold tabular-nums">{money(c.price)}</span>
                      <span className="ml-2 text-xs text-slate-500">{c.enrolledCount ?? 0} students</span>
                    </div>
                    <ActionButtons course={c} />
                  </div>
                </div>
              </article>
            ))}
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
              <PageBtn disabled={page <= 1} onClick={() => setPage((p) => p - 1)} label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </PageBtn>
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
                    className={`h-9 min-w-9 rounded-lg px-2 text-sm font-medium tabular-nums ${
                      p === pagination.page ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
              <PageBtn disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} label="Next page">
                <ChevronRight className="h-4 w-4" />
              </PageBtn>
            </div>
          </footer>
        )}
      </div>

      {/* Detail drawer */}
      {detail && (
        <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && setDetail(null)}>
          <aside className="flex h-full w-full max-w-3xl flex-col overflow-y-auto bg-white shadow-2xl dark:bg-slate-900" role="dialog" aria-label="Course details">
            <div className="relative aspect-[16/9] shrink-0 bg-slate-100 dark:bg-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {promoUrl ? (
                <video
                  key={promoUrl}
                  controls
                  preload="metadata"
                  poster={cld(detail.thumbnail, 960, 540)}
                  src={cldAuto(promoUrl)}
                  className="h-full w-full bg-black"
                />
              ) : (
                <Image
                src={cld(detail.thumbnail, 960, 540)}
                  alt=""
                  onClick={() => detail.thumbnail && setLightbox(cldAuto(detail.thumbnail))}
                  className="h-full w-full cursor-zoom-in object-cover"
                />
              )}
              <button
                onClick={() => setDetail(null)}
                className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-slate-700 shadow hover:bg-white"
                aria-label="Close details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 p-6">
              <div className="space-y-3">
                <StatusBadge status={detail.status} />
                <h2 className="text-xl font-semibold leading-snug">{detail.title}</h2>
                {detail.description && <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">{detail.description}</p>}
              </div>

              {detail.status === 'Edited' && (
                <div className="rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
                  The instructor changed this course after it was last reviewed. Approve it again to put it back on the approved track, or reject it with feedback.
                </div>
              )}

              {detail.status === 'Rejected' && detail.rejectionReason && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm dark:border-rose-500/30 dark:bg-rose-500/10">
                  <p className="font-medium text-rose-900 dark:text-rose-200">Why it was rejected</p>
                  <p className="mt-1 text-rose-800 dark:text-rose-300">{detail.rejectionReason}</p>
                </div>
              )}

              <div>
                <p className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Instructor</p>
                <InstructorChip instructor={detail.instructor} />
              </div>

              <dl className="grid grid-cols-2 gap-4 text-sm">
                <Meta label="Price" value={money(detail.price)} />
                <Meta label="Category" value={detail.category || '—'} />
                <Meta label="Level" value={detail.level || '—'} />
                <Meta
                  label="Students"
                  value={
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" />
                      {detail.enrolledCount ?? 0}
                    </span>
                  }
                />
                <Meta
                  label="Rating"
                  value={
                    detail.rating ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {detail.rating.toFixed(1)}
                      </span>
                    ) : (
                      'No ratings yet'
                    )
                  }
                />
                <Meta label="Created" value={fmtDate(detail.createdAt)} />
                <Meta label="Last updated" value={fmtDate(detail.updatedAt)} />
              </dl>

              <section className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-700">
                <h3 className="text-base font-semibold">Course content</h3>
                {promoUrl && detail.thumbnail && (
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Cover image</p>
                    <button onClick={() => setLightbox(cldAuto(detail.thumbnail))} className="overflow-hidden rounded-lg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={cld(detail.thumbnail, 320, 180)} alt="Cover" className="h-24 w-44 cursor-zoom-in object-cover" />
                    </button>
                  </div>
                )}
                <Curriculum course={full} loading={fullLoading} error={fullError} onImage={(u) => setLightbox(u)} />
              </section>
            </div>

            <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
              {(detail.status === 'Pending' || detail.status === 'Edited' || detail.status === 'Rejected') && (
                <PrimaryBtn disabled={busyIds.has(detail._id)} onClick={() => changeStatus([detail._id], 'Approved')}>
                  <Check className="h-4 w-4" /> Approve
                </PrimaryBtn>
              )}
              {detail.status === 'Approved' && (
                <PrimaryBtn disabled={busyIds.has(detail._id)} onClick={() => changeStatus([detail._id], 'Published')}>
                  <CheckCircle2 className="h-4 w-4" /> Publish
                </PrimaryBtn>
              )}
              {detail.status === 'Published' && (
                <GhostBtn disabled={busyIds.has(detail._id)} onClick={() => changeStatus([detail._id], 'Approved')}>
                  <Undo2 className="h-4 w-4" /> Unpublish
                </GhostBtn>
              )}
              {(detail.status === 'Pending' || detail.status === 'Edited' || detail.status === 'Approved') && (
                <GhostBtn onClick={() => setRejectTargets([detail])}>
                  <X className="h-4 w-4" /> Reject
                </GhostBtn>
              )}
              {detail.status === 'Published' && (
                <Link
                  href={`/courses/${detail.slug || detail._id}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800"
                >
                  <ExternalLink className="h-4 w-4" /> Live page
                </Link>
              )}
              <button
                onClick={() => setDeleteTargets([detail])}
                className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                title="Delete course"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Image lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
        >
          <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Close preview">
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="" className="max-h-full max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      {/* Reject modal */}
      {rejectTargets && (
        <Modal
          title={rejectTargets.length > 1 ? `Reject ${rejectTargets.length} courses` : 'Reject course'}
          icon={<XCircle className="h-6 w-6 text-rose-500" />}
          onClose={() => {
            setRejectTargets(null)
            setRejectionReason('')
          }}
        >
          <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
            {rejectTargets.length > 1
              ? 'Instructors will see this reason on each rejected course.'
              : `Tell ${rejectTargets[0].instructor?.name || 'the instructor'} what to fix on “${rejectTargets[0].title}”.`}
          </p>
          <textarea
            autoFocus
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="For example: the preview video has no audio, and lesson 3 is missing."
            className="h-32 w-full resize-none rounded-lg border border-slate-300 bg-white p-3 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 dark:border-slate-600 dark:bg-slate-900"
          />
          <div className="mt-5 flex justify-end gap-2">
            <GhostBtn
              onClick={() => {
                setRejectTargets(null)
                setRejectionReason('')
              }}
            >
              Cancel
            </GhostBtn>
            <button
              onClick={confirmReject}
              disabled={!rejectionReason.trim() || busy}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy && <Spinner />} Reject
            </button>
          </div>
        </Modal>
      )}

      {/* Delete modal */}
      {deleteTargets && (
        <Modal
          title={deleteTargets.length > 1 ? `Delete ${deleteTargets.length} courses` : 'Delete course'}
          icon={<Trash2 className="h-6 w-6 text-rose-500" />}
          onClose={() => setDeleteTargets(null)}
        >
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {deleteTargets.length > 1 ? (
              'These courses and their Cloudinary images will be permanently removed.'
            ) : (
              <>
                “<span className="font-medium text-slate-900 dark:text-slate-100">{deleteTargets[0].title}</span>” and its Cloudinary images will be permanently removed.
              </>
            )}{' '}
            This can’t be undone.
          </p>
          {deleteTargets.some((c) => (c.enrolledCount ?? 0) > 0) && (
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              {deleteTargets.filter((c) => (c.enrolledCount ?? 0) > 0).length > 1 ? 'Some of these courses have' : 'This course has'} enrolled students. Consider unpublishing instead.
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <GhostBtn onClick={() => setDeleteTargets(null)}>Cancel</GhostBtn>
            <button
              onClick={confirmDelete}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {busy && <Spinner />} Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Tiny shared bits                                                          */
/* -------------------------------------------------------------------------- */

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

const Spinner = () => <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />

function Select({
  value,
  onChange,
  label,
  children,
}: {
  value: string
  onChange: (v: any) => void
  label: string
  children: React.ReactNode
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-3 pr-8 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900 xl:w-auto"
    >
      {children}
    </select>
  )
}

const BulkBtn = ({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) => (
  <button
    onClick={onClick}
    className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
      danger
        ? 'bg-white text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50 dark:bg-transparent dark:text-rose-300 dark:ring-rose-500/40'
        : 'bg-white text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-600'
    }`}
  >
    {children}
  </button>
)

const PageBtn = ({ children, disabled, onClick, label }: { children: React.ReactNode; disabled: boolean; onClick: () => void; label: string }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    aria-label={label}
    className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-slate-700"
  >
    {children}
  </button>
)

const PrimaryBtn = ({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) => (
  <button onClick={onClick} disabled={disabled} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
    {children}
  </button>
)

const GhostBtn = ({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
  >
    {children}
  </button>
)

const Meta = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div>
    <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
    <dd className="mt-0.5 font-medium">{value}</dd>
  </div>
)


/* -------------------------------------------------------------------------- */
/*  Course content viewer (works without knowing your exact chapter shape)     */
/* -------------------------------------------------------------------------- */

type MediaKind = 'video' | 'image' | 'document' | 'link'
type Media = { url: string; kind: MediaKind; label: string }

const isUrl = (v: unknown): v is string => typeof v === 'string' && /^https?:\/\//i.test(v)
const toArray = <T,>(v: T | T[] | null | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v])

/** f_auto/q_auto makes Cloudinary serve a format the browser can play or show (mp4/webm, webp/avif). */
const cldAuto = (url?: string) =>
  url && url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('/upload/f_auto')
    ? url.replace('/upload/', '/upload/f_auto,q_auto/')
    : url || ''

function mediaKind(url: string): MediaKind {
  const u = url.split('?')[0].toLowerCase()
  if (/\/video\/upload\//.test(u) || /\.(mp4|webm|mov|m4v|ogv|mkv)$/.test(u)) return 'video'
  if (/\.(pdf|docx?|pptx?|xlsx?|zip|txt|csv)$/.test(u) || /\/raw\/upload\//.test(u)) return 'document'
  if (/\/image\/upload\//.test(u) || /\.(png|jpe?g|gif|webp|avif|svg)$/.test(u)) return 'image'
  return 'link'
}

const fileName = (url: string) => {
  try {
    return decodeURIComponent(url.split('?')[0].split('/').pop() || 'Open file')
  } catch {
    return 'Open file'
  }
}

const LABEL_KEYS = ['title', 'name', 'fileName', 'filename', 'label']
const TITLE_KEYS = ['title', 'name', 'chapterTitle', 'sectionTitle', 'lessonTitle', 'heading']
const TEXT_KEYS = ['description', 'summary', 'content', 'text', 'notes']
const firstString = (o: any, keys: string[]) => {
  for (const k of keys) {
    const v = o?.[k]
    if (typeof v === 'string' && v.trim() && !isUrl(v)) return v
  }
  return ''
}

/** Every http(s) URL anywhere inside a chapter or section, labelled with the nearest title/name. */
function collectMedia(node: unknown, acc: Media[] = [], seen = new Set<string>(), label = ''): Media[] {
  if (isUrl(node)) {
    if (!seen.has(node)) {
      seen.add(node)
      acc.push({ url: node, kind: mediaKind(node), label })
    }
  } else if (Array.isArray(node)) {
    node.forEach((n) => collectMedia(n, acc, seen, label))
  } else if (node && typeof node === 'object') {
    const o = node as Record<string, unknown>
    const own = firstString(o, LABEL_KEYS) || label
    for (const [k, v] of Object.entries(o)) if (k !== 'preview') collectMedia(v, acc, seen, own)
  }
  return acc
}

const idsOf = (o: any) => [o?.id, o?._id, o?.chapterId].filter((v) => v != null).map(String)
const parentOf = (s: any) => [s?.chapterId, s?.chapter, s?.parentId].filter((v) => v != null).map(String)

function MediaView({ items, onImage }: { items: Media[]; onImage: (url: string) => void }) {
  const videos = items.filter((m) => m.kind === 'video')
  const images = items.filter((m) => m.kind === 'image')
  const files = items.filter((m) => m.kind === 'document' || m.kind === 'link')
  if (!items.length) return null
  return (
    <div className="space-y-3">
      {videos.map((v) => (
        <figure key={v.url}>
          <video controls preload="metadata" src={cldAuto(v.url)} className="aspect-video w-full rounded-lg bg-black" />
          {v.label && <figcaption className="mt-1 text-xs text-slate-500 dark:text-slate-400">{v.label}</figcaption>}
        </figure>
      ))}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {images.map((i) => (
            <button
              key={i.url}
              onClick={() => onImage(cldAuto(i.url))}
              title={i.label || 'View image'}
              className="aspect-[4/3] overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cld(i.url, 480, 360)} alt={i.label} loading="lazy" className="h-full w-full cursor-zoom-in object-cover" />
            </button>
          ))}
        </div>
      )}
      {files.map((f) => (
        <a
          key={f.url}
          href={f.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <FileText className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="min-w-0 flex-1 truncate">{f.label || fileName(f.url)}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        </a>
      ))}
    </div>
  )
}

function ContentBlock({ node, fallbackTitle, onImage }: { node: any; fallbackTitle: string; onImage: (url: string) => void }) {
  const title = firstString(node, TITLE_KEYS) || fallbackTitle
  const text = firstString(node, TEXT_KEYS)
  const media = collectMedia(node)
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
      <div>
        <p className="text-sm font-medium">{title}</p>
        {text && <p className="mt-0.5 line-clamp-3 text-sm text-slate-600 dark:text-slate-400">{text}</p>}
      </div>
      <MediaView items={media} onImage={onImage} />
      {!media.length && !text && <p className="text-xs text-slate-500 dark:text-slate-400">No media attached.</p>}
    </div>
  )
}

function ChapterBlock({
  chapter,
  index,
  sections,
  defaultOpen,
  onImage,
}: {
  chapter: any
  index: number
  sections: any[]
  defaultOpen: boolean
  onImage: (url: string) => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const title = firstString(chapter, TITLE_KEYS) || `Chapter ${index + 1}`
  const text = firstString(chapter, TEXT_KEYS)
  // render media only while open, so a long course doesn't start loading every video
  const own = open ? collectMedia(chapter) : []
  const mediaCount = collectMedia(chapter).length + collectMedia(sections).length
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 bg-slate-50 px-4 py-3 text-left hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700/70"
      >
        <ChevronRight className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">
            {index + 1}. {title}
          </span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {sections.length} section{sections.length === 1 ? '' : 's'} · {mediaCount} file{mediaCount === 1 ? '' : 's'}
          </span>
        </span>
      </button>
      {open && (
        <div className="space-y-3 p-4">
          {text && <p className="text-sm text-slate-600 dark:text-slate-400">{text}</p>}
          <MediaView items={own} onImage={onImage} />
          {sections.map((s, i) => (
            <ContentBlock key={String(s?.id ?? s?._id ?? i)} node={s} fallbackTitle={`Section ${i + 1}`} onImage={onImage} />
          ))}
          {!own.length && !sections.length && !text && <p className="text-sm text-slate-500 dark:text-slate-400">This chapter is empty.</p>}
        </div>
      )}
    </div>
  )
}

function Curriculum({
  course,
  loading,
  error,
  onImage,
}: {
  course: FullCourse | null
  loading: boolean
  error: string | null
  onImage: (url: string) => void
}) {
  if (loading)
    return (
      <div className="space-y-2">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    )
  if (error) return <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>
  if (!course) return null

  const chapters = toArray<any>(course.chapters)
  const sections = toArray<any>(course.sections)
  if (!chapters.length && !sections.length)
    return <p className="text-sm text-slate-500 dark:text-slate-400">The instructor hasn’t added any chapters or lessons yet.</p>

  // Attach each section to its chapter when it points at one (by id), otherwise list it separately
  const used = new Set<any>()
  const grouped = chapters.map((ch, i) => {
    const ids = idsOf(ch)
    const own = sections.filter(
      (s) => (ids.length > 0 && parentOf(s).some((p) => ids.includes(p))) || (s?.chapterIndex != null && Number(s.chapterIndex) === i)
    )
    own.forEach((s) => used.add(s))
    return { ch, own }
  })
  const loose = sections.filter((s) => !used.has(s))
  const all = collectMedia([chapters, sections])
  const count = (k: MediaKind) => all.filter((m) => m.kind === k).length

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {chapters.length} chapter{chapters.length === 1 ? '' : 's'} · {sections.length} section{sections.length === 1 ? '' : 's'} · {count('video')} video
        {count('video') === 1 ? '' : 's'} · {count('image')} image{count('image') === 1 ? '' : 's'} · {count('document')} file{count('document') === 1 ? '' : 's'}
      </p>

      {grouped.map(({ ch, own }, i) => (
        <ChapterBlock key={String(ch?.id ?? ch?._id ?? i)} chapter={ch} index={i} sections={own} defaultOpen={i === 0} onImage={onImage} />
      ))}

      {loose.length > 0 && (
        <div className="space-y-3">
          {chapters.length > 0 && <p className="pt-2 text-sm font-medium text-slate-500 dark:text-slate-400">Other sections</p>}
          {loose.map((s, i) => (
            <ContentBlock key={String(s?.id ?? s?._id ?? i)} node={s} fallbackTitle={`Section ${i + 1}`} onImage={onImage} />
          ))}
        </div>
      )}

      <details className="text-xs text-slate-500 dark:text-slate-400">
        <summary className="cursor-pointer select-none">Inspect raw data</summary>
        <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-slate-100 p-3 dark:bg-slate-800">
          {JSON.stringify({ chapters: chapters.slice(0, 2), sections: sections.slice(0, 2) }, null, 2)}
        </pre>
      </details>
    </div>
  )
}
