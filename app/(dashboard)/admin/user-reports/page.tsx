'use client'

// app/(dashboard)/admin/reports/page.tsx  (use whichever path your reports page lives at)
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
  Undo2,
  UserCheck,
} from 'lucide-react'
import {
  api,
  Avatar,
  csvCell,
  DangerButton,
  fmtDate,
  ModalShell,
  PrimaryButton,
  RoleBadge,
  SecondaryButton,
  Skeleton,
  Spinner,
  timeAgo,
  ToastStack,
  useDebounce,
  useToasts,
} from '@/components/admin/users/Shared'

const API = '/api/admin/reports'
const USER_ROUTE = '/admin/usermanagements'
const SEEN_KEY = 'admin-reports-seen'
const PAGE_SIZES = [10, 20, 50]

interface Report {
  _id: string
  username: string
  email: string
  uid?: string
  message: string
  resolved: boolean
  kind?: 'report' | 'reactivation'
  createdAt?: string
  reporter: { _id: string; name: string; avatar?: string; userType?: string } | null
}
interface ListResponse {
  reports: Report[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
  stats: { total: number; pending: number; resolved: number }
}

const reporterName = (r: Pick<Report, 'username' | 'email' | 'reporter'>) => r.reporter?.name || r.username || r.email || 'Anonymous'

function StatusChip({ resolved }: { resolved: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
        resolved
          ? 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30'
          : 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30'
      }`}
    >
      {resolved ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
      {resolved ? 'Resolved' : 'Pending'}
    </span>
  )
}

function KindChip({ kind }: { kind?: string }) {
  if (kind !== 'reactivation') return null
  return (
    <span className="inline-flex items-center rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-800 ring-1 ring-inset ring-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/30">
      Reactivation request
    </span>
  )
}

/** Which reports this admin has opened. Stored in this browser only. */
function useSeen() {
  const [seen, setSeen] = useState<Set<string>>(new Set())
  useEffect(() => {
    try {
      setSeen(new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')))
    } catch {}
  }, [])
  const markSeen = useCallback((id: string) => {
    setSeen((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev).add(id)
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify([...next].slice(-2000)))
      } catch {}
      return next
    })
  }, [])
  return { seen, markSeen }
}

export default function ReportsPage() {
  const [data, setData] = useState<ListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'pending' | 'resolved'>('all')
  const [order, setOrder] = useState<'desc' | 'asc'>('desc')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const debouncedSearch = useDebounce(search)

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [openId, setOpenId] = useState<string | null>(null)
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const { toasts, toast } = useToasts()
  const { seen, markSeen } = useSeen()
  const abortRef = useRef<AbortController | null>(null)

  /* ------------------------------ fetching ------------------------------- */
  const query = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), limit: String(limit), order })
    if (debouncedSearch.trim()) p.set('search', debouncedSearch.trim())
    if (status !== 'all') p.set('status', status)
    return p
  }, [page, limit, order, debouncedSearch, status])

  const load = useCallback(
    async (silent = false) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      silent ? setRefreshing(true) : setLoading(true)
      try {
        const res = await api<ListResponse>(`${API}?${query.toString()}`, { signal: controller.signal })
        if (!Array.isArray(res?.reports)) throw new Error(`Unexpected response from ${API}`)
        setData(res)
        setError(null)
      } catch (e: any) {
        if (e?.name === 'AbortError') return
        setError(e?.message || 'Failed to load reports')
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

  const reports = useMemo(() => data?.reports ?? [], [data])
const stats = data?.stats
const pagination = data?.pagination
const openIndex = useMemo(
  () => (openId ? reports.findIndex((r) => r._id === openId) : -1),
  [openId, reports]
)
const open = openIndex >= 0 ? reports[openIndex] : null
const hasFilters = !!search || status !== 'all'

  /* --------------------------- modal navigation --------------------------- */
  const openReport = (id: string) => {
    setOpenId(id)
    markSeen(id)
    setCopied(false)
  }
  const step = useCallback(
    (delta: number) => {
      const next = reports[openIndex + delta]
      if (next) {
        setOpenId(next._id)
        markSeen(next._id)
        setCopied(false)
      }
    },
    [reports, openIndex, markSeen]
  )

  useEffect(() => {
    if (!open || deleteIds) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t?.closest('input,textarea,select')) return
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, deleteIds, step])

  /* ------------------------------ mutations ------------------------------ */
  const setResolved = async (ids: string[], resolved: boolean) => {
    setBusy(true)
    try {
      await api(API, { method: 'PATCH', body: JSON.stringify({ ids, resolved }) })
      toast('success', ids.length > 1 ? `${ids.length} reports marked ${resolved ? 'resolved' : 'pending'}` : `Report marked ${resolved ? 'resolved' : 'pending'}`)
      setSelected(new Set())
      await load(true)
    } catch (e: any) {
      toast('error', e?.message || 'Could not update')
    } finally {
      setBusy(false)
    }
  }

  /** Turns the user's account back on, then closes the request. */
  const reactivate = async (r: Report) => {
    if (!r.reporter) return
    setBusy(true)
    try {
      await api('/api/admin/users', { method: 'PATCH', body: JSON.stringify({ ids: [r.reporter._id], isActive: true }) })
      await api(API, { method: 'PATCH', body: JSON.stringify({ ids: [r._id], resolved: true }) })
      toast('success', `${reporterName(r)}’s account is active again`)
      await load(true)
    } catch (e: any) {
      toast('error', e?.message || 'Could not reactivate the account')
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteIds) return
    setBusy(true)
    try {
      await api(API, { method: 'DELETE', body: JSON.stringify({ ids: deleteIds }) })
      toast('success', deleteIds.length > 1 ? `${deleteIds.length} reports deleted` : 'Report deleted')
      if (openId && deleteIds.includes(openId)) setOpenId(null)
      setDeleteIds(null)
      setSelected(new Set())
      if (data && deleteIds.length >= data.reports.length && page > 1) setPage((p) => p - 1)
      else await load(true)
    } catch (e: any) {
      toast('error', e?.message || 'Could not delete')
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
        ['Reporter', 'Email', 'Status', 'Submitted', 'Message'],
        ...res.reports.map((r) => [reporterName(r), r.email, r.resolved ? 'Resolved' : 'Pending', r.createdAt ? new Date(r.createdAt).toISOString() : '', r.message]),
      ]
      const blob = new Blob([rows.map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `reports-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast('success', `Exported ${res.reports.length} reports`)
    } catch (e: any) {
      toast('error', e?.message || 'Export failed')
    }
  }

  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  const allSelected = reports.length > 0 && reports.every((r) => selected.has(r._id))

  const tabs: { key: 'all' | 'pending' | 'resolved'; label: string; count?: number }[] = [
    { key: 'all', label: 'All', count: stats?.total },
    { key: 'pending', label: 'Pending', count: stats?.pending },
    { key: 'resolved', label: 'Resolved', count: stats?.resolved },
  ]

  /* ------------------------------- render -------------------------------- */
  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="max-w-sm text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-rose-500" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Couldn’t load reports</h2>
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

      <div className="mx-auto max-w-[1200px] space-y-6">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">User reports</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Read what users have flagged, reply, and close the loop.</p>
          </div>
          <div className="flex gap-2">
            <SecondaryButton onClick={() => load(true)} disabled={refreshing}>
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </SecondaryButton>
            <SecondaryButton onClick={exportCsv}>
              <Download className="h-4 w-4" /> Export CSV
            </SecondaryButton>
          </div>
        </header>

        {/* Toolbar */}
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search by reporter, email or message"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900"
              />
            </div>
            <select
              value={order}
              onChange={(e) => setOrder(e.target.value as 'asc' | 'desc')}
              aria-label="Sort"
              className="h-11 rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm dark:border-slate-600 dark:bg-slate-900"
            >
              <option value="desc">Newest first</option>
              <option value="asc">Oldest first</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setStatus(t.key)
                  setPage(1)
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  status === t.key ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {t.label}
                {t.count !== undefined && <span className={`rounded-full px-1.5 text-xs tabular-nums ${status === t.key ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-700'}`}>{t.count}</span>}
              </button>
            ))}
            {hasFilters && (
              <button
                onClick={() => {
                  setSearch('')
                  setStatus('all')
                  setPage(1)
                }}
                className="ml-auto text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>

        {/* Bulk bar */}
        {selected.size > 0 && (
          <div className="sticky top-3 z-30 flex flex-wrap items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 shadow-sm dark:border-indigo-500/30 dark:bg-indigo-950/60">
            <span className="text-sm font-medium text-indigo-900 dark:text-indigo-200">{selected.size} selected</span>
            <button disabled={busy} onClick={() => setResolved([...selected], true)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-800 dark:ring-slate-600">
              <CheckCircle2 className="h-4 w-4" /> Mark resolved
            </button>
            <button disabled={busy} onClick={() => setResolved([...selected], false)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-800 dark:ring-slate-600">
              <Undo2 className="h-4 w-4" /> Reopen
            </button>
            <button onClick={() => setDeleteIds([...selected])} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50 dark:bg-transparent dark:text-rose-300 dark:ring-rose-500/40">
              <Trash2 className="h-4 w-4" /> Delete
            </button>
            <button onClick={() => setSelected(new Set())} className="ml-auto text-sm text-indigo-700 hover:underline dark:text-indigo-300">
              Clear selection
            </button>
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="space-y-px overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/60">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/4" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-14 text-center dark:border-slate-700 dark:bg-slate-800/40">
            <MessageSquare className="mx-auto mb-3 h-10 w-10 text-slate-400" />
            <h3 className="text-lg font-semibold">{hasFilters ? 'No reports match these filters' : 'No reports yet'}</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{hasFilters ? 'Try a different search or clear the filters.' : 'When users submit a report it will show up here.'}</p>
          </div>
        ) : (
          <div className={`overflow-hidden rounded-xl border border-slate-200 bg-white transition-opacity dark:border-slate-700 dark:bg-slate-800/60 ${refreshing ? 'opacity-70' : ''}`}>
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              <input
                type="checkbox"
                aria-label="Select all on this page"
                checked={allSelected}
                onChange={() => setSelected(allSelected ? new Set() : new Set(reports.map((r) => r._id)))}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
              />
              <span>{pagination?.total ?? 0} report{pagination?.total === 1 ? '' : 's'}</span>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {reports.map((r) => {
                const unseen = !seen.has(r._id)
                return (
                  <li key={r._id} className={`flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${selected.has(r._id) ? 'bg-indigo-50/60 dark:bg-indigo-500/5' : ''}`}>
                    <input
                      type="checkbox"
                      aria-label={`Select report from ${reporterName(r)}`}
                      checked={selected.has(r._id)}
                      onChange={() => toggleOne(r._id)}
                      className="h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
                    />
                    <button onClick={() => openReport(r._id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span className="relative">
                        <Avatar user={{ name: reporterName(r), username: r.username, email: r.email, avatar: r.reporter?.avatar }} size={40} />
                        {unseen && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-2 ring-white dark:ring-slate-900" title="Not opened yet" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className={`truncate text-sm ${unseen ? 'font-semibold' : 'font-medium'}`}>{reporterName(r)}</span>
                          <span className="shrink-0 text-xs text-slate-400">{timeAgo(r.createdAt)}</span>
                          <KindChip kind={r.kind} />
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-slate-500 dark:text-slate-400">{r.message}</span>
                      </span>
                      <StatusChip resolved={r.resolved} />
                    </button>
                  </li>
                )
              })}
            </ul>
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
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-700">
                Previous
              </button>
              <span className="px-3 tabular-nums">
                {pagination.page} / {pagination.totalPages}
              </span>
              <button disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-700">
                Next
              </button>
            </div>
          </footer>
        )}
      </div>

      {/* Report detail modal */}
      {open && !deleteIds && (
        <ModalShell title="Report" description={open.createdAt ? `Submitted ${fmtDate(open.createdAt, true)}` : undefined} onClose={() => setOpenId(null)} widthClass="max-w-2xl">
          <div className="space-y-5 overflow-y-auto px-6 py-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar user={{ name: reporterName(open), username: open.username, email: open.email, avatar: open.reporter?.avatar }} size={48} />
                <div className="min-w-0">
                  <p className="truncate font-medium">{reporterName(open)}</p>
                  <p className="truncate text-sm text-slate-500 dark:text-slate-400">{open.email || 'No email given'}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {open.reporter?.userType && <RoleBadge role={open.reporter.userType} />}
                <KindChip kind={open.kind} />
                <StatusChip resolved={open.resolved} />
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Message</p>
              <div className="rounded-xl border-l-4 border-indigo-500 bg-slate-50 p-4 dark:bg-slate-800">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">{open.message}</p>
              </div>
            </div>

            {!open.reporter && open.email && <p className="text-xs text-slate-500 dark:text-slate-400">No account matches this email, so there’s no profile to open.</p>}
          </div>

          <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex flex-wrap items-center gap-2">
              {open.kind === 'reactivation' && open.reporter && !open.resolved && (
                <PrimaryButton disabled={busy} onClick={() => reactivate(open)}>
                  {busy ? <Spinner /> : <UserCheck className="h-4 w-4" />} Reactivate account
                </PrimaryButton>
              )}
              <PrimaryButton disabled={busy} onClick={() => setResolved([open._id], !open.resolved)}>
                {busy ? <Spinner /> : open.resolved ? <Undo2 className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                {open.resolved ? 'Reopen' : 'Mark resolved'}
              </PrimaryButton>
              {open.email && (
                <a
                  href={`mailto:${open.email}?subject=${encodeURIComponent('Re: your report')}&body=${encodeURIComponent(`Hi ${reporterName(open)},\n\nThanks for your report:\n\n> ${open.message.split('\n').join('\n> ')}\n\n`)}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Mail className="h-4 w-4" /> Reply by email
                </a>
              )}
              {open.reporter && (
                <Link href={`${USER_ROUTE}/${open.reporter._id}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                  <ExternalLink className="h-4 w-4" /> View profile
                </Link>
              )}
              <SecondaryButton
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(open.message)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 1800)
                  } catch {}
                }}
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy message'}
              </SecondaryButton>
              <button onClick={() => setDeleteIds([open._id])} className="ml-auto rounded-lg p-2.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10" title="Delete report" aria-label="Delete report">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Use ← → to move between reports on this page</span>
              <div className="flex items-center gap-1">
                <button disabled={openIndex <= 0} onClick={() => step(-1)} aria-label="Previous report" className="rounded-md p-1.5 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-700">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="tabular-nums">
                  {openIndex + 1} of {reports.length}
                </span>
                <button disabled={openIndex >= reports.length - 1} onClick={() => step(1)} aria-label="Next report" className="rounded-md p-1.5 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-700">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </ModalShell>
      )}

      {/* Delete confirm */}
      {deleteIds && (
        <ModalShell title={deleteIds.length > 1 ? `Delete ${deleteIds.length} reports` : 'Delete report'} onClose={() => !busy && setDeleteIds(null)}>
          <p className="px-6 py-5 text-sm text-slate-600 dark:text-slate-400">{deleteIds.length > 1 ? 'These reports' : 'This report'} will be permanently removed. If you only want it out of the pending list, mark it resolved instead.</p>
          <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4 dark:border-slate-800">
            <SecondaryButton onClick={() => setDeleteIds(null)} disabled={busy}>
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

// 'use client'
//
// // app/(dashboard)/admin/reports/page.tsx  (use whichever path your reports page lives at)
// import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
// import Link from 'next/link'
// import {
//   AlertCircle,
//   Check,
//   CheckCircle2,
//   ChevronLeft,
//   ChevronRight,
//   Clock,
//   Copy,
//   Download,
//   ExternalLink,
//   Mail,
//   MessageSquare,
//   RefreshCw,
//   Search,
//   Trash2,
//   Undo2,
// } from 'lucide-react'
// import {
//   api,
//   Avatar,
//   csvCell,
//   DangerButton,
//   fmtDate,
//   ModalShell,
//   PrimaryButton,
//   RoleBadge,
//   SecondaryButton,
//   Skeleton,
//   Spinner,
//   timeAgo,
//   ToastStack,
//   useDebounce,
//   useToasts,
// } from '@/components/admin/users/Shared'
//
// const API = '/api/admin/reports'
// const USER_ROUTE = '/admin/usermanagements'
// const SEEN_KEY = 'admin-reports-seen'
// const PAGE_SIZES = [10, 20, 50]
//
// interface Report {
//   _id: string
//   username: string
//   email: string
//   uid?: string
//   message: string
//   resolved: boolean
//   createdAt?: string
//   reporter: { _id: string; name: string; avatar?: string; userType?: string } | null
// }
// interface ListResponse {
//   reports: Report[]
//   pagination: { page: number; limit: number; total: number; totalPages: number }
//   stats: { total: number; pending: number; resolved: number }
// }
//
// const reporterName = (r: Pick<Report, 'username' | 'email' | 'reporter'>) => r.reporter?.name || r.username || r.email || 'Anonymous'
//
// function StatusChip({ resolved }: { resolved: boolean }) {
//   return (
//     <span
//       className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
//         resolved
//           ? 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30'
//           : 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30'
//       }`}
//     >
//       {resolved ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
//       {resolved ? 'Resolved' : 'Pending'}
//     </span>
//   )
// }
//
// /** Which reports this admin has opened. Stored in this browser only. */
// function useSeen() {
//   const [seen, setSeen] = useState<Set<string>>(new Set())
//   useEffect(() => {
//     try {
//       setSeen(new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')))
//     } catch {}
//   }, [])
//   const markSeen = useCallback((id: string) => {
//     setSeen((prev) => {
//       if (prev.has(id)) return prev
//       const next = new Set(prev).add(id)
//       try {
//         localStorage.setItem(SEEN_KEY, JSON.stringify([...next].slice(-2000)))
//       } catch {}
//       return next
//     })
//   }, [])
//   return { seen, markSeen }
// }
//
// export default function ReportsPage() {
//   const [data, setData] = useState<ListResponse | null>(null)
//   const [loading, setLoading] = useState(true)
//   const [refreshing, setRefreshing] = useState(false)
//   const [error, setError] = useState<string | null>(null)
//
//   const [search, setSearch] = useState('')
//   const [status, setStatus] = useState<'all' | 'pending' | 'resolved'>('all')
//   const [order, setOrder] = useState<'desc' | 'asc'>('desc')
//   const [page, setPage] = useState(1)
//   const [limit, setLimit] = useState(10)
//   const debouncedSearch = useDebounce(search)
//
//   const [selected, setSelected] = useState<Set<string>>(new Set())
//   const [openId, setOpenId] = useState<string | null>(null)
//   const [deleteIds, setDeleteIds] = useState<string[] | null>(null)
//   const [busy, setBusy] = useState(false)
//   const [copied, setCopied] = useState(false)
//   const { toasts, toast } = useToasts()
//   const { seen, markSeen } = useSeen()
//   const abortRef = useRef<AbortController | null>(null)
//
//   /* ------------------------------ fetching ------------------------------- */
//   const query = useMemo(() => {
//     const p = new URLSearchParams({ page: String(page), limit: String(limit), order })
//     if (debouncedSearch.trim()) p.set('search', debouncedSearch.trim())
//     if (status !== 'all') p.set('status', status)
//     return p
//   }, [page, limit, order, debouncedSearch, status])
//
//   const load = useCallback(
//     async (silent = false) => {
//       abortRef.current?.abort()
//       const controller = new AbortController()
//       abortRef.current = controller
//       silent ? setRefreshing(true) : setLoading(true)
//       try {
//         const res = await api<ListResponse>(`${API}?${query.toString()}`, { signal: controller.signal })
//         if (!Array.isArray(res?.reports)) throw new Error(`Unexpected response from ${API}`)
//         setData(res)
//         setError(null)
//       } catch (e: any) {
//         if (e?.name === 'AbortError') return
//         setError(e?.message || 'Failed to load reports')
//       } finally {
//         if (abortRef.current === controller) {
//           setLoading(false)
//           setRefreshing(false)
//         }
//       }
//     },
//     [query]
//   )
//
//   useEffect(() => {
//     load()
//     return () => abortRef.current?.abort()
//   }, [load])
//
//   useEffect(() => setSelected(new Set()), [query])
//
//   const reports = data?.reports ?? []
//   const stats = data?.stats
//   const pagination = data?.pagination
//   const openIndex = openId ? reports.findIndex((r) => r._id === openId) : -1
//   const open = openIndex >= 0 ? reports[openIndex] : null
//   const hasFilters = !!search || status !== 'all'
//
//   /* --------------------------- modal navigation --------------------------- */
//   const openReport = (id: string) => {
//     setOpenId(id)
//     markSeen(id)
//     setCopied(false)
//   }
//   const step = useCallback(
//     (delta: number) => {
//       const next = reports[openIndex + delta]
//       if (next) {
//         setOpenId(next._id)
//         markSeen(next._id)
//         setCopied(false)
//       }
//     },
//     [reports, openIndex, markSeen]
//   )
//
//   useEffect(() => {
//     if (!open || deleteIds) return
//     const onKey = (e: KeyboardEvent) => {
//       const t = e.target as HTMLElement
//       if (t?.closest('input,textarea,select')) return
//       if (e.key === 'ArrowLeft') step(-1)
//       if (e.key === 'ArrowRight') step(1)
//     }
//     document.addEventListener('keydown', onKey)
//     return () => document.removeEventListener('keydown', onKey)
//   }, [open, deleteIds, step])
//
//   /* ------------------------------ mutations ------------------------------ */
//   const setResolved = async (ids: string[], resolved: boolean) => {
//     setBusy(true)
//     try {
//       await api(API, { method: 'PATCH', body: JSON.stringify({ ids, resolved }) })
//       toast('success', ids.length > 1 ? `${ids.length} reports marked ${resolved ? 'resolved' : 'pending'}` : `Report marked ${resolved ? 'resolved' : 'pending'}`)
//       setSelected(new Set())
//       await load(true)
//     } catch (e: any) {
//       toast('error', e?.message || 'Could not update')
//     } finally {
//       setBusy(false)
//     }
//   }
//
//   const confirmDelete = async () => {
//     if (!deleteIds) return
//     setBusy(true)
//     try {
//       await api(API, { method: 'DELETE', body: JSON.stringify({ ids: deleteIds }) })
//       toast('success', deleteIds.length > 1 ? `${deleteIds.length} reports deleted` : 'Report deleted')
//       if (openId && deleteIds.includes(openId)) setOpenId(null)
//       setDeleteIds(null)
//       setSelected(new Set())
//       if (data && deleteIds.length >= data.reports.length && page > 1) setPage((p) => p - 1)
//       else await load(true)
//     } catch (e: any) {
//       toast('error', e?.message || 'Could not delete')
//     } finally {
//       setBusy(false)
//     }
//   }
//
//   const exportCsv = async () => {
//     try {
//       const p = new URLSearchParams(query)
//       p.set('page', '1')
//       p.set('limit', '5000')
//       const res = await api<ListResponse>(`${API}?${p.toString()}`)
//       const rows: unknown[][] = [
//         ['Reporter', 'Email', 'Status', 'Submitted', 'Message'],
//         ...res.reports.map((r) => [reporterName(r), r.email, r.resolved ? 'Resolved' : 'Pending', r.createdAt ? new Date(r.createdAt).toISOString() : '', r.message]),
//       ]
//       const blob = new Blob([rows.map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' })
//       const url = URL.createObjectURL(blob)
//       const a = document.createElement('a')
//       a.href = url
//       a.download = `reports-${new Date().toISOString().slice(0, 10)}.csv`
//       a.click()
//       URL.revokeObjectURL(url)
//       toast('success', `Exported ${res.reports.length} reports`)
//     } catch (e: any) {
//       toast('error', e?.message || 'Export failed')
//     }
//   }
//
//   const toggleOne = (id: string) =>
//     setSelected((prev) => {
//       const n = new Set(prev)
//       n.has(id) ? n.delete(id) : n.add(id)
//       return n
//     })
//   const allSelected = reports.length > 0 && reports.every((r) => selected.has(r._id))
//
//   const tabs: { key: 'all' | 'pending' | 'resolved'; label: string; count?: number }[] = [
//     { key: 'all', label: 'All', count: stats?.total },
//     { key: 'pending', label: 'Pending', count: stats?.pending },
//     { key: 'resolved', label: 'Resolved', count: stats?.resolved },
//   ]
//
//   /* ------------------------------- render -------------------------------- */
//   if (error && !data) {
//     return (
//       <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
//         <div className="max-w-sm text-center">
//           <AlertCircle className="mx-auto mb-4 h-12 w-12 text-rose-500" />
//           <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Couldn’t load reports</h2>
//           <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error}</p>
//           <PrimaryButton className="mt-6" onClick={() => load()}>
//             <RefreshCw className="h-4 w-4" /> Try again
//           </PrimaryButton>
//         </div>
//       </div>
//     )
//   }
//
//   return (
//     <div className="min-h-screen w-full bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:p-8">
//       <ToastStack toasts={toasts} />
//
//       <div className="mx-auto max-w-[1200px] space-y-6">
//         <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
//           <div>
//             <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">User reports</h1>
//             <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Read what users have flagged, reply, and close the loop.</p>
//           </div>
//           <div className="flex gap-2">
//             <SecondaryButton onClick={() => load(true)} disabled={refreshing}>
//               <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
//             </SecondaryButton>
//             <SecondaryButton onClick={exportCsv}>
//               <Download className="h-4 w-4" /> Export CSV
//             </SecondaryButton>
//           </div>
//         </header>
//
//         {/* Toolbar */}
//         <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
//           <div className="flex flex-col gap-3 md:flex-row">
//             <div className="relative flex-1">
//               <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
//               <input
//                 type="search"
//                 value={search}
//                 onChange={(e) => {
//                   setSearch(e.target.value)
//                   setPage(1)
//                 }}
//                 placeholder="Search by reporter, email or message"
//                 className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900"
//               />
//             </div>
//             <select
//               value={order}
//               onChange={(e) => setOrder(e.target.value as 'asc' | 'desc')}
//               aria-label="Sort"
//               className="h-11 rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm dark:border-slate-600 dark:bg-slate-900"
//             >
//               <option value="desc">Newest first</option>
//               <option value="asc">Oldest first</option>
//             </select>
//           </div>
//           <div className="flex flex-wrap items-center gap-1.5">
//             {tabs.map((t) => (
//               <button
//                 key={t.key}
//                 onClick={() => {
//                   setStatus(t.key)
//                   setPage(1)
//                 }}
//                 className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
//                   status === t.key ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
//                 }`}
//               >
//                 {t.label}
//                 {t.count !== undefined && <span className={`rounded-full px-1.5 text-xs tabular-nums ${status === t.key ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-700'}`}>{t.count}</span>}
//               </button>
//             ))}
//             {hasFilters && (
//               <button
//                 onClick={() => {
//                   setSearch('')
//                   setStatus('all')
//                   setPage(1)
//                 }}
//                 className="ml-auto text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
//               >
//                 Clear filters
//               </button>
//             )}
//           </div>
//         </section>
//
//         {/* Bulk bar */}
//         {selected.size > 0 && (
//           <div className="sticky top-3 z-30 flex flex-wrap items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 shadow-sm dark:border-indigo-500/30 dark:bg-indigo-950/60">
//             <span className="text-sm font-medium text-indigo-900 dark:text-indigo-200">{selected.size} selected</span>
//             <button disabled={busy} onClick={() => setResolved([...selected], true)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-800 dark:ring-slate-600">
//               <CheckCircle2 className="h-4 w-4" /> Mark resolved
//             </button>
//             <button disabled={busy} onClick={() => setResolved([...selected], false)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-800 dark:ring-slate-600">
//               <Undo2 className="h-4 w-4" /> Reopen
//             </button>
//             <button onClick={() => setDeleteIds([...selected])} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50 dark:bg-transparent dark:text-rose-300 dark:ring-rose-500/40">
//               <Trash2 className="h-4 w-4" /> Delete
//             </button>
//             <button onClick={() => setSelected(new Set())} className="ml-auto text-sm text-indigo-700 hover:underline dark:text-indigo-300">
//               Clear selection
//             </button>
//           </div>
//         )}
//
//         {/* List */}
//         {loading ? (
//           <div className="space-y-px overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/60">
//             {Array.from({ length: 5 }).map((_, i) => (
//               <div key={i} className="flex items-center gap-4 p-4">
//                 <Skeleton className="h-10 w-10 rounded-full" />
//                 <div className="flex-1 space-y-2">
//                   <Skeleton className="h-4 w-1/4" />
//                   <Skeleton className="h-3 w-2/3" />
//                 </div>
//                 <Skeleton className="h-6 w-20 rounded-full" />
//               </div>
//             ))}
//           </div>
//         ) : reports.length === 0 ? (
//           <div className="rounded-xl border border-dashed border-slate-300 bg-white p-14 text-center dark:border-slate-700 dark:bg-slate-800/40">
//             <MessageSquare className="mx-auto mb-3 h-10 w-10 text-slate-400" />
//             <h3 className="text-lg font-semibold">{hasFilters ? 'No reports match these filters' : 'No reports yet'}</h3>
//             <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{hasFilters ? 'Try a different search or clear the filters.' : 'When users submit a report it will show up here.'}</p>
//           </div>
//         ) : (
//           <div className={`overflow-hidden rounded-xl border border-slate-200 bg-white transition-opacity dark:border-slate-700 dark:bg-slate-800/60 ${refreshing ? 'opacity-70' : ''}`}>
//             <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
//               <input
//                 type="checkbox"
//                 aria-label="Select all on this page"
//                 checked={allSelected}
//                 onChange={() => setSelected(allSelected ? new Set() : new Set(reports.map((r) => r._id)))}
//                 className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
//               />
//               <span>{pagination?.total ?? 0} report{pagination?.total === 1 ? '' : 's'}</span>
//             </div>
//             <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
//               {reports.map((r) => {
//                 const unseen = !seen.has(r._id)
//                 return (
//                   <li key={r._id} className={`flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${selected.has(r._id) ? 'bg-indigo-50/60 dark:bg-indigo-500/5' : ''}`}>
//                     <input
//                       type="checkbox"
//                       aria-label={`Select report from ${reporterName(r)}`}
//                       checked={selected.has(r._id)}
//                       onChange={() => toggleOne(r._id)}
//                       className="h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
//                     />
//                     <button onClick={() => openReport(r._id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
//                       <span className="relative">
//                         <Avatar user={{ name: reporterName(r), username: r.username, email: r.email, avatar: r.reporter?.avatar }} size={40} />
//                         {unseen && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-2 ring-white dark:ring-slate-900" title="Not opened yet" />}
//                       </span>
//                       <span className="min-w-0 flex-1">
//                         <span className="flex items-center gap-2">
//                           <span className={`truncate text-sm ${unseen ? 'font-semibold' : 'font-medium'}`}>{reporterName(r)}</span>
//                           <span className="shrink-0 text-xs text-slate-400">{timeAgo(r.createdAt)}</span>
//                         </span>
//                         <span className="mt-0.5 block truncate text-sm text-slate-500 dark:text-slate-400">{r.message}</span>
//                       </span>
//                       <StatusChip resolved={r.resolved} />
//                     </button>
//                   </li>
//                 )
//               })}
//             </ul>
//           </div>
//         )}
//
//         {/* Pagination */}
//         {pagination && pagination.total > 0 && (
//           <footer className="flex flex-col items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400 sm:flex-row">
//             <div className="flex items-center gap-3">
//               <span>
//                 Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
//               </span>
//               <select
//                 value={limit}
//                 onChange={(e) => {
//                   setLimit(Number(e.target.value))
//                   setPage(1)
//                 }}
//                 aria-label="Rows per page"
//                 className="rounded-lg border border-slate-200 bg-white py-1.5 pl-2 pr-7 text-sm dark:border-slate-600 dark:bg-slate-800"
//               >
//                 {PAGE_SIZES.map((n) => (
//                   <option key={n} value={n}>
//                     {n} per page
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <div className="flex items-center gap-1">
//               <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-700">
//                 Previous
//               </button>
//               <span className="px-3 tabular-nums">
//                 {pagination.page} / {pagination.totalPages}
//               </span>
//               <button disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-700">
//                 Next
//               </button>
//             </div>
//           </footer>
//         )}
//       </div>
//
//       {/* Report detail modal */}
//       {open && !deleteIds && (
//         <ModalShell title="Report" description={open.createdAt ? `Submitted ${fmtDate(open.createdAt, true)}` : undefined} onClose={() => setOpenId(null)} widthClass="max-w-2xl">
//           <div className="space-y-5 overflow-y-auto px-6 py-6">
//             <div className="flex items-center justify-between gap-3">
//               <div className="flex min-w-0 items-center gap-3">
//                 <Avatar user={{ name: reporterName(open), username: open.username, email: open.email, avatar: open.reporter?.avatar }} size={48} />
//                 <div className="min-w-0">
//                   <p className="truncate font-medium">{reporterName(open)}</p>
//                   <p className="truncate text-sm text-slate-500 dark:text-slate-400">{open.email || 'No email given'}</p>
//                 </div>
//               </div>
//               <div className="flex shrink-0 items-center gap-2">
//                 {open.reporter?.userType && <RoleBadge role={open.reporter.userType} />}
//                 <StatusChip resolved={open.resolved} />
//               </div>
//             </div>
//
//             <div>
//               <p className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Message</p>
//               <div className="rounded-xl border-l-4 border-indigo-500 bg-slate-50 p-4 dark:bg-slate-800">
//                 <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">{open.message}</p>
//               </div>
//             </div>
//
//             {!open.reporter && open.email && <p className="text-xs text-slate-500 dark:text-slate-400">No account matches this email, so there’s no profile to open.</p>}
//           </div>
//
//           <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
//             <div className="flex flex-wrap items-center gap-2">
//               <PrimaryButton disabled={busy} onClick={() => setResolved([open._id], !open.resolved)}>
//                 {busy ? <Spinner /> : open.resolved ? <Undo2 className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
//                 {open.resolved ? 'Reopen' : 'Mark resolved'}
//               </PrimaryButton>
//               {open.email && (
//                 <a
//                   href={`mailto:${open.email}?subject=${encodeURIComponent('Re: your report')}&body=${encodeURIComponent(`Hi ${reporterName(open)},\n\nThanks for your report:\n\n> ${open.message.split('\n').join('\n> ')}\n\n`)}`}
//                   className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
//                 >
//                   <Mail className="h-4 w-4" /> Reply by email
//                 </a>
//               )}
//               {open.reporter && (
//                 <Link href={`${USER_ROUTE}/${open.reporter._id}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
//                   <ExternalLink className="h-4 w-4" /> View profile
//                 </Link>
//               )}
//               <SecondaryButton
//                 onClick={async () => {
//                   try {
//                     await navigator.clipboard.writeText(open.message)
//                     setCopied(true)
//                     setTimeout(() => setCopied(false), 1800)
//                   } catch {}
//                 }}
//               >
//                 {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
//                 {copied ? 'Copied' : 'Copy message'}
//               </SecondaryButton>
//               <button onClick={() => setDeleteIds([open._id])} className="ml-auto rounded-lg p-2.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10" title="Delete report" aria-label="Delete report">
//                 <Trash2 className="h-4 w-4" />
//               </button>
//             </div>
//             <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
//               <span>Use ← → to move between reports on this page</span>
//               <div className="flex items-center gap-1">
//                 <button disabled={openIndex <= 0} onClick={() => step(-1)} aria-label="Previous report" className="rounded-md p-1.5 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-700">
//                   <ChevronLeft className="h-4 w-4" />
//                 </button>
//                 <span className="tabular-nums">
//                   {openIndex + 1} of {reports.length}
//                 </span>
//                 <button disabled={openIndex >= reports.length - 1} onClick={() => step(1)} aria-label="Next report" className="rounded-md p-1.5 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-700">
//                   <ChevronRight className="h-4 w-4" />
//                 </button>
//               </div>
//             </div>
//           </div>
//         </ModalShell>
//       )}
//
//       {/* Delete confirm */}
//       {deleteIds && (
//         <ModalShell title={deleteIds.length > 1 ? `Delete ${deleteIds.length} reports` : 'Delete report'} onClose={() => !busy && setDeleteIds(null)}>
//           <p className="px-6 py-5 text-sm text-slate-600 dark:text-slate-400">{deleteIds.length > 1 ? 'These reports' : 'This report'} will be permanently removed. If you only want it out of the pending list, mark it resolved instead.</p>
//           <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4 dark:border-slate-800">
//             <SecondaryButton onClick={() => setDeleteIds(null)} disabled={busy}>
//               Cancel
//             </SecondaryButton>
//             <DangerButton onClick={confirmDelete} disabled={busy}>
//               {busy && <Spinner />} Delete
//             </DangerButton>
//           </div>
//         </ModalShell>
//       )}
//     </div>
//   )
// }
//
