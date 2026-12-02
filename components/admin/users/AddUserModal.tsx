'use client'

// components/admin/users/AddUserModal.tsx
import React, { useMemo, useRef, useState } from 'react'
import { AlertCircle, Check, CheckCircle2, Copy, Eye, EyeOff, RefreshCw, ShieldAlert, UserPlus } from 'lucide-react'
import { ModalShell, PrimaryButton, RolePicker, SecondaryButton, Spinner, inputClass, type UserType } from './Shared'

const SIGN_IN_PATH = '/auth/signin/email' // where new users log in; adjust if yours differs
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldName = 'name' | 'email' | 'username' | 'password' | 'userType'
type Form = { name: string; email: string; username: string; password: string; userType: UserType | '' }
type Created = { name: string; email: string; username: string; password: string; userType: string }

const emptyForm = (userType: UserType | ''): Form => ({ name: '', email: '', username: '', password: '', userType })

/* ------------------------------ password tools ----------------------------- */

function randomInt(max: number) {
  // rejection sampling, so no modulo bias
  const limit = Math.floor(0x100000000 / max) * max
  const a = new Uint32Array(1)
  do crypto.getRandomValues(a)
  while (a[0] >= limit)
  return a[0] % max
}

function generatePassword(length = 14) {
  const sets = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%^&*?']
  const all = sets.join('')
  const chars = sets.map((s) => s[randomInt(s.length)]) // one from every set
  while (chars.length < length) chars.push(all[randomInt(all.length)])
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

const PASSWORD_RULES = [
  { label: '8+ characters', test: (p: string) => p.length >= 8 },
  { label: 'Upper & lower case', test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: 'A number', test: (p: string) => /\d/.test(p) },
  { label: 'A symbol', test: (p: string) => /[^a-zA-Z0-9]/.test(p) },
]

const suggestUsername = (email: string, name: string) => {
  const base = (email.split('@')[0] || name).toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '')
  return base.slice(0, 30)
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/* ---------------------------------- UI ------------------------------------ */

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      )}
    </div>
  )
}

