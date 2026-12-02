'use client'

import { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  GraduationCap,
  Inbox,
  Loader2,
  Search,
  Send,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  MESSAGE_MAX,
  TITLE_MAX,
  type Audience,
  type IAdminNotification,
  type INotificationHistory,
  type ISendNotificationInput,
  type ISystemUser,
  type Priority,
} from '@/types/Notification'

/* -------------------------------------------------------------------------- */
/*  Constants and helpers                                                     */
/* -------------------------------------------------------------------------- */

const PAGE_SIZE = 10

// Full class names on purpose: Tailwind drops classes built with string templates.
const PRIORITY_META: Record<Priority, { label: string; badge: string }> = {
  low: { label: 'Low', badge: 'bg-[var(--nc-p-low-bg)] text-[color:var(--nc-p-low-fg)] ring-[color:var(--nc-p-low-ring)]' },
  normal: { label: 'Normal', badge: 'bg-[var(--nc-p-normal-bg)] text-[color:var(--nc-p-normal-fg)] ring-[color:var(--nc-p-normal-ring)]' },
  high: { label: 'High', badge: 'bg-[var(--nc-p-high-bg)] text-[color:var(--nc-p-high-fg)] ring-[color:var(--nc-p-high-ring)]' },
  urgent: { label: 'Urgent', badge: 'bg-[var(--nc-p-urgent-bg)] text-[color:var(--nc-p-urgent-fg)] ring-[color:var(--nc-p-urgent-ring)]' },
}

const AUDIENCE_META: Record<Audience, { label: string; icon: LucideIcon }> = {
  students: { label: 'Students', icon: GraduationCap },
  instructors: { label: 'Instructors', icon: Users },
  all: { label: 'Everyone', icon: Bell },
  individual: { label: 'Specific people', icon: User },
}

const inputCls =
  'h-10 w-full rounded-lg border border-[color:var(--nc-border-strong)] bg-[var(--nc-surface)] px-3 text-sm text-[color:var(--nc-fg)] placeholder:text-[color:var(--nc-fg-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--nc-ring)] disabled:opacity-60'

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

const pluralize = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data as T
}

function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

/* -------------------------------------------------------------------------- */
/*  Small building blocks                                                     */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/*  Theme: scoped to this page, so it never depends on global tokens          */
/*  Light by default; dark follows `.dark` / next-themes, or the OS if the    */
/*  app has no theme switcher. Violet accent matches the course pages.        */
/* -------------------------------------------------------------------------- */

const LIGHT: Record<string, string> = {
  'color-scheme': 'light',
  '--nc-fg': '#0F172A',
  '--nc-fg-muted': '#64748B',
  '--nc-card': '#FFFFFF',
  '--nc-surface': '#F8FAFC',
  '--nc-muted': '#EEF1F6',
  '--nc-muted-soft': '#F4F6FA',
  '--nc-border': '#E2E8F0',
  '--nc-border-strong': '#CBD5E1',
  '--nc-accent': '#6A47F5',
  '--nc-accent-hover': '#5B38E6',
  '--nc-accent-text': '#5B38E6',
  '--nc-accent-soft': 'rgba(106,71,245,0.10)',
  '--nc-accent-soft-hover': 'rgba(106,71,245,0.18)',
  '--nc-ring': '#8B6DFF',
  '--nc-danger': '#DC2626',
  '--nc-danger-hover': '#B91C1C',
  '--nc-p-low-bg': 'rgba(100,116,139,0.12)',
  '--nc-p-low-fg': '#475569',
  '--nc-p-low-ring': 'rgba(100,116,139,0.30)',
  '--nc-p-normal-bg': 'rgba(59,130,246,0.12)',
  '--nc-p-normal-fg': '#1D4ED8',
  '--nc-p-normal-ring': 'rgba(59,130,246,0.30)',
  '--nc-p-high-bg': 'rgba(245,158,11,0.14)',
  '--nc-p-high-fg': '#B45309',
  '--nc-p-high-ring': 'rgba(245,158,11,0.35)',
  '--nc-p-urgent-bg': 'rgba(239,68,68,0.12)',
  '--nc-p-urgent-fg': '#B91C1C',
  '--nc-p-urgent-ring': 'rgba(239,68,68,0.30)',
}

