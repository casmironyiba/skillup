'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, type ReactNode } from 'react'
import BrandPanel, { Logo } from './BrandPanel'
import { AnimatedHeight } from './Fields'

// Where the "Sign in" tab points. Change this if your sign-in form lives elsewhere.
const SIGN_IN_PATH = '/signin/email'
const SIGN_UP_PATH = '/signup/email'

/** Glass card that tilts a few degrees toward the pointer and lights up near it. */
function TiltCard({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const enabled = useRef(false)

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    enabled.current = finePointer && !reduceMotion
  }, [])

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el || !enabled.current) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
    el.style.setProperty('--ry', `${((x - 0.5) * 5).toFixed(2)}deg`)
    el.style.setProperty('--rx', `${((0.5 - y) * 5).toFixed(2)}deg`)
  }

  const onLeave = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="auth-card w-full max-w-[460px] p-6 sm:p-8"
    >
      {children}
    </div>
  )
}

export default function AuthShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const isSignUp = pathname === SIGN_UP_PATH || pathname.startsWith(`${SIGN_UP_PATH}/`)
  const isSignIn =
    pathname === '/signin/email' || pathname === SIGN_IN_PATH || pathname.startsWith(`${SIGN_IN_PATH}/`)
  // The Sign in / Create account toggle only belongs on those two pages
  // (not on other auth pages such as /signin/admin).
  const showTabs = isSignIn || isSignUp

  // Keep checkout params (step, id) when switching tabs, drop one-off flags.
  const next = new URLSearchParams(searchParams.toString())
  next.delete('verified')
  const qs = next.toString() ? `?${next.toString()}` : ''

  const tab = (active: boolean) =>
    `relative z-10 flex h-11 flex-1 items-center justify-center rounded-lg text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] ${
      active ? 'text-white' : 'text-[#8D98C4] hover:text-[#E8ECFF]'
    }`

  return (
    // text-base resets the global text-sm from globals.css so form text is readable
    <main className="grid min-h-dvh bg-[#0B1020] font-[family-name:var(--font-dm-sans)] text-base text-[#E8ECFF] lg:grid-cols-[1.1fr_1fr]">
      <BrandPanel />

      <section className="relative isolate flex flex-col items-center justify-center overflow-hidden px-5 py-10 sm:px-10">
        <div className="auth-aurora" aria-hidden />

        {/* Logo is already a link to /home (see BrandPanel) */}
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>

        <TiltCard>
          {showTabs && (
            <nav
              aria-label="Account"
              className="relative mb-8 flex rounded-xl border border-[#243056] bg-[#0B1020]/70 p-1 shadow-[inset_0_2px_8px_rgba(0,0,0,0.45)]"
            >
              <span
                aria-hidden
                className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-gradient-to-b from-[#7B5BFF] to-[#5B38E6] shadow-[0_1px_0_rgba(255,255,255,0.3)_inset,0_6px_14px_-4px_rgba(106,71,245,0.7)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{ transform: isSignUp ? 'translateX(100%)' : 'translateX(0)' }}
              />
              <Link
                href={`${SIGN_IN_PATH}${qs}`}
                replace
                scroll={false}
                aria-current={isSignIn ? 'page' : undefined}
                className={tab(isSignIn)}
              >
                Sign in
              </Link>
              <Link
                href={`${SIGN_UP_PATH}${qs}`}
                replace
                scroll={false}
                aria-current={isSignUp ? 'page' : undefined}
                className={tab(isSignUp)}
              >
                Create account
              </Link>
            </nav>
          )}

          <AnimatedHeight>
            <div className="auth-stage" data-dir={isSignIn ? 'back' : 'forward'}>
              {children}
            </div>
          </AnimatedHeight>
        </TiltCard>
      </section>
    </main>
  )
}