export default function AddUserModal({
  onClose,
  onCreated,
  defaultRole = 'student',
}: {
  onClose: () => void
  onCreated: () => void
  defaultRole?: UserType
}) {
  const [form, setForm] = useState<Form>(emptyForm(defaultRole))
  const [usernameEdited, setUsernameEdited] = useState(false)
  const [touched, setTouched] = useState<Set<FieldName>>(new Set())
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [addAnother, setAddAnother] = useState(false)
  const [last, setLast] = useState<Created | null>(null) // most recent successful creation
  const [view, setView] = useState<'form' | 'done'>('form')
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  const dirty = !!(form.name || form.email || form.username || form.password)

  const set = (field: FieldName, value: string) => {
    setForm((f) => {
      const next = { ...f, [field]: value } as Form
      // keep the username in step with the email until the admin types their own
      if ((field === 'email' || field === 'name') && !usernameEdited) next.username = suggestUsername(next.email, next.name)
      return next
    })
    if (field === 'username') setUsernameEdited(true)
    setTouched((t) => new Set(t).add(field))
    setError('')
  }

  const errors: Record<FieldName, string> = {
    name: form.name.trim().length < 2 ? 'Enter the full name (at least 2 characters)' : '',
    email: EMAIL_RE.test(form.email.trim()) ? '' : 'Enter a valid email address',
    username: !/^[a-zA-Z0-9._-]{3,30}$/.test(form.username.trim()) ? '3–30 characters: letters, numbers, dot, dash or underscore' : '',
    password: form.password.length < 8 ? 'Use at least 8 characters' : '',
    userType: form.userType ? '' : 'Choose a role',
  }
  const shown = (f: FieldName) => (touched.has(f) ? errors[f] : '')
  const isValid = Object.values(errors).every((e) => !e)

  const passed = useMemo(() => PASSWORD_RULES.filter((r) => r.test(form.password)).length, [form.password])
  const strength =
    !form.password ? null : passed <= 1 || form.password.length < 8 ? { label: 'Weak', bar: 'bg-rose-500', w: '25%' } : passed <= 3 ? { label: 'Fair', bar: 'bg-amber-500', w: '60%' } : { label: 'Strong', bar: 'bg-emerald-500', w: '100%' }

  const fp = (f: FieldName) => ({ id: f, 'aria-invalid': !!shown(f), 'aria-describedby': shown(f) ? `${f}-error` : undefined })

  const requestClose = () => {
    if (submitting) return
    if (view === 'form' && dirty) setConfirmDiscard(true)
    else onClose()
  }

  const flash = (key: string) => {
    setCopied(key)
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800)
  }

  const credentialsText = (c: Created) =>
    [`Name: ${c.name}`, `Email: ${c.email}`, `Username: ${c.username}`, `Temporary password: ${c.password}`, `Role: ${c.userType}`, `Sign in: ${window.location.origin}${SIGN_IN_PATH}`].join('\n')

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (submitting) return
    setTouched(new Set<FieldName>(['name', 'email', 'username', 'password', 'userType']))
    if (!isValid) return setError('Fix the highlighted fields and try again.')

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      username: form.username.trim(),
      password: form.password,
      userType: form.userType as string,
    }

    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const data = await res.json().catch(() => ({}))

      if (res.status === 409) return setError('A user with this email or username already exists.')
      if (!res.ok || data?.success === false) return setError(data?.message || 'We couldn’t create this user. Try again.')

      setLast(payload)
      onCreated()
      if (addAnother) {
        setForm(emptyForm(form.userType as UserType))
        setUsernameEdited(false)
        setTouched(new Set())
        setShowPassword(false)
        setTimeout(() => nameRef.current?.focus(), 0)
      } else {
        setView('done')
      }
    } catch (err: any) {
      setError(err?.message || 'Network problem. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  /* ------------------------------ success view ----------------------------- */
  if (view === 'done' && last) {
    return (
      <ModalShell title="User created" description={`${last.name} can now sign in.`} onClose={onClose} widthClass="max-w-lg">
        <div className="space-y-5 overflow-y-auto px-6 py-6">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <b>{last.name}</b> was added as <b className="capitalize">{last.userType}</b>. Share the details below privately. The password isn’t shown again after you close this window.
            </p>
          </div>

          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-700">
            {[
              ['Email', last.email, 'email'],
              ['Username', last.username, 'username'],
              ['Temporary password', last.password, 'password'],
            ].map(([label, value, key]) => (
              <div key={key} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
                  <dd className={`truncate ${key === 'password' ? 'font-mono' : 'font-medium'}`}>{value}</dd>
                </div>
                <button
                  onClick={async () => (await copyText(value)) && flash(key)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {copied === key ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied === key ? 'Copied' : 'Copy'}
                </button>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap justify-end gap-2">
            <SecondaryButton onClick={async () => (await copyText(credentialsText(last))) && flash('all')}>
              {copied === 'all' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copied === 'all' ? 'Copied' : 'Copy login details'}
            </SecondaryButton>
            <SecondaryButton
              onClick={() => {
                setForm(emptyForm(last.userType as UserType))
                setUsernameEdited(false)
                setTouched(new Set())
                setView('form')
              }}
            >
              <UserPlus className="h-4 w-4" /> Add another
            </SecondaryButton>
            <PrimaryButton data-autofocus onClick={onClose}>
              Done
            </PrimaryButton>
          </div>
        </div>
      </ModalShell>
    )
  }

  /* -------------------------------- form view ------------------------------ */
  return (
    <ModalShell title="Add a user" description="Create an account and choose what they can do." onClose={requestClose} widthClass="max-w-xl">
      <form
        onSubmit={submit}
        noValidate
        onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && submit()}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="space-y-5 overflow-y-auto px-6 py-6">
          {last && addAnother && (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="flex-1">
                <b>{last.name}</b> was added.
              </span>
              <button type="button" onClick={async () => (await copyText(credentialsText(last))) && flash('all')} className="inline-flex items-center gap-1.5 text-xs font-medium underline-offset-2 hover:underline">
                {copied === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === 'all' ? 'Copied' : 'Copy login details'}
              </button>
            </div>
          )}

          {error && (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="name" label="Full name" error={shown('name')}>
              <input {...fp('name')} ref={nameRef} data-autofocus className={inputClass} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Ada Okafor" autoComplete="off" />
            </Field>
            <Field id="email" label="Email address" error={shown('email')}>
              <input {...fp('email')} type="email" className={inputClass} value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="ada@example.com" autoComplete="off" />
            </Field>
          </div>

          <Field id="username" label="Username" error={shown('username')} hint="Filled in from the email. Change it if you like.">
            <input {...fp('username')} className={inputClass} value={form.username} onChange={(e) => set('username', e.target.value)} placeholder="ada.okafor" autoComplete="off" />
          </Field>

          <Field id="password" label="Temporary password" error={shown('password')}>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  {...fp('password')}
                  type={showPassword ? 'text' : 'password'}
                  className={`${inputClass} pr-11 ${showPassword ? 'font-mono' : ''}`}
                  value={form.password}
                  onChange={(e) => set('password', e.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <SecondaryButton
                type="button"
                className="h-11 shrink-0"
                onClick={() => {
                  set('password', generatePassword())
                  setShowPassword(true) // so the admin can see what was generated
                }}
              >
                <RefreshCw className="h-4 w-4" /> Generate
              </SecondaryButton>
            </div>

            {form.password && strength && (
              <div className="mt-3 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className={`h-full rounded-full transition-all duration-300 ${strength.bar}`} style={{ width: strength.w }} />
                  </div>
                  <span className="w-12 text-xs font-medium text-slate-600 dark:text-slate-300">{strength.label}</span>
                  <button
                    type="button"
                    onClick={async () => (await copyText(form.password)) && flash('pw')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    {copied === 'pw' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied === 'pw' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {PASSWORD_RULES.map((r) => {
                    const ok = r.test(form.password)
                    return (
                      <li key={r.label} className={`flex items-center gap-1.5 text-xs ${ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}`}>
                        <Check className={`h-3 w-3 ${ok ? '' : 'opacity-30'}`} />
                        {r.label}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </Field>

          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Role</p>
            <RolePicker value={form.userType} onChange={(v) => set('userType', v)} />
            {shown('userType') && <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{shown('userType')}</p>}
            {form.userType === 'admin' && (
              <div className="mt-3 flex items-start gap-2.5 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                Admins can manage every user and course on the platform. Only add people you trust.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
          {confirmDiscard ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-700 dark:text-slate-300">Discard what you’ve entered?</p>
              <div className="flex gap-2">
                <SecondaryButton type="button" onClick={() => setConfirmDiscard(false)}>
                  Keep editing
                </SecondaryButton>
                <button type="button" onClick={onClose} className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-700">
                  Discard
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={addAnother}
                  onChange={(e) => setAddAnother(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
                />
                Add another after this
              </label>
              <div className="flex gap-2">
                <SecondaryButton type="button" onClick={requestClose}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" disabled={submitting}>
                  {submitting ? <Spinner /> : <UserPlus className="h-4 w-4" />}
                  {submitting ? 'Creating' : 'Create user'}
                </PrimaryButton>
              </div>
            </div>
          )}
          <p className="mt-2 hidden text-right text-xs text-slate-400 sm:block">Tip: press Ctrl or ⌘ + Enter to submit</p>
        </div>
      </form>
    </ModalShell>
  )
}
