'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Download,
  GraduationCap,
  Info,
  Pencil,
  RefreshCw,
  Star,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react'

/* -------------------------------------------------------------------------- */
/*  Config                                                                    */
/* -------------------------------------------------------------------------- */

const API = '/api/admin/dashboard'
const CURRENCY = 'USD' // change to your store currency, e.g. 'NGN'
const ROUTES = { courses: '/admin/courses', users: '/admin/users' } // adjust to your admin routes

const RANGES = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: '12m', label: '12 months' },
]

const STATUS_HEX: Record<string, string> = {
  Draft: '#94a3b8',
  Pending: '#f59e0b',
  Edited: '#0ea5e9',
  Approved: '#10b981',
  Published: '#6366f1',
  Rejected: '#f43f5e',
}
const STATUS_BADGE: Record<string, string> = {
  Draft: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  Pending: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30',
  Edited: 'bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/30',
  Approved: 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30',
  Published: 'bg-indigo-50 text-indigo-800 ring-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/30',
  Rejected: 'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30',
}

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

interface Delta {
  current: number
  previous: number
  pct: number | null
}
interface Dashboard {
  range: string
  days: number
  monthly: boolean
  generatedAt: string
  totals: {
    users: number
    instructors: number
    courses: number
    published: number
    awaitingReview: number
    oldestWaitingDays: number
    enrolled: number
    estRevenue: number
    avgRating: number | null
  }
  deltas: { users: Delta; courses: Delta }
  series: { key: string; users: number; courses: number }[]
  statusBreakdown: { status: string; count: number }[]
  categories: { name: string; count: number }[]
  roles: { role: string; count: number }[]
  queue: { _id: string; title: string; image?: string; category?: string; status: string; instructor: string; waitingDays: number }[]
  topCourses: { _id: string; title: string; image?: string; category?: string; price: number; rating: number; enrolled: number; instructor: string }[]
  topInstructors: { _id: string; name: string; email?: string; avatar?: string; courses: number; published: number; enrolled: number }[]
  activity: { id: string; type: string; at: string; title?: string; who: string; detail?: string }[]
  alerts: { id: string; level: 'critical' | 'warning' | 'info'; message: string }[]
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

async function api<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal, cache: 'no-store' })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`)
  return data as T
}

const cld = (url?: string, w = 80, h = 80) =>
  url && url.includes('res.cloudinary.com') && url.includes('/upload/')
    ? url.replace('/upload/', `/upload/c_fill,w_${w},h_${h},q_auto,f_auto/`)
    : url || '/placeholder-course.jpg'

const nf = new Intl.NumberFormat()
const money = (n: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(n)
const compact = (n: number) => new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(n)

const initials = (name?: string) =>
  (name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

const timeAgo = (iso: string) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return d < 30 ? `${d}d ago` : new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

const bucketLabel = (key: string, monthly: boolean) =>
  monthly
    ? new Date(`${key}-01T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', year: '2-digit', timeZone: 'UTC' })
    : new Date(`${key}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

const Skeleton = ({ className = '' }: { className?: string }) => (
  <div className={`animate-pulse rounded-md bg-slate-200/70 dark:bg-slate-700/60 ${className}`} />
)

const Card = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/60 ${className}`}>{children}</section>
)

const CardHeader = ({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-700/60">
    <div>
      <h2 className="text-base font-semibold">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </div>
    {action}
  </div>
)

const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">{children}</p>
)

const Avatar = ({ name, src }: { name?: string; src?: string }) =>
  src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={cld(src, 64, 64)} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
      {initials(name)}
    </span>
  )

const StatusPill = ({ status }: { status: string }) => (
  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_BADGE[status] || STATUS_BADGE.Draft}`}>{status}</span>
)

function DeltaBadge({ delta, days }: { delta: Delta; days: number }) {
  const label = `vs previous ${days >= 365 ? '12 months' : `${days} days`}`
  if (delta.pct === null)
    return (
      <span className="text-xs text-slate-500 dark:text-slate-400" title={label}>
        New in this period
      </span>
    )
  if (delta.pct === 0)
    return (
      <span className="text-xs text-slate-500 dark:text-slate-400" title={label}>
        No change
      </span>
    )
  const up = delta.pct > 0
  return (
    <span
      title={label}
      className={`inline-flex items-center gap-0.5 text-xs font-medium ${up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}
    >
      {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
      {Math.abs(delta.pct)}%
    </span>
  )
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
      {label && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          {p.name ?? p.dataKey}: <b className="tabular-nums">{nf.format(p.value)}</b>
        </p>
      ))}
    </div>
  )
}

