'use client'

import { useEffect, useState } from 'react'
import { Award, Check, Code2, Flame } from 'lucide-react'
import Link from 'next/link'

export function Logo() {
  return (
    <Link
      href="/"
      aria-label="codewithcasmir home"
      className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]"
    >
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#6A47F5] text-white">
        <Code2 aria-hidden className="h-5 w-5" />
      </span>
      <span className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-[#F2F4FF]">
        codewithcasmir
      </span>
    </Link>
  )
}

// Placeholder captions: edit freely to match your real curriculum.
const slides = [
  {
    title: 'Learn by building real projects.',
    body: 'Follow guided paths from fundamentals to production, with a project at the end of every module.',
  },
  {
    title: 'Write code right in the lesson.',
    body: 'Run exercises in a live editor and see test results immediately. Nothing to install.',
  },
  {
    title: 'Finish with proof of your skills.',
    body: 'Earn certificates and keep a portfolio of completed work you can share with employers.',
  },
]

const path = ['Fundamentals', 'Frontend', 'Backend', 'Deploy']
const CURRENT = 1

export default function BrandPanel() {
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setActive((n) => (n + 1) % slides.length), 5500)
    return () => clearInterval(t)
  }, [])

  return (
    <aside
      aria-label="About codewithcasmir"
      className="relative hidden flex-col justify-between overflow-hidden bg-[#0E1433] p-12 lg:flex"
      style={{
        backgroundImage: 'radial-gradient(#243056 1px, transparent 1px)',
        backgroundSize: '22px 22px',
      }}
    >
      <Logo />

      {/* Illustration */}
      <div aria-hidden className="relative mx-auto my-8 h-[360px] w-[440px] max-w-full">
        {/* Editor */}
        <div className="absolute left-0 top-8 w-[360px] overflow-hidden rounded-2xl border border-[#2A3566] bg-[#0B1020] shadow-[0_30px_80px_-24px_rgba(106,71,245,0.55)]">
          <div className="flex items-center gap-2 border-b border-[#1C2650] px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF6B6B]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFC857]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#4ADE80]" />
            <span className="ml-3 font-mono text-xs text-[#7F8BB8]">lesson-04-async.ts</span>
          </div>
          <div className="space-y-1 px-4 py-4 font-mono text-[13px] leading-6 text-[#C9D2F5]">
            <div className="auth-type whitespace-pre" style={{ ['--l' as string]: 0 }}>
              <span className="text-[#C792EA]">async function </span>
              <span className="text-[#82AAFF]">loadLesson</span>(id: <span className="text-[#FFCB6B]">string</span>) {'{'}
            </div>
            <div className="auth-type whitespace-pre" style={{ ['--l' as string]: 1 }}>
              {'  '}
              <span className="text-[#C792EA]">const</span> res = <span className="text-[#C792EA]">await</span>{' '}
              <span className="text-[#82AAFF]">fetch</span>
              {'(`/api/lessons/${id}`)'}
            </div>
            <div className="auth-type whitespace-pre" style={{ ['--l' as string]: 2 }}>
              {'  '}
              <span className="text-[#C792EA]">if</span> (!res.ok) <span className="text-[#C792EA]">throw new</span>{' '}
              <span className="text-[#FFCB6B]">Error</span>(<span className="text-[#C3E88D]">&apos;Not found&apos;</span>)
            </div>
            <div className="auth-type whitespace-pre" style={{ ['--l' as string]: 3 }}>
              {'  '}
              <span className="text-[#C792EA]">return</span> res.<span className="text-[#82AAFF]">json</span>()
            </div>
            <div className="whitespace-pre">
              {'}'}
              <span className="auth-caret ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 bg-[#8B6DFF]" />
            </div>
          </div>
          <div
            className="auth-pop mx-4 mb-4 flex items-center gap-2 rounded-lg bg-[#10261E] px-3 py-2 text-xs text-[#9BE3BE]"
            style={{ ['--d' as string]: '3.4s' }}
          >
            <Check className="h-3.5 w-3.5" /> 3 of 3 tests passed
          </div>
        </div>

        {/* Progress chip */}
        <div className="auth-float absolute right-0 top-0 flex items-center gap-3 rounded-xl border border-[#2A3566] bg-[#121935] px-3.5 py-3 shadow-xl">
          <svg width="44" height="44" viewBox="0 0 44 44">
            <circle cx="22" cy="22" r="18" fill="none" stroke="#243056" strokeWidth="4" />
            <circle
              cx="22" cy="22" r="18" fill="none" stroke="#8B6DFF" strokeWidth="4" strokeLinecap="round"
              strokeDasharray="113.1" strokeDashoffset="36.2" transform="rotate(-90 22 22)"
            />
            <text x="22" y="26" textAnchor="middle" fontSize="11" fontWeight="600" fill="#E8ECFF">68%</text>
          </svg>
          <div className="text-xs leading-tight">
            <div className="font-medium text-[#E8ECFF]">Async JavaScript</div>
            <div className="text-[#8D98C4]">Module 4 of 6</div>
          </div>
        </div>

        {/* Streak chip */}
        <div
          className="auth-float absolute bottom-6 left-3 flex items-center gap-2 rounded-full border border-[#2A3566] bg-[#121935] px-3.5 py-2 text-xs font-medium text-[#FFD79A] shadow-xl"
          style={{ animationDelay: '-2s' }}
        >
          <Flame className="h-4 w-4 text-[#FFB020]" /> 12 day streak
        </div>

        {/* Certificate chip */}
        <div
          className="auth-float absolute bottom-0 right-2 flex items-center gap-2 rounded-xl border border-[#2A3566] bg-[#121935] px-3.5 py-2.5 text-xs shadow-xl"
          style={{ animationDelay: '-4s' }}
        >
          <Award className="h-5 w-5 text-[#8B6DFF]" />
          <span className="font-medium text-[#E8ECFF]">Certificate unlocked</span>
        </div>
      </div>

      {/* Learning path + captions */}
      <div>
        <ol aria-label="Example learning path" className="mb-8 flex items-center">
          {path.map((step, i) => (
            <li key={step} className="flex flex-1 items-center last:flex-none">
              <span className="flex items-center gap-2 text-xs text-[#8D98C4]">
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full border text-[10px] ${
                    i < CURRENT
                      ? 'border-[#6A47F5] bg-[#6A47F5] text-white'
                      : i === CURRENT
                      ? 'border-[#8B6DFF] text-[#8B6DFF]'
                      : 'border-[#2A3566] text-transparent'
                  }`}
                >
                  {i < CURRENT ? <Check className="h-3 w-3" /> : '•'}
                </span>
                <span className={i === CURRENT ? 'font-medium text-[#E8ECFF]' : ''}>{step}</span>
              </span>
              {i < path.length - 1 && <span className="mx-3 h-px flex-1 bg-[#243056]" />}
            </li>
          ))}
        </ol>

        <div className="relative h-[120px]" aria-live="polite">
          {slides.map((s, i) => (
            <div
              key={s.title}
              aria-hidden={i !== active}
              className={`absolute inset-0 transition-all duration-700 ease-out motion-reduce:transition-none ${
                i === active ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
              }`}
            >
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold leading-tight text-[#F2F4FF]">
                {s.title}
              </h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#9AA6D6]">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          {slides.map((s, i) => (
            <button
              key={s.title}
              onClick={() => setActive(i)}
              aria-label={`Show message ${i + 1}`}
              className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] ${
                i === active ? 'w-8 bg-[#8B6DFF]' : 'w-3 bg-[#2A3566] hover:bg-[#3A4780]'
              }`}
            />
          ))}
        </div>
      </div>
    </aside>
  )
}