const DARK: Record<string, string> = {
  'color-scheme': 'dark',
  '--nc-fg': '#F2F4FF',
  '--nc-fg-muted': '#9AA6D6',
  '--nc-card': '#10172F',
  '--nc-surface': '#0B1020',
  '--nc-muted': '#1A2347',
  '--nc-muted-soft': '#141C3D',
  '--nc-border': '#243056',
  '--nc-border-strong': '#2F3D6E',
  '--nc-accent': '#6A47F5',
  '--nc-accent-hover': '#7C5CFF',
  '--nc-accent-text': '#B8A8FF',
  '--nc-accent-soft': 'rgba(139,109,255,0.16)',
  '--nc-accent-soft-hover': 'rgba(139,109,255,0.26)',
  '--nc-ring': '#8B6DFF',
  '--nc-danger': '#EF4444',
  '--nc-danger-hover': '#DC2626',
  '--nc-p-low-bg': 'rgba(148,163,184,0.14)',
  '--nc-p-low-fg': '#CBD5E1',
  '--nc-p-low-ring': 'rgba(148,163,184,0.30)',
  '--nc-p-normal-bg': 'rgba(59,130,246,0.16)',
  '--nc-p-normal-fg': '#93C5FD',
  '--nc-p-normal-ring': 'rgba(59,130,246,0.35)',
  '--nc-p-high-bg': 'rgba(245,158,11,0.16)',
  '--nc-p-high-fg': '#FCD34D',
  '--nc-p-high-ring': 'rgba(245,158,11,0.35)',
  '--nc-p-urgent-bg': 'rgba(239,68,68,0.16)',
  '--nc-p-urgent-fg': '#FCA5A5',
  '--nc-p-urgent-ring': 'rgba(239,68,68,0.35)',
}

const toCss = (vars: Record<string, string>) =>
  Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';')

const THEME_CSS =
  `.nc-root{${toCss(LIGHT)}}` +
  `.dark .nc-root,[data-theme="dark"] .nc-root{${toCss(DARK)}}` +
  `@media (prefers-color-scheme: dark){html:not(.light):not(.dark):not([data-theme]) .nc-root{${toCss(DARK)}}}` +
  `:where(.nc-root) *{border-color:var(--nc-border)}`

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'outline' | 'ghost' | 'destructive'
  size?: 'default' | 'sm' | 'lg' | 'icon'
}

const BTN_VARIANTS = {
  default: 'bg-[var(--nc-accent)] text-white shadow-sm hover:bg-[var(--nc-accent-hover)]',
  outline:
    'border border-[color:var(--nc-border-strong)] bg-transparent text-[color:var(--nc-fg)] hover:bg-[var(--nc-muted)]',
  ghost: 'text-[color:var(--nc-fg-muted)] hover:bg-[var(--nc-muted)] hover:text-[color:var(--nc-fg)]',
  destructive: 'bg-[var(--nc-danger)] text-white hover:bg-[var(--nc-danger-hover)]',
} as const

const BTN_SIZES = {
  default: 'h-10 px-4',
  sm: 'h-9 px-3',
  lg: 'h-11 px-6',
  icon: 'h-9 w-9',
} as const

const Btn = forwardRef<HTMLButtonElement, BtnProps>(function Btn(
  { variant = 'default', size = 'default', className, type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      {...props}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--nc-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--nc-card)] disabled:pointer-events-none disabled:opacity-50',
        BTN_VARIANTS[variant],
        BTN_SIZES[size],
        className
      )}
    />
  )
})

function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-md bg-[var(--nc-muted)]', className)} />
}