function Kpi({
  label,
  value,
  sub,
  icon,
  tone,
  delta,
  days,
  spark,
  sparkColor,
  href,
}: {
  label: string
  value: string
  sub?: string
  icon: React.ReactNode
  tone: string
  delta?: Delta
  days: number
  spark?: { key: string; v: number }[]
  sparkColor?: string
  href?: string
}) {
  const body = (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-slate-600">
      <div className="flex items-start justify-between">
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>{icon}</span>
        {delta && <DeltaBadge delta={delta} days={days} />}
      </div>
      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
      {spark && (
        <div className="-mx-1 mt-3 h-9">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={spark}>
              <Area type="monotone" dataKey="v" stroke={sparkColor} fill={sparkColor} fillOpacity={0.12} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  )
}

const ACTIVITY_ICON: Record<string, { icon: React.ReactNode; tone: string }> = {
  course_created: { icon: <BookOpen className="h-4 w-4" />, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300' },
  course_edited: { icon: <Pencil className="h-4 w-4" />, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300' },
  course_reviewed: { icon: <CheckCircle2 className="h-4 w-4" />, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300' },
  user_joined: { icon: <UserPlus className="h-4 w-4" />, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300' },
}

const activityText = (a: Dashboard['activity'][number]) => {
  switch (a.type) {
    case 'course_created':
      return (
        <>
          <b>{a.who}</b> created “{a.title}”
        </>
      )
    case 'course_edited':
      return (
        <>
          <b>{a.who}</b> edited “{a.title}”
        </>
      )
    case 'course_reviewed':
      return (
        <>
          {a.who} set “{a.title}” to <b>{a.detail}</b>
        </>
      )
    default:
      return (
        <>
          <b>{a.who}</b> joined{a.detail ? ` as ${a.detail}` : ''}
        </>
      )
  }
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function AdminDashboard() {
  const [range, setRange] = useState('30d')
  const [data, setData] = useState<Dashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [metric, setMetric] = useState<'users' | 'courses'>('users')
  const abortRef = useRef<AbortController | null>(null)

  const load = useCallback(
    async (silent = false) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      silent ? setRefreshing(true) : setLoading(true)
      try {
        const res = await api<Dashboard>(`${API}?range=${range}`, controller.signal)
        if (!res?.totals) throw new Error(`Unexpected response from ${API}`)
        setData(res)
        setError(null)
      } catch (e: any) {
        if (e?.name === 'AbortError') return
        setError(e?.message || 'Failed to load the dashboard')
      } finally {
        if (abortRef.current === controller) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [range]
  )

  useEffect(() => {
    load()
    return () => abortRef.current?.abort()
  }, [load])

  // refresh quietly every 2 minutes while the tab is open
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === 'visible' && load(true), 120_000)
    return () => clearInterval(t)
  }, [load])

  const chartData = useMemo(
    () => (data ? data.series.map((p) => ({ ...p, label: bucketLabel(p.key, data.monthly) })) : []),
    [data]
  )
  const statusData = useMemo(() => data?.statusBreakdown.filter((s) => s.count > 0) ?? [], [data])
  const statusTotal = statusData.reduce((n, s) => n + s.count, 0)

  const exportSnapshot = () => {
    if (!data) return
    const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const rows: unknown[][] = [
      ['Section', 'Item', 'Value'],
      ['Totals', 'Users', data.totals.users],
      ['Totals', 'Instructors', data.totals.instructors],
      ['Totals', 'Courses', data.totals.courses],
      ['Totals', 'Published courses', data.totals.published],
      ['Totals', 'Awaiting review', data.totals.awaitingReview],
      ['Totals', 'Enrollments', data.totals.enrolled],
      ['Totals', 'Estimated revenue (price x enrolled)', data.totals.estRevenue],
      ...data.statusBreakdown.map((s) => ['Status', s.status, s.count]),
      ...data.categories.map((c) => ['Category', c.name, c.count]),
      ...data.topCourses.map((c) => ['Top course', c.title, c.enrolled]),
      ...data.topInstructors.map((i) => ['Top instructor', i.name, i.enrolled]),
    ]
    const blob = new Blob([rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dashboard-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  /* -------------------------------- error -------------------------------- */
  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="max-w-sm text-center">
          <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-rose-500" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Couldn’t load the dashboard</h2>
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

  const days = data?.days ?? 30
  const alertStyle = {
    critical: 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200',
    warning: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
    info: 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200',
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:p-8">
      <div className="mx-auto max-w-[1400px] space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Live platform data{data ? ` · updated ${timeAgo(data.generatedAt)}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800" role="group" aria-label="Time range">
              {RANGES.map((r) => (
                <button
                  key={r.value}
                  onClick={() => setRange(r.value)}
                  aria-pressed={range === r.value}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    range === r.value ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => load(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              onClick={exportSnapshot}
              disabled={!data}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>
        </header>

        {loading || !data ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-44 rounded-xl" />
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
              <Skeleton className="h-96 rounded-xl lg:col-span-2" />
              <Skeleton className="h-96 rounded-xl" />
            </div>
          </>
        ) : (
          <div className={`space-y-6 transition-opacity ${refreshing ? 'opacity-70' : ''}`}>
            {/* Needs attention */}
            {data.alerts.length > 0 && (
              <div className="grid gap-2 lg:grid-cols-2">
                {data.alerts.map((a) => (
                  <Link
                    key={a.id}
                    href={ROUTES.courses}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition hover:brightness-95 ${alertStyle[a.level]}`}
                  >
                    {a.level === 'info' ? <Info className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
                    <span className="flex-1 font-medium">{a.message}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
                  </Link>
                ))}
              </div>
            )}

            {/* KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <Kpi
                label="Users"
                value={nf.format(data.totals.users)}
                sub={`${nf.format(data.deltas.users.current)} joined in this period`}
                icon={<Users className="h-5 w-5" />}
                tone="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300"
                delta={data.deltas.users}
                days={days}
                spark={data.series.map((p) => ({ key: p.key, v: p.users }))}
                sparkColor="#6366f1"
                href={ROUTES.users}
              />
              <Kpi
                label="Instructors"
                value={nf.format(data.totals.instructors)}
                sub={data.totals.avgRating ? `${data.totals.avgRating.toFixed(1)} average course rating` : 'No ratings yet'}
                icon={<GraduationCap className="h-5 w-5" />}
                tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300"
                days={days}
              />
              <Kpi
                label="Courses"
                value={nf.format(data.totals.courses)}
                sub={`${nf.format(data.totals.published)} published`}
                icon={<BookOpen className="h-5 w-5" />}
                tone="bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300"
                delta={data.deltas.courses}
                days={days}
                spark={data.series.map((p) => ({ key: p.key, v: p.courses }))}
                sparkColor="#0ea5e9"
                href={ROUTES.courses}
              />
              <Kpi
                label="Enrollments"
                value={compact(data.totals.enrolled)}
                sub={`≈ ${money(data.totals.estRevenue)} est. revenue from published courses`}
                icon={<UserCheck className="h-5 w-5" />}
                tone="bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300"
                days={days}
              />
              <Kpi
                label="Awaiting review"
                value={nf.format(data.totals.awaitingReview)}
                sub={data.totals.awaitingReview ? `Oldest has waited ${data.totals.oldestWaitingDays} day${data.totals.oldestWaitingDays === 1 ? '' : 's'}` : 'Nothing in the queue'}
                icon={<ClipboardCheck className="h-5 w-5" />}
                tone="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300"
                days={days}
                href={ROUTES.courses}
              />
            </div>

            {/* Trend + status */}
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader
                  title="Growth"
                  subtitle={metric === 'users' ? 'New user sign-ups' : 'New courses created by instructors'}
                  action={
                    <div className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-600" role="group" aria-label="Metric">
                      {(['users', 'courses'] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => setMetric(m)}
                          aria-pressed={metric === m}
                          className={`rounded-md px-3 py-1 text-sm font-medium ${
                            metric === m ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {m === 'users' ? 'Users' : 'Courses'}
                        </button>
                      ))}
                    </div>
                  }
                />
                <div className="h-80 p-4 text-slate-400">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ left: -16, right: 8, top: 8 }}>
                      <defs>
                        <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={metric === 'users' ? '#6366f1' : '#0ea5e9'} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={metric === 'users' ? '#6366f1' : '#0ea5e9'} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="currentColor" strokeOpacity={0.15} vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: 'currentColor', fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={24} />
                      <YAxis tick={{ fill: 'currentColor', fontSize: 12 }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Area
                        type="monotone"
                        dataKey={metric}
                        name={metric === 'users' ? 'New users' : 'New courses'}
                        stroke={metric === 'users' ? '#6366f1' : '#0ea5e9'}
                        strokeWidth={2}
                        fill="url(#growthFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card>
                <CardHeader title="Courses by status" subtitle={`${nf.format(statusTotal)} courses in total`} />
                {statusTotal === 0 ? (
                  <Empty>No courses yet.</Empty>
                ) : (
                  <div className="p-5">
                    <div className="relative mx-auto h-48 w-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={statusData} dataKey="count" nameKey="status" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="none">
                            {statusData.map((s) => (
                              <Cell key={s.status} fill={STATUS_HEX[s.status]} />
                            ))}
                          </Pie>
                          <Tooltip content={<ChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-semibold tabular-nums">{nf.format(statusTotal)}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">courses</span>
                      </div>
                    </div>
                    <ul className="mt-5 space-y-2">
                      {data.statusBreakdown.map((s) => (
                        <li key={s.status} className="flex items-center gap-2.5 text-sm">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_HEX[s.status] }} />
                          <span className="flex-1 text-slate-600 dark:text-slate-300">{s.status}</span>
                          <span className="font-medium tabular-nums">{nf.format(s.count)}</span>
                          <span className="w-10 text-right text-xs tabular-nums text-slate-400">{statusTotal ? Math.round((s.count / statusTotal) * 100) : 0}%</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>
            </div>

            {/* Review queue + activity */}
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader
                  title="Review queue"
                  subtitle="Courses waiting on you, longest wait first"
                  action={
                    <Link href={ROUTES.courses} className="text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">
                      Open courses
                    </Link>
                  }
                />
                {data.queue.length === 0 ? (
                  <Empty>You’re all caught up. Nothing is waiting for review.</Empty>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {data.queue.map((c) => (
                      <li key={c._id}>
                        <Link href={ROUTES.courses} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={cld(c.image)} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-slate-100 object-cover dark:bg-slate-700" loading="lazy" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{c.title}</p>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {c.instructor}
                              {c.category ? ` · ${c.category}` : ''}
                            </p>
                          </div>
                          <StatusPill status={c.status} />
                          <span className={`w-20 shrink-0 text-right text-xs tabular-nums ${c.waitingDays >= 7 ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
                            {c.waitingDays === 0 ? 'Today' : `${c.waitingDays}d waiting`}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card>
                <CardHeader title="Recent activity" />
                {data.activity.length === 0 ? (
                  <Empty>No activity yet.</Empty>
                ) : (
                  <ul className="max-h-[26rem] space-y-1 overflow-y-auto p-3">
                    {data.activity.map((a) => {
                      const meta = ACTIVITY_ICON[a.type] || ACTIVITY_ICON.course_created
                      return (
                        <li key={a.id} className="flex items-start gap-3 rounded-lg p-2">
                          <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.tone}`}>{meta.icon}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm leading-snug text-slate-700 dark:text-slate-300">{activityText(a)}</p>
                            <p className="mt-0.5 text-xs text-slate-400">{timeAgo(a.at)}</p>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Card>
            </div>

            {/* Top courses + top instructors */}
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader title="Top published courses" subtitle="Ranked by enrollments" />
                {data.topCourses.length === 0 ? (
                  <Empty>No published courses yet.</Empty>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <thead className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        <tr>
                          <th className="px-5 py-3">Course</th>
                          <th className="px-3 py-3">Rating</th>
                          <th className="px-3 py-3">Price</th>
                          <th className="px-3 py-3 text-right">Enrolled</th>
                          <th className="px-5 py-3 text-right">Est. revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                        {data.topCourses.map((c, i) => (
                          <tr key={c._id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-3">
                                <span className="w-4 text-xs tabular-nums text-slate-400">{i + 1}</span>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={cld(c.image)} alt="" className="h-10 w-10 shrink-0 rounded-lg bg-slate-100 object-cover dark:bg-slate-700" loading="lazy" />
                                <div className="min-w-0">
                                  <p className="max-w-[260px] truncate font-medium">{c.title}</p>
                                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{c.instructor}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              {c.rating > 0 ? (
                                <span className="inline-flex items-center gap-1">
                                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                  <span className="tabular-nums">{c.rating.toFixed(1)}</span>
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="px-3 py-3 tabular-nums">{c.price ? money(c.price) : 'Free'}</td>
                            <td className="px-3 py-3 text-right font-medium tabular-nums">{nf.format(c.enrolled)}</td>
                            <td className="px-5 py-3 text-right tabular-nums text-slate-600 dark:text-slate-300">{money(c.price * c.enrolled)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              <Card>
                <CardHeader title="Top instructors" subtitle="By total enrollments" />
                {data.topInstructors.length === 0 ? (
                  <Empty>No instructors yet.</Empty>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {data.topInstructors.map((i, idx) => (
                      <li key={i._id} className="flex items-center gap-3 px-5 py-3">
                        <span className="w-4 text-xs tabular-nums text-slate-400">{idx + 1}</span>
                        <Avatar name={i.name} src={i.avatar} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{i.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {i.courses} course{i.courses === 1 ? '' : 's'} · {i.published} published
                          </p>
                        </div>
                        <span className="text-sm font-medium tabular-nums">{compact(i.enrolled)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            {/* Categories + roles */}
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader title="Courses by category" />
                {data.categories.length === 0 ? (
                  <Empty>No categories yet.</Empty>
                ) : (
                  <div className="p-4 text-slate-400" style={{ height: Math.max(220, data.categories.length * 44 + 32) }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.categories} layout="vertical" margin={{ left: 8, right: 24 }}>
                        <CartesianGrid stroke="currentColor" strokeOpacity={0.15} horizontal={false} />
                        <XAxis type="number" tick={{ fill: 'currentColor', fontSize: 12 }} tickLine={false} axisLine={false} allowDecimals={false} />
                        <YAxis type="category" dataKey="name" width={120} tick={{ fill: 'currentColor', fontSize: 12 }} tickLine={false} axisLine={false} />
                        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'currentColor', fillOpacity: 0.06 }} />
                        <Bar dataKey="count" name="Courses" fill="#6366f1" radius={[0, 6, 6, 0]} barSize={18} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>

              <Card>
                <CardHeader title="Users by role" subtitle={`${nf.format(data.totals.users)} accounts`} />
                {data.roles.length === 0 ? (
                  <Empty>No users yet.</Empty>
                ) : (
                  <ul className="space-y-4 p-5">
                    {data.roles.map((r) => {
                      const share = data.totals.users ? (r.count / data.totals.users) * 100 : 0
                      return (
                        <li key={r.role}>
                          <div className="mb-1.5 flex items-center justify-between text-sm">
                            <span className="capitalize text-slate-700 dark:text-slate-300">{r.role}</span>
                            <span className="tabular-nums text-slate-500 dark:text-slate-400">
                              {nf.format(r.count)} · {Math.round(share)}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                            <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.max(2, share)}%` }} />
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Card>
            </div>

            <p className="pb-2 text-center text-xs text-slate-400">
              Revenue is an estimate (course price × enrolled students on published courses), not recorded payments. Times use UTC day boundaries.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

