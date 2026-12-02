'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Undo2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react'

/* -------------------------------------------------------------------------- */
/*  Config                                                                    */
/* -------------------------------------------------------------------------- */

const API = '/api/billing'
const PLATFORM_NAME = 'Your Platform' // shown on receipts
const COURSE_ROUTE = '/courses' // course pages live at `${COURSE_ROUTE}/[slug or id]`
const PAGE_SIZES = [10, 20, 50]

const PERIODS = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: '12m', label: '12 months' },
  { value: 'all', label: 'All time' },
]

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

type Status = 'success' | 'pending' | 'failed' | 'refunded'

interface Tx {
  id: string
  type: 'purchase' | 'subscription' | string
  status: Status | string
  amount: number
  currency: string
  title: string
  subtitle?: string
  courseId?: string
  gateway?: string
  paymentMethod?: string
  reference?: string
  invoiceUrl?: string
  nextBilling?: string
  createdAt?: string
}
interface CourseItem {
  courseId: string
  slug?: string
  title: string
  image?: string
  category?: string
  instructor?: string
  available: boolean
  purchasedAt?: string
  amount: number
  currency: string
  transaction: Tx
}
interface Billing {
  student: { name: string; email: string }
  period: string
  monthly: boolean
  primaryCurrency: string
  summary: {
    spent: { currency: string; amount: number; previous: number }[]
    total: number
    success: number
    pending: number
    failed: number
    refunded?: number
    coursesOwned: number
  }
  series: { key: string; amount: number }[]
  recent: Tx[]
  transactions: Tx[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
  courses: CourseItem[]
  upcoming: { title: string; amount: number; currency: string; nextBilling: string }[]
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function api<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal, cache: 'no-store' })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data?.message || `Request failed (${res.status})`, res.status)
  return data as T
}

function money(amount: number, currency = 'USD') {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}

const fmtDate = (d?: string, withTime = false) =>
  d
    ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) })
    : '—'

const receiptNo = (id: string) => `RCPT-${id.slice(-8).toUpperCase()}`

const bucketLabel = (key: string, monthly: boolean) =>
  monthly
    ? new Date(`${key}-01T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', year: '2-digit', timeZone: 'UTC' })
    : new Date(`${key}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })

const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`

function useDebounce<T>(value: T, delay = 350) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return v
}

const STATUS_STYLE: Record<string, string> = {
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30',
  pending: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30',
  failed: 'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30',
  refunded: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
}
const STATUS_LABEL: Record<string, string> = { success: 'Paid', pending: 'Pending', failed: 'Failed', refunded: 'Refunded' }

/* -------------------------------------------------------------------------- */
/*  Small components (all defined at module level so they never remount)      */
/* -------------------------------------------------------------------------- */

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/70 dark:bg-slate-700/60 ${className}`} />
}

function StatusBadge({ status }: { status: string }) {
  const icon = status === 'success' ? <CheckCircle2 className="h-3.5 w-3.5" /> : status === 'failed' ? <XCircle className="h-3.5 w-3.5" /> : status === 'refunded' ? <Undo2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status] || STATUS_STYLE.pending}`}>
      {icon}
      {STATUS_LABEL[status] || status}
    </span>
  )
}

function Card({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/60">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-700/60">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function Stat({ label, value, sub, icon, tone, delta }: { label: string; value: string; sub?: string; icon: React.ReactNode; tone: string; delta?: number | null }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/60">
      <div className="flex items-start justify-between">
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>{icon}</span>
        {delta !== undefined && delta !== null && delta !== 0 && (
          <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${delta > 0 ? 'text-slate-600 dark:text-slate-300' : 'text-emerald-600 dark:text-emerald-400'}`} title="Compared with the previous period">
            {delta > 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
            {Math.abs(delta)}%
          </span>
        )}
      </div>
      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
    </div>
  )
}