function PriorityBadge({ priority }: { priority: Priority }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.normal
  return (
    <span className={cn('inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset', meta.badge)}>
      {meta.label}
    </span>
  )
}

function AudienceBadge({ audience }: { audience: Audience }) {
  const meta = AUDIENCE_META[audience] ?? AUDIENCE_META.all
  const Icon = meta.icon
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--nc-muted)] px-2 py-1 text-xs font-medium text-[color:var(--nc-fg-muted)]">
      <Icon aria-hidden className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  )
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-sm font-medium text-[color:var(--nc-fg)]">
          {label}
        </label>
        {hint && <span className="text-xs text-[color:var(--nc-fg-muted)]">{hint}</span>}
      </div>
      {children}
    </div>
  )
}

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  cols,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; icon?: LucideIcon }[]
  cols: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('grid gap-2', cols)}>
      {options.map(({ value: v, label: text, icon: Icon }) => {
        const active = v === value
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(v)}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg border border-[color:var(--nc-border)] px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--nc-ring)]',
              active
                ? 'border-[color:var(--nc-accent)] bg-[var(--nc-accent-soft)] text-[color:var(--nc-fg)]'
                : 'border-[color:var(--nc-border-strong)] bg-[var(--nc-surface)] text-[color:var(--nc-fg-muted)] hover:bg-[var(--nc-muted)] hover:text-[color:var(--nc-fg)]'
            )}
          >
            {Icon && <Icon aria-hidden className="h-4 w-4" />}
            {text}
          </button>
        )
      })}
    </div>
  )
}

function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  destructive?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, busy, onCancel])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        className="w-full max-w-md rounded-xl border border-[color:var(--nc-border)] bg-[var(--nc-card)] p-6 shadow-xl"
      >
        <h2 id="confirm-title" className="text-lg font-semibold text-[color:var(--nc-fg)]">
          {title}
        </h2>
        <p id="confirm-desc" className="mt-2 text-sm leading-relaxed text-[color:var(--nc-fg-muted)]">
          {description}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Btn ref={cancelRef} type="button" variant="outline" onClick={onCancel} disabled={busy}>
            Cancel
          </Btn>
          <Btn type="button" variant={destructive ? 'destructive' : 'default'} onClick={onConfirm} disabled={busy}>
            {busy && <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />}
            {confirmLabel}
          </Btn>
        </div>
      </div>
    </div>
  )
}

function Preview({
  title,
  message,
  priority,
  audienceLabel,
}: {
  title: string
  message: string
  priority: Priority
  audienceLabel: string
}) {
  const empty = !title.trim() && !message.trim()
  return (
    <div className="rounded-xl border border-[color:var(--nc-border)] bg-[var(--nc-card)] p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-[color:var(--nc-fg-muted)]">Preview</p>
      <div className="mt-4 flex gap-3 rounded-lg border border-[color:var(--nc-border)] bg-[var(--nc-surface)] p-4">
        <span aria-hidden className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--nc-accent-soft)] text-[color:var(--nc-accent-text)]">
          <Bell className="h-4 w-4" />
        </span>
        {empty ? (
          <p className="text-sm text-[color:var(--nc-fg-muted)]">Your notification will appear here as you type.</p>
        ) : (
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <PriorityBadge priority={priority} />
              <span className="text-xs text-[color:var(--nc-fg-muted)]">Just now</span>
            </div>
            <p className="mt-2 break-words text-sm font-semibold text-[color:var(--nc-fg)]">{title || 'Untitled'}</p>
            <p className="mt-1 line-clamp-4 whitespace-pre-line break-words text-sm text-[color:var(--nc-fg-muted)]">
              {message || 'No message yet'}
            </p>
          </div>
        )}
      </div>
      <p className="mt-4 text-sm text-[color:var(--nc-fg-muted)]">
        Sending to <span className="font-medium text-[color:var(--nc-fg)]">{audienceLabel}</span>
      </p>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Compose                                                                   */
