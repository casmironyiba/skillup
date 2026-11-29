'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { AlertCircle, CheckCircle2, Clock, Loader2, LogOut, ShieldAlert } from 'lucide-react'

const MAX = 2000
const MIN = 10

// Quick starting points. Picking one fills the box so the person only has to add detail.
const STARTERS = [
  'I believe my account was deactivated by mistake.',
  'I would like to continue my courses and ask for my account to be reactivated.',
  'I have a billing or payment question related to my account.',
]

export default function InactivePage() {
  const router = useRouter()
  const { user, username, userType, signOut } = useAuth()
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [state, setState] = useState<'form' | 'submitted' | 'already'>('form')
  const [error, setError] = useState('')
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const email: string = user?.email ?? ''
  const signInPath = userType === 'admin' ? '/signin/admin' : '/signin/email'
  const trimmed = message.trim()
  const tooShort = trimmed.length < MIN

  useEffect(() => () => {
    if (redirectTimer.current) clearTimeout(redirectTimer.current)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    if (tooShort) return setError(`Please write at least ${MIN} characters so we can help.`)

    setLoading(true)
    setError('')
    try {
      // The server works out who you are from your session. Only the message is sent.
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, kind: 'reactivation' }),
      })
      const body = await res.json().catch(() => ({}))

      if (res.status === 409) return setState('already') // a request is already open
      if (res.status === 401) throw new Error('Your session has ended. Sign in again to send your request.')
      if (!res.ok) throw new Error(body?.message || 'We couldn’t send your request. Try again.')

      setState('submitted')
      document.cookie = 'reported=true; path=/; max-age=300' // valid for 5 minutes, as before
      redirectTimer.current = setTimeout(() => router.replace(signInPath), 4000)
    } catch (err: any) {
      setError(err?.message || 'We couldn’t send your request. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignOut = async () => {
    if (redirectTimer.current) clearTimeout(redirectTimer.current)
    setSigningOut(true)
    try {
      await signOut(signInPath)
    } catch (err) {
      console.error('Error signing out:', err)
      setSigningOut(false)
    }
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-8 ring-amber-50/50 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/5">
            <ShieldAlert aria-hidden className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">Your account is deactivated</h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            You can’t use the platform right now. Send a request below and our team will review it and reply by email.
          </p>
        </div>

        {state === 'submitted' && (
          <div role="status" className="mt-8 space-y-5 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <CheckCircle2 aria-hidden className="h-7 w-7" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Request sent</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">We’ve got it. Someone will review your request and email you at <b className="break-all">{email}</b>.</p>
            </div>
            <ul className="mx-auto max-w-sm space-y-2 rounded-xl bg-slate-50 p-4 text-left text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              <li className="flex gap-2"><Clock aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /> Most requests are reviewed within 1–2 working days.</li>
              <li className="flex gap-2"><CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /> Once reactivated, sign in as usual. You don’t need to send another request.</li>
            </ul>
            <button onClick={handleSignOut} disabled={signingOut} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              {signingOut ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <LogOut aria-hidden className="h-4 w-4" />} Sign out now
            </button>
            <p className="text-xs text-slate-500 dark:text-slate-400">Taking you back to sign in in a few seconds.</p>
          </div>
        )}

        {state === 'already' && (
          <div role="status" className="mt-8 space-y-5 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
              <Clock aria-hidden className="h-7 w-7" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Your request is already with us</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">You don’t need to send another one. We’ll email <b className="break-all">{email}</b> as soon as it’s reviewed.</p>
            </div>
            <button onClick={handleSignOut} disabled={signingOut} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              {signingOut ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <LogOut aria-hidden className="h-4 w-4" />} Sign out
            </button>
          </div>
        )}

        {state === 'form' && (
          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
            <dl className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800/60 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-slate-500 dark:text-slate-400">Username</dt>
                <dd className="truncate font-medium text-slate-900 dark:text-slate-100">{username || '—'}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                <dd className="truncate font-medium text-slate-900 dark:text-slate-100">{email || '—'}</dd>
              </div>
            </dl>

            <div>
              <label htmlFor="reason" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Why should we reactivate your account? <span className="text-rose-500">*</span>
              </label>
              <div className="mb-2 flex flex-wrap gap-2">
                {STARTERS.map((s) => (
                  <button key={s} type="button" onClick={() => { setMessage((m) => (m.trim() ? m : s)); setError('') }} className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                    {s.length > 44 ? `${s.slice(0, 44)}…` : s}
                  </button>
                ))}
              </div>
              <textarea
                id="reason"
                rows={5}
                maxLength={MAX}
                value={message}
                onChange={(e) => { setMessage(e.target.value); if (error) setError('') }}
                aria-invalid={!!error}
                aria-describedby={error ? 'reason-error' : 'reason-count'}
                placeholder="Tell us what happened and why you’d like to come back."
                className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 aria-[invalid=true]:border-rose-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
              <div className="mt-1.5 flex items-start justify-between gap-3 text-xs">
                {error ? (
                  <p id="reason-error" role="alert" className="flex items-start gap-1.5 text-rose-600 dark:text-rose-400"><AlertCircle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />{error}</p>
                ) : (
                  <span />
                )}
                <span id="reason-count" className="ml-auto shrink-0 tabular-nums text-slate-400">{message.length}/{MAX}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="submit" disabled={loading || tooShort} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
                {loading && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
                {loading ? 'Sending…' : 'Send request'}
              </button>
              <button type="button" onClick={handleSignOut} disabled={signingOut || loading} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                {signingOut ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <LogOut aria-hidden className="h-4 w-4" />} Sign out
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  )
}