function EmptyState({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">{icon}</div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-400">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

function SpendChart({ series, currency, monthly }: { series: Billing['series']; currency: string; monthly: boolean }) {
  const data = useMemo(() => series.map((p) => ({ ...p, label: bucketLabel(p.key, monthly) })), [series, monthly])
  if (!data.some((d) => d.amount > 0)) return <EmptyState icon={<Wallet className="h-5 w-5" />} title="No spending in this period" text="Your payments will be charted here." />
  return (
    <div className="h-64 p-4 text-slate-400">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: -8, right: 8, top: 8 }}>
          <CartesianGrid stroke="currentColor" strokeOpacity={0.15} vertical={false} />
          <XAxis dataKey="label" tick={{ fill: 'currentColor', fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tick={{ fill: 'currentColor', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(v) => new Intl.NumberFormat(undefined, { notation: 'compact' }).format(v)} />
          <Tooltip
            cursor={{ fill: 'currentColor', fillOpacity: 0.06 }}
            content={({ active, payload, label }: any) =>
              active && payload?.length ? (
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  <p className="mb-0.5 font-medium">{label}</p>
                  <p className="tabular-nums">{money(payload[0].value, currency)}</p>
                </div>
              ) : null
            }
          />
          <Bar dataKey="amount" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/* -------------------------------- Receipt ---------------------------------- */

function ReceiptModal({ tx, student, onClose }: { tx: Tx; student: Billing['student']; onClose: () => void }) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const rows: [string, string | undefined][] = [
    ['Receipt number', receiptNo(tx.id)],
    ['Date', fmtDate(tx.createdAt, true)],
    ['Payment method', [tx.paymentMethod, tx.gateway].filter(Boolean).join(' via ') || undefined],
    ['Reference', tx.reference],
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      {/* Print only the receipt itself */}
      <style>{`
        @media print {
          @page { margin: 16mm; }
          body * { visibility: hidden !important; }
          #receipt-print, #receipt-print * { visibility: visible !important; }
          .receipt-shell, .receipt-shell * { overflow: visible !important; max-height: none !important; }
          #receipt-print { position: absolute; left: 0; top: 0; width: 100%; background: #fff !important; color: #0f172a !important; }
          .no-print { display: none !important; }
        }
      `}</style>
      <div role="dialog" aria-modal="true" aria-label="Receipt" className="receipt-shell flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-2xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-2xl">
        <div className="no-print flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <h2 className="text-lg font-semibold">Receipt</h2>
          <button onClick={onClose} aria-label="Close" className="-mr-2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-6">
          <div id="receipt-print" className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-lg font-semibold">{PLATFORM_NAME}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Payment receipt</p>
              </div>
              <StatusBadge status={tx.status} />
            </div>

            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
              <p className="text-sm text-slate-500 dark:text-slate-400">Amount {tx.status === 'success' ? 'paid' : 'due'}</p>
              <p className="mt-0.5 text-3xl font-semibold tabular-nums">{money(tx.amount, tx.currency)}</p>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Billed to</p>
              <p className="mt-0.5 text-sm font-medium">{student.name || 'Student'}</p>
              {student.email && <p className="text-sm text-slate-600 dark:text-slate-300">{student.email}</p>}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between gap-4 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <span>Item</span>
                <span>Amount</span>
              </div>
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{tx.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{tx.type === 'subscription' ? 'Subscription' : 'Course'}{tx.subtitle ? ` · by ${tx.subtitle}` : ''}</p>
                </div>
                <p className="shrink-0 text-sm font-medium tabular-nums">{money(tx.amount, tx.currency)}</p>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-slate-200 px-4 py-3 text-sm font-semibold dark:border-slate-700">
                <span>Total</span>
                <span className="tabular-nums">{money(tx.amount, tx.currency)}</span>
              </div>
            </div>

            <dl className="space-y-2 text-sm">
              {rows.map(([k, v]) =>
                v ? (
                  <div key={k} className="flex items-start justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">{k}</dt>
                    <dd className="break-all text-right font-medium">{v}</dd>
                  </div>
                ) : null
              )}
            </dl>

            <p className="border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">This receipt was generated automatically and is valid without a signature. Keep it for your records.</p>
          </div>
        </div>

        <div className="no-print flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
          {tx.invoiceUrl && (
            <a href={tx.invoiceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <ExternalLink className="h-4 w-4" /> {tx.invoiceUrl.includes('stripe.com') ? 'Open Stripe receipt' : 'Open invoice'}
            </a>
          )}
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700">
            <Printer className="h-4 w-4" /> Print or save as PDF
          </button>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function StudentBilling() {
  const [data, setData] = useState<Billing | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<{ message: string; status?: number } | null>(null)

  const [tab, setTab] = useState<'overview' | 'courses' | 'transactions'>('overview')
  const [period, setPeriod] = useState('30d')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | Status>('all')
  const [type, setType] = useState<'all' | 'purchase' | 'subscription'>('all')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [courseSearch, setCourseSearch] = useState('')
  const [receipt, setReceipt] = useState<Tx | null>(null)
  const [payingId, setPayingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const debouncedSearch = useDebounce(search)
  const abortRef = useRef<AbortController | null>(null)

  const query = useMemo(() => {
    const p = new URLSearchParams({ period, page: String(page), limit: String(limit) })
    if (debouncedSearch.trim()) p.set('search', debouncedSearch.trim())
    if (status !== 'all') p.set('status', status)
    if (type !== 'all') p.set('type', type)
    return p
  }, [period, page, limit, debouncedSearch, status, type])

  const load = useCallback(
    async (silent = false) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      silent ? setRefreshing(true) : setLoading(true)
      try {
        const res = await api<Billing>(`${API}?${query.toString()}`, controller.signal)
        if (!res?.summary) throw new ApiError(`Unexpected response from ${API}`, 500)
        setData(res)
        setError(null)
      } catch (e: any) {
        if (e?.name === 'AbortError') return
        setError({ message: e?.message || 'Failed to load billing', status: e?.status })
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

  const exportCsv = async () => {
    try {
      const p = new URLSearchParams(query)
      p.set('page', '1')
      p.set('limit', '5000')
      const res = await api<Billing>(`${API}?${p.toString()}`)
      const rows: unknown[][] = [
        ['Receipt', 'Date', 'Item', 'Type', 'Amount', 'Currency', 'Status', 'Method', 'Reference'],
        ...res.transactions.map((t) => [receiptNo(t.id), t.createdAt ? new Date(t.createdAt).toISOString() : '', t.title, t.type, t.amount, t.currency, STATUS_LABEL[t.status] || t.status, [t.paymentMethod, t.gateway].filter(Boolean).join(' via '), t.reference]),
      ]
      const blob = new Blob([rows.map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError({ message: 'Export failed. Try again.' })
    }
  }

  /** Opens Stripe Checkout for a course (also used to retry a failed or unfinished payment). */
  const startCheckout = async (courseId: string) => {
    setPayingId(courseId)
    setNotice(null)
    try {
      const res = await fetch(`${API}/checkout`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ courseId }) })
      const body = await res.json().catch(() => ({}))
      if (!res.ok || !body?.url) throw new Error(body?.message || 'Could not start checkout')
      window.location.href = body.url
    } catch (e: any) {
      setNotice({ type: 'error', text: e?.message || 'Could not start checkout' })
      setPayingId(null)
    }
  }

  // Coming back from Stripe: confirm the payment, then refresh the page data
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    const result = p.get('checkout')
    if (!result) return
    const sessionId = p.get('session_id')
    window.history.replaceState({}, '', window.location.pathname)
    if (result === 'cancelled') {
      setNotice({ type: 'info', text: 'Payment cancelled. You haven’t been charged.' })
      return
    }
    if (result === 'success' && sessionId) {
      setNotice({ type: 'info', text: 'Confirming your payment…' })
      fetch(`${API}/checkout/confirm?session_id=${encodeURIComponent(sessionId)}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((b) => {
          setNotice(b?.paid ? { type: 'success', text: 'Payment received. Your course is ready.' } : { type: 'info', text: 'Your payment is still processing. It will show as paid here once it’s confirmed.' })
          load(true)
        })
        .catch(() => setNotice({ type: 'error', text: 'We couldn’t confirm the payment yet. Refresh in a moment.' }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const changeFilter = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v)
    setPage(1)
  }

  const visibleCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase()
    return (data?.courses ?? []).filter((c) => !q || c.title.toLowerCase().includes(q) || (c.instructor || '').toLowerCase().includes(q) || (c.category || '').toLowerCase().includes(q))
  }, [data?.courses, courseSearch])

  /* ------------------------------ states ------------------------------ */
  if (error && !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-sm text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-rose-500" />
          <h2 className="text-xl font-semibold">{error.status === 401 ? 'Sign in to see your billing' : 'Couldn’t load your billing'}</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error.status === 401 ? 'Your session has ended.' : error.message}</p>
          {error.status !== 401 && (
            <button onClick={() => load()} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700">
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          )}
        </div>
      </div>
    )
  }

  const primary = data?.summary.spent[0]
  const delta = primary && primary.previous > 0 ? Math.round(((primary.amount - primary.previous) / primary.previous) * 100) : null
  const pagination = data?.pagination
  const hasFilters = !!search || status !== 'all' || type !== 'all'

  const tabs: { key: typeof tab; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'courses', label: 'My courses', count: data?.summary.coursesOwned },
    { key: 'transactions', label: 'Transactions', count: data?.summary.total },
  ]

  return (
    <div className="min-h-screen w-full bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:p-8">
      <div className="mx-auto max-w-[1200px] space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Billing</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Your payments, receipts and purchased courses{data?.student.email ? ` · ${data.student.email}` : ''}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={period}
              onChange={(e) => changeFilter(setPeriod)(e.target.value)}
              aria-label="Time period"
              className="h-10 rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800"
            >
              {PERIODS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.value === 'all' ? 'All time' : `Last ${p.label}`}
                </option>
              ))}
            </select>
            <button onClick={() => load(true)} disabled={refreshing} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700">
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
        </header>

        {notice && (
          <div
            role="status"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
              notice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                : notice.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
                  : 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200'
            }`}
          >
            <span className="flex-1">{notice.text}</span>
            <button onClick={() => setNotice(null)} aria-label="Dismiss" className="opacity-60 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Tabs */}
        <nav className="flex gap-1 border-b border-slate-200 dark:border-slate-800" aria-label="Billing sections">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              aria-current={tab === t.key ? 'page' : undefined}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${tab === t.key ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400' : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}
            >
              {t.label}
              {t.count !== undefined && <span className="rounded-full bg-slate-100 px-1.5 text-xs tabular-nums dark:bg-slate-800">{t.count}</span>}
            </button>
          ))}
        </nav>

        {loading || !data ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-36 rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-72 rounded-xl" />
          </div>
        ) : (
          <div className={`space-y-6 transition-opacity ${refreshing ? 'opacity-70' : ''}`}>
            {/* -------------------------------- Overview -------------------------------- */}
            {tab === 'overview' && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Stat
                    label="Total spent"
                    value={primary ? money(primary.amount, primary.currency) : money(0, data.primaryCurrency)}
                    sub={data.summary.spent.length > 1 ? `+ ${data.summary.spent.slice(1).map((s) => money(s.amount, s.currency)).join(' · ')}` : 'Paid transactions in this period'}
                    icon={<Wallet className="h-5 w-5" />}
                    tone="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300"
                    delta={delta}
                  />
                  <Stat label="Courses owned" value={String(data.summary.coursesOwned)} sub="All time" icon={<BookOpen className="h-5 w-5" />} tone="bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300" />
                  <Stat label="Pending payments" value={String(data.summary.pending)} sub={data.summary.pending ? 'Waiting to be confirmed' : 'Nothing waiting'} icon={<Clock className="h-5 w-5" />} tone="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300" />
                  <Stat label="Failed payments" value={String(data.summary.failed)} sub={data.summary.failed ? 'You can try them again' : 'All clear'} icon={<XCircle className="h-5 w-5" />} tone="bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300" />
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                  <div className="lg:col-span-2">
                    <Card title="Spending" subtitle={`Paid amounts in ${data.primaryCurrency}`}>
                      <SpendChart series={data.series} currency={data.primaryCurrency} monthly={data.monthly} />
                    </Card>
                  </div>
                  <Card title="Upcoming billing" subtitle="Subscriptions that renew soon">
                    {data.upcoming.length === 0 ? (
                      <EmptyState icon={<CalendarClock className="h-5 w-5" />} title="Nothing scheduled" text="You have no upcoming subscription charges." />
                    ) : (
                      <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                        {data.upcoming.map((u) => (
                          <li key={u.title} className="flex items-center justify-between gap-3 px-5 py-4">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{u.title}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">Renews {fmtDate(u.nextBilling)}</p>
                            </div>
                            <p className="shrink-0 text-sm font-semibold tabular-nums">{money(u.amount, u.currency)}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                </div>

                <Card
                  title="Recent activity"
                  action={
                    <button onClick={() => setTab('transactions')} className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">
                      View all <ArrowUpRight className="h-4 w-4" />
                    </button>
                  }
                >
                  {data.recent.length === 0 ? (
                    <EmptyState icon={<Receipt className="h-5 w-5" />} title="No activity in this period" text="Try a longer time range to see older payments." />
                  ) : (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                      {data.recent.map((t) => (
                        <li key={t.id}>
                          <button onClick={() => setReceipt(t)} className="flex w-full items-center gap-4 px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800">{t.type === 'subscription' ? <CreditCard className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium">{t.title}</span>
                              <span className="block text-xs text-slate-500 dark:text-slate-400">{fmtDate(t.createdAt)}</span>
                            </span>
                            <StatusBadge status={t.status} />
                            <span className="w-24 shrink-0 text-right text-sm font-semibold tabular-nums">{money(t.amount, t.currency)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </>
            )}

            {/* ------------------------------- My courses ------------------------------- */}
            {tab === 'courses' && (
              <>
                <div className="relative max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                    placeholder="Search your courses"
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>

                {visibleCourses.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800/40">
                    <EmptyState
                      icon={<BookOpen className="h-5 w-5" />}
                      title={courseSearch ? 'No courses match your search' : 'No purchased courses yet'}
                      text={courseSearch ? 'Try a different word.' : 'Courses you buy will appear here with their receipts.'}
                      action={!courseSearch && <Link href={COURSE_ROUTE} className="inline-flex rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700">Browse courses</Link>}
                    />
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleCourses.map((c) => (
                      <article key={c.courseId} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/60">
                        <div className="relative aspect-[16/9] bg-slate-100 dark:bg-slate-700">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={c.image || '/placeholder-course.jpg'} alt="" loading="lazy" className="h-full w-full object-cover" />
                          {c.category && <span className="absolute left-3 top-3 rounded-md bg-white/90 px-2 py-1 text-xs font-medium text-slate-700 backdrop-blur dark:bg-slate-900/80 dark:text-slate-200">{c.category}</span>}
                        </div>
                        <div className="flex flex-1 flex-col gap-3 p-4">
                          <div>
                            <h3 className="line-clamp-2 font-medium">{c.title}</h3>
                            {c.instructor && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">by {c.instructor}</p>}
                          </div>
                          <div className="mt-auto space-y-3">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-slate-500 dark:text-slate-400">Bought {fmtDate(c.purchasedAt)}</span>
                              <span className="font-semibold tabular-nums">{money(c.amount, c.currency)}</span>
                            </div>
                            <div className="flex gap-2">
                              {c.available ? (
                                <Link href={`${COURSE_ROUTE}/${c.slug || c.courseId}`} className="inline-flex flex-1 items-center justify-center rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                                  Open course
                                </Link>
                              ) : (
                                <span className="inline-flex flex-1 items-center justify-center rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-500 dark:bg-slate-800">No longer available</span>
                              )}
                              <button onClick={() => setReceipt(c.transaction)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                                <Receipt className="h-4 w-4" /> Receipt
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* ------------------------------- Transactions ------------------------------ */}
            {tab === 'transactions' && (
              <>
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
                        placeholder="Search by course, instructor or reference"
                        className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900"
                      />
                    </div>
                    <select value={type} onChange={(e) => changeFilter(setType)(e.target.value as any)} aria-label="Type" className="h-11 rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm dark:border-slate-600 dark:bg-slate-900">
                      <option value="all">All types</option>
                      <option value="purchase">Courses</option>
                      <option value="subscription">Subscriptions</option>
                    </select>
                    <button onClick={exportCsv} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:hover:bg-slate-800">
                      <Download className="h-4 w-4" /> Export CSV
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {([
                      ['all', 'All', data.summary.total],
                      ['success', 'Paid', data.summary.success],
                      ['pending', 'Pending', data.summary.pending],
                      ['failed', 'Failed', data.summary.failed],
                      ['refunded', 'Refunded', data.summary.refunded ?? 0],
                    ] as const).filter(([key, , count]) => key !== 'refunded' || count > 0 || status === 'refunded').map(([key, label, count]) => (
                      <button
                        key={key}
                        onClick={() => changeFilter(setStatus)(key as any)}
                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${status === key ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'}`}
                      >
                        {label}
                        <span className={`rounded-full px-1.5 text-xs tabular-nums ${status === key ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-700'}`}>{count}</span>
                      </button>
                    ))}
                    {hasFilters && (
                      <button
                        onClick={() => {
                          setSearch('')
                          setStatus('all')
                          setType('all')
                          setPage(1)
                        }}
                        className="ml-auto text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </section>

                {data.transactions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800/40">
                    <EmptyState icon={<CreditCard className="h-5 w-5" />} title={hasFilters ? 'No transactions match these filters' : 'No transactions in this period'} text={hasFilters ? 'Try a different search or clear the filters.' : 'Try a longer time range.'} />
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/60">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[820px] text-left">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                          <tr>
                            <th className="px-5 py-3">Item</th>
                            <th className="px-3 py-3">Type</th>
                            <th className="px-3 py-3">Date</th>
                            <th className="px-3 py-3">Status</th>
                            <th className="px-3 py-3 text-right">Amount</th>
                            <th className="px-5 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                          {data.transactions.map((t) => (
                            <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800">{t.type === 'subscription' ? <CreditCard className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}</span>
                                  <div className="min-w-0">
                                    <p className="max-w-[260px] truncate text-sm font-medium">{t.title}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.subtitle ? `by ${t.subtitle} · ` : ''}{receiptNo(t.id)}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3.5 text-sm text-slate-600 dark:text-slate-300">{t.type === 'subscription' ? 'Subscription' : 'Course'}</td>
                              <td className="px-3 py-3.5 text-sm text-slate-500 dark:text-slate-400">{fmtDate(t.createdAt)}</td>
                              <td className="px-3 py-3.5">
                                <StatusBadge status={t.status} />
                              </td>
                              <td className="px-3 py-3.5 text-right text-sm font-semibold tabular-nums">
                                {money(t.amount, t.currency)}
                                {(t.paymentMethod || t.gateway) && <p className="text-xs font-normal text-slate-500 dark:text-slate-400">{t.paymentMethod || t.gateway}</p>}
                              </td>
                              <td className="px-5 py-3.5">
                                <div className="flex items-center justify-end gap-1">
                                  <button onClick={() => setReceipt(t)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">
                                    <Receipt className="h-4 w-4" /> Receipt
                                  </button>
                                  {(t.status === 'failed' || t.status === 'pending') && t.type === 'purchase' && t.courseId && (
                                    <button
                                      onClick={() => startCheckout(t.courseId!)}
                                      disabled={!!payingId}
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:bg-indigo-500/10 dark:text-indigo-300"
                                    >
                                      {payingId === t.courseId ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />}
                                      {t.status === 'pending' ? 'Complete payment' : 'Pay again'}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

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
                      <span className="px-3 tabular-nums">
                        {pagination.page} / {pagination.totalPages}
                      </span>
                      <button disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} aria-label="Next page" className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-slate-700">
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </footer>
                )}
              </>
            )}

            {error && data && <p className="text-center text-sm text-rose-600 dark:text-rose-400">{error.message}</p>}
          </div>
        )}
      </div>

      {receipt && data && <ReceiptModal tx={receipt} student={data.student} onClose={() => setReceipt(null)} />}
    </div>
  )
}