/* -------------------------------------------------------------------------- */

function ComposeTab({ onSent, onViewHistory }: { onSent: () => void; onViewHistory: () => void }) {
  const [audience, setAudience] = useState<Audience>('students')
  const [userType, setUserType] = useState<'student' | 'instructor'>('student')
  const [priority, setPriority] = useState<Priority>('normal')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')

  const [selected, setSelected] = useState<ISystemUser[]>([])
  const [userQuery, setUserQuery] = useState('')
  const debouncedQuery = useDebounced(userQuery)
  const [users, setUsers] = useState<ISystemUser[]>([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [usersError, setUsersError] = useState(false)
  const [usersAttempt, setUsersAttempt] = useState(0)

  const [broadcastCount, setBroadcastCount] = useState<number | null>(null)
  const [sending, setSending] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const selectedIds = useMemo(() => new Set(selected.map((u) => u.id)), [selected])

  // People picker (only for "Specific people").
  useEffect(() => {
    if (audience !== 'individual') return
    const controller = new AbortController()
    setUsersLoading(true)
    setUsersError(false)

    api<{ users: ISystemUser[] }>(
      `/api/admin/users?role=${userType}&q=${encodeURIComponent(debouncedQuery)}&limit=50`,
      { signal: controller.signal }
    )
      .then((data) => setUsers(data.users))
      .catch((err) => {
        if (err.name !== 'AbortError') setUsersError(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setUsersLoading(false)
      })

    return () => controller.abort()
  }, [audience, userType, debouncedQuery, usersAttempt])

  // Audience size for broadcasts.
  useEffect(() => {
    if (audience === 'individual') return
    const controller = new AbortController()
    setBroadcastCount(null)
    const role = audience === 'students' ? '&role=student' : audience === 'instructors' ? '&role=instructor' : ''

    api<{ total: number }>(`/api/admin/users?limit=1${role}`, { signal: controller.signal })
      .then((data) => setBroadcastCount(typeof data.total === 'number' ? data.total : null))
      .catch(() => {})

    return () => controller.abort()
  }, [audience])

  const recipientCount = audience === 'individual' ? selected.length : broadcastCount
  const audienceLabel =
    audience === 'individual'
      ? selected.length
        ? pluralize(selected.length, 'selected person', 'selected people')
        : 'no one yet'
      : `${AUDIENCE_META[audience].label.toLowerCase()}${typeof broadcastCount === 'number' ? ` (${broadcastCount.toLocaleString()})` : ''}`

  const canSend =
    !!title.trim() && !!message.trim() && !sending && (audience !== 'individual' || selected.length > 0) && recipientCount !== 0

  const changeUserType = (next: 'student' | 'instructor') => {
    setUserType(next)
    setSelected([]) // a different role means a different list
    setUserQuery('')
  }

  const toggleUser = (u: ISystemUser) =>
    setSelected((prev) => (prev.some((s) => s.id === u.id) ? prev.filter((s) => s.id !== u.id) : [...prev, u]))

  const allVisibleSelected = users.length > 0 && users.every((u) => selectedIds.has(u.id))
  const toggleAllVisible = () =>
    setSelected((prev) =>
      allVisibleSelected
        ? prev.filter((s) => !users.some((u) => u.id === s.id))
        : [...prev, ...users.filter((u) => !selectedIds.has(u.id))]
    )

  const send = async () => {
    setSending(true)
    try {
      const payload: ISendNotificationInput = {
        title: title.trim(),
        message: message.trim(),
        priority,
        audience,
        ...(audience === 'individual' && { userType, userIds: selected.map((u) => u.id) }),
      }
      const res = await api<{ recipients: number }>('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      toast.success(`Sent to ${pluralize(res.recipients, 'recipient')}`, {
        action: { label: 'View history', onClick: onViewHistory },
      })
      setTitle('')
      setMessage('')
      setPriority('normal')
      setSelected([])
      onSent()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send notification')
    } finally {
      setSending(false)
      setConfirmOpen(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSend) return
    // One person: send straight away. Anyone else: ask first, since it cannot be unsent.
    if ((recipientCount ?? 0) > 1) setConfirmOpen(true)
    else void send()
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <form onSubmit={handleSubmit} className="space-y-8 rounded-xl border border-[color:var(--nc-border)] bg-[var(--nc-card)] p-6 sm:p-8">
        <Field label="Audience">
          <Segmented
            label="Audience"
            value={audience}
            onChange={setAudience}
            cols="grid-cols-2 sm:grid-cols-4"
            options={(Object.keys(AUDIENCE_META) as Audience[]).map((a) => ({
              value: a,
              label: AUDIENCE_META[a].label,
              icon: AUDIENCE_META[a].icon,
            }))}
          />
        </Field>

        {audience === 'individual' && (
          <div className="space-y-4 rounded-lg border border-[color:var(--nc-border)] bg-[var(--nc-surface)] p-4">
            <Segmented
              label="User type"
              value={userType}
              onChange={changeUserType}
              cols="grid-cols-2"
              options={[
                { value: 'student', label: 'Students', icon: GraduationCap },
                { value: 'instructor', label: 'Instructors', icon: Users },
              ]}
            />

            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--nc-fg-muted)]" />
              <input
                type="search"
                aria-label="Search people"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Search by name or email"
                className={cn(inputCls, 'pl-9')}
              />
            </div>

            {selected.length > 0 && (
              <ul aria-label="Selected people" className="flex flex-wrap gap-2">
                {selected.slice(0, 8).map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => toggleUser(u)}
                      aria-label={`Remove ${u.name || u.email}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nc-accent-soft)] py-1 pl-3 pr-2 text-xs font-medium text-[color:var(--nc-fg)] hover:bg-[var(--nc-accent-soft-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--nc-ring)]"
                    >
                      {u.name || u.email}
                      <X aria-hidden className="h-3 w-3" />
                    </button>
                  </li>
                ))}
                {selected.length > 8 && (
                  <li className="px-1 py-1 text-xs text-[color:var(--nc-fg-muted)]">+{selected.length - 8} more</li>
                )}
              </ul>
            )}

            <div className="overflow-hidden rounded-lg border border-[color:var(--nc-border)]">
              <div className="flex items-center justify-between border-b border-[color:var(--nc-border)] bg-[var(--nc-muted-soft)] px-3 py-2 text-xs text-[color:var(--nc-fg-muted)]">
                <span>{pluralize(selected.length, 'person', 'people')} selected</span>
                <div className="flex gap-3">
                  {users.length > 0 && (
                    <button type="button" onClick={toggleAllVisible} className="font-medium text-[color:var(--nc-accent-text)] hover:underline">
                      {allVisibleSelected ? 'Deselect shown' : 'Select shown'}
                    </button>
                  )}
                  {selected.length > 0 && (
                    <button type="button" onClick={() => setSelected([])} className="font-medium text-[color:var(--nc-accent-text)] hover:underline">
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto" aria-busy={usersLoading}>
                {usersLoading ? (
                  <div className="space-y-2 p-3">
                    {[0, 1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : usersError ? (
                  <div role="alert" className="p-6 text-center text-sm text-[color:var(--nc-fg-muted)]">
                    Couldn’t load people.{' '}
                    <button type="button" onClick={() => setUsersAttempt((n) => n + 1)} className="font-medium text-[color:var(--nc-accent-text)] hover:underline">
                      Try again
                    </button>
                  </div>
                ) : users.length === 0 ? (
                  <p className="p-6 text-center text-sm text-[color:var(--nc-fg-muted)]">No people found.</p>
                ) : (
                  users.map((u) => (
                    <label
                      key={u.id}
                      className="flex cursor-pointer items-center gap-3 border-b border-[color:var(--nc-border)] px-3 py-2.5 last:border-b-0 hover:bg-[var(--nc-muted-soft)]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.has(u.id)}
                        onChange={() => toggleUser(u)}
                        className="h-4 w-4 rounded border-[color:var(--nc-border-strong)] accent-[var(--nc-accent)]"
                      />
                      <span
                        aria-hidden
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--nc-accent-soft)] text-sm font-semibold uppercase text-[color:var(--nc-accent-text)]"
                      >
                        {(u.name || u.email).charAt(0)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-[color:var(--nc-fg)]">{u.name || 'Unnamed user'}</span>
                        <span className="block truncate text-xs text-[color:var(--nc-fg-muted)]">{u.email}</span>
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        <Field label="Priority">
          <Segmented
            label="Priority"
            value={priority}
            onChange={setPriority}
            cols="grid-cols-2 sm:grid-cols-4"
            options={(Object.keys(PRIORITY_META) as Priority[]).map((p) => ({ value: p, label: PRIORITY_META[p].label }))}
          />
        </Field>

        <Field label="Title" htmlFor="notif-title" hint={`${title.length}/${TITLE_MAX}`}>
          <input
            id="notif-title"
            type="text"
            value={title}
            maxLength={TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Scheduled maintenance this Saturday"
            className={inputCls}
          />
        </Field>

        <Field label="Message" htmlFor="notif-message" hint={`${message.length}/${MESSAGE_MAX}`}>
          <textarea
            id="notif-message"
            value={message}
            maxLength={MESSAGE_MAX}
            rows={6}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write a clear, short message"
            className={cn(inputCls, 'h-auto resize-y py-2.5 leading-relaxed')}
          />
        </Field>

        <Btn type="submit" size="lg" className="w-full" disabled={!canSend}>
          {sending ? (
            <>
              <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />
              Sending
            </>
          ) : (
            <>
              <Send aria-hidden className="mr-2 h-4 w-4" />
              {recipientCount ? `Send to ${pluralize(recipientCount, 'recipient')}` : 'Send notification'}
            </>
          )}
        </Btn>
      </form>

      <aside className="lg:sticky lg:top-6">
        <Preview title={title} message={message} priority={priority} audienceLabel={audienceLabel} />
      </aside>

      <ConfirmDialog
        open={confirmOpen}
        title="Send this notification?"
        description={`This goes to ${pluralize(recipientCount ?? 0, 'recipient')} straight away and can’t be unsent. You can delete it from the history later, which removes it from their inboxes.`}
        confirmLabel="Send now"
        busy={sending}
        onConfirm={send}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  History                                                                   */
/* -------------------------------------------------------------------------- */

function StatCard({ label, value, loading }: { label: string; value: string; loading: boolean }) {
  return (
    <div className="rounded-xl border border-[color:var(--nc-border)] bg-[var(--nc-card)] p-5">
      <p className="text-sm text-[color:var(--nc-fg-muted)]">{label}</p>
      {loading ? <Skeleton className="mt-2 h-8 w-20" /> : <p className="mt-1 text-2xl font-semibold text-[color:var(--nc-fg)]">{value}</p>}
    </div>
  )
}

function HistoryTab({ refreshKey }: { refreshKey: number }) {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounced(search)
  const [recipient, setRecipient] = useState<'all' | Audience>('all')
  const [priority, setPriority] = useState<'all' | Priority>('all')
  const [page, setPage] = useState(1)

  const [data, setData] = useState<INotificationHistory | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  const [toDelete, setToDelete] = useState<IAdminNotification | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
    if (debouncedSearch) params.set('search', debouncedSearch)
    if (recipient !== 'all') params.set('recipient', recipient)
    if (priority !== 'all') params.set('priority', priority)

    api<INotificationHistory>(`/api/admin/notifications?${params}`, { signal: controller.signal })
      .then((res) => {
        setData(res)
        // Deleted the last item on a later page: step back.
        if (res.notifications.length === 0 && page > 1) setPage(page - 1)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [debouncedSearch, recipient, priority, page, attempt, refreshKey])

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await api(`/api/admin/notifications/${toDelete.id}`, { method: 'DELETE' })
      toast.success('Notification deleted')
      setToDelete(null)
      setAttempt((n) => n + 1)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete notification')
    } finally {
      setDeleting(false)
    }
  }

  const stats = data?.stats
  const firstLoad = loading && !data

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Notifications sent" value={(stats?.totalSent ?? 0).toLocaleString()} loading={firstLoad} />
        <StatCard label="Recipients reached" value={(stats?.totalRecipients ?? 0).toLocaleString()} loading={firstLoad} />
        <StatCard label="Read rate" value={`${stats?.readRate ?? 0}%`} loading={firstLoad} />
      </div>

      <div className="grid gap-3 rounded-xl border border-[color:var(--nc-border)] bg-[var(--nc-card)] p-4 md:grid-cols-[minmax(0,1fr)_200px_200px]">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--nc-fg-muted)]" />
          <input
            type="search"
            aria-label="Search notifications"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search title or message"
            className={cn(inputCls, 'pl-9')}
          />
        </div>
        <select
          aria-label="Filter by audience"
          value={recipient}
          onChange={(e) => {
            setRecipient(e.target.value as 'all' | Audience)
            setPage(1)
          }}
          className={inputCls}
        >
          <option value="all">All audiences</option>
          {(Object.keys(AUDIENCE_META) as Audience[]).map((a) => (
            <option key={a} value={a}>
              {AUDIENCE_META[a].label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value as 'all' | Priority)
            setPage(1)
          }}
          className={inputCls}
        >
          <option value="all">All priorities</option>
          {(Object.keys(PRIORITY_META) as Priority[]).map((p) => (
            <option key={p} value={p}>
              {PRIORITY_META[p].label}
            </option>
          ))}
        </select>
      </div>

      <div aria-busy={loading} className="space-y-3">
        {firstLoad ? (
          [0, 1, 2].map((i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)
        ) : error ? (
          <div role="alert" className="flex flex-col items-center rounded-xl border border-[color:var(--nc-border)] bg-[var(--nc-card)] px-6 py-12 text-center">
            <AlertCircle aria-hidden className="h-8 w-8 text-[color:var(--nc-fg-muted)]" />
            <p className="mt-3 text-sm font-medium text-[color:var(--nc-fg)]">Couldn’t load notifications</p>
            <p className="mt-1 text-sm text-[color:var(--nc-fg-muted)]">{error}</p>
            <Btn type="button" variant="outline" className="mt-4" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </Btn>
          </div>
        ) : data && data.notifications.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-[color:var(--nc-border)] bg-[var(--nc-card)] px-6 py-14 text-center">
            <Inbox aria-hidden className="h-10 w-10 text-[color:var(--nc-fg-muted)]" />
            <p className="mt-3 font-medium text-[color:var(--nc-fg)]">No notifications found</p>
            <p className="mt-1 text-sm text-[color:var(--nc-fg-muted)]">
              {search || recipient !== 'all' || priority !== 'all'
                ? 'Try changing or clearing your filters.'
                : 'Notifications you send will show up here.'}
            </p>
          </div>
        ) : (
          data?.notifications.map((n) => {
            const pct = n.totalRecipients ? Math.round((n.readCount / n.totalRecipients) * 100) : 0
            return (
              <article key={n.id} className="rounded-xl border border-[color:var(--nc-border)] bg-[var(--nc-card)] p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <PriorityBadge priority={n.priority} />
                      <AudienceBadge audience={n.recipient} />
                      <span className="inline-flex items-center gap-1 text-xs text-[color:var(--nc-fg-muted)]">
                        <Clock aria-hidden className="h-3 w-3" />
                        <time dateTime={n.createdAt}>{formatDate(n.createdAt)}</time>
                      </span>
                    </div>
                    <h3 className="mt-3 break-words text-base font-semibold text-[color:var(--nc-fg)]">{n.title}</h3>
                    <p className="mt-1 line-clamp-2 whitespace-pre-line break-words text-sm leading-relaxed text-[color:var(--nc-fg-muted)]">
                      {n.message}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[color:var(--nc-fg-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Users aria-hidden className="h-3.5 w-3.5" />
                        {pluralize(n.totalRecipients, 'recipient')}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Eye aria-hidden className="h-3.5 w-3.5" />
                        {n.readCount.toLocaleString()} read ({pct}%)
                      </span>
                      <span>Sent by {n.sentByName}</span>
                    </div>

                    <div
                      role="progressbar"
                      aria-label="Read rate"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                      className="mt-3 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[var(--nc-muted)]"
                    >
                      <div className="h-full rounded-full bg-[var(--nc-accent)]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <Btn
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete notification: ${n.title}`}
                    onClick={() => setToDelete(n)}
                    className="shrink-0 text-[color:var(--nc-fg-muted)] hover:text-[color:var(--nc-danger)]"
                  >
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </Btn>
                </div>
              </article>
            )
          })
        )}
      </div>

      {data && data.pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between">
          <p className="text-sm text-[color:var(--nc-fg-muted)]">
            Page {page} of {data.pages}
          </p>
          <div className="flex gap-2">
            <Btn type="button" variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft aria-hidden className="mr-1 h-4 w-4" />
              Previous
            </Btn>
            <Btn type="button" variant="outline" size="sm" disabled={page >= data.pages || loading} onClick={() => setPage((p) => p + 1)}>
              Next
              <ChevronRight aria-hidden className="ml-1 h-4 w-4" />
            </Btn>
          </div>
        </nav>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this notification?"
        description={`“${toDelete?.title ?? ''}” will be removed from the history and from ${pluralize(toDelete?.totalRecipients ?? 0, 'recipient')}’s inbox. This can’t be undone.`}
        confirmLabel="Delete"
        destructive
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

const TABS = [
  { id: 'compose', label: 'Compose', icon: Send },
  { id: 'history', label: 'History', icon: Clock },
] as const

export default function NotificationSystem() {
  const [tab, setTab] = useState<'compose' | 'history'>('compose')
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <div className="nc-root mx-auto w-full max-w-6xl px-4 py-8 text-[color:var(--nc-fg)] sm:px-6 lg:py-10">
      <style>{THEME_CSS}</style>
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--nc-fg)] sm:text-3xl">Notifications</h1>
        <p className="mt-1.5 text-sm text-[color:var(--nc-fg-muted)]">
          Send announcements to students and instructors, and track how they land.
        </p>
      </header>

      <div role="tablist" aria-label="Notification sections" className="mb-6 inline-flex rounded-lg bg-[var(--nc-muted)] p-1">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${id}`}
              onClick={() => setTab(id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--nc-ring)]',
                active ? 'bg-[var(--nc-card)] text-[color:var(--nc-fg)] shadow-sm' : 'text-[color:var(--nc-fg-muted)] hover:text-[color:var(--nc-fg)]'
              )}
            >
              <Icon aria-hidden className="h-4 w-4" />
              {label}
            </button>
          )
        })}
      </div>

      {/* Compose stays mounted so a half-written draft survives a trip to History. */}
      <div id="panel-compose" role="tabpanel" aria-labelledby="tab-compose" hidden={tab !== 'compose'}>
        <ComposeTab onSent={() => setRefreshKey((k) => k + 1)} onViewHistory={() => setTab('history')} />
      </div>

      {tab === 'history' && (
        <div id="panel-history" role="tabpanel" aria-labelledby="tab-history">
          <HistoryTab refreshKey={refreshKey} />
        </div>
      )}
    </div>
  )
}

