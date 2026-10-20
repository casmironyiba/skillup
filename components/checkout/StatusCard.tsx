'use client'

import type { ReactNode } from 'react'
import { MotionConfig, motion } from 'framer-motion'
import { Clock } from 'lucide-react'

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#10172F]'

export const actionPrimary = `flex h-12 w-full items-center justify-center rounded-lg bg-[#6A47F5] text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] ${focusRing}`
export const actionSecondary = `flex h-12 w-full items-center justify-center rounded-lg border border-[#243056] text-sm font-medium text-[#E8ECFF] transition-colors hover:border-[#3A4780] ${focusRing}`

type Tone = 'success' | 'cancelled' | 'pending'

const tones: Record<Tone, { ring: string; color: string; path?: string }> = {
  success: { ring: 'bg-[#10261E]', color: '#9BE3BE', path: 'M5 13l4 4L19 7' },
  cancelled: { ring: 'bg-[#2A1420]', color: '#FFB4C2', path: 'M6 18L18 6M6 6l12 12' },
  pending: { ring: 'bg-[#2A2110]', color: '#FFD79A' },
}

export default function StatusCard({
  tone,
  title,
  children,
  actions,
}: {
  tone: Tone
  title: string
  children: ReactNode
  actions: ReactNode
}) {
  const t = tones[tone]
  return (
    <MotionConfig reducedMotion="user">
      <main className="flex min-h-[calc(100dvh-4rem)] items-center justify-center bg-[#0B1020] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#243056] bg-[#10172F] p-8 text-center">
          <div className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${t.ring}`}>
            {t.path ? (
              <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={t.color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <motion.path
                  d={t.path}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, delay: 0.15, ease: 'easeOut' }}
                />
              </svg>
            ) : (
              <Clock aria-hidden className="h-6 w-6" style={{ color: t.color }} />
            )}
          </div>

          <div role="status">
            <h1 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-semibold text-[#F2F4FF]">{title}</h1>
            <div className="mt-2 text-sm leading-relaxed text-[#9AA6D6]">{children}</div>
          </div>

          <div className="mt-7 space-y-3">{actions}</div>
        </div>
      </main>
    </MotionConfig>
  )
}
