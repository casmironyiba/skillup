'use client'

import React, { useEffect, useRef, useState } from 'react'
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'

/** Sets --i for the staggered entrance animation (see .auth-field in globals.css). */
export const stagger = (i: number) => ({ ['--i' as string]: i }) as React.CSSProperties

/** Animates the container height when the form inside changes (tab switch, errors). */
export function AnimatedHeight({ children }: { children: React.ReactNode }) {
  const inner = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | undefined>(undefined)

  useEffect(() => {
    const el = inner.current
    if (!el) return
    const update = () => setHeight(el.offsetHeight)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div
      style={{ height }}
      className="-mx-2 overflow-hidden px-2 transition-[height] duration-300 ease-out motion-reduce:transition-none"
    >
      <div ref={inner} className="pb-3 pt-1">
        {children}
      </div>
    </div>
  )
}

export function AuthHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="auth-field" style={stagger(0)}>
      <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#F2F4FF]">{title}</h1>
      {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-[#8D98C4]">{subtitle}</p>}
    </div>
  )
}

/** Wraps the Google sign-in button so it picks up the 3D style in globals.css. */
export function GoogleSlot({ index = 1, children }: { index?: number; children: React.ReactNode }) {
  return (
    <div className="auth-field auth-google" style={stagger(index)}>
      {children}
    </div>
  )
}

export function Divider({ index = 0 }: { index?: number }) {
  return (
    <div className="auth-field flex items-center gap-4" style={stagger(index)} role="separator">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#2F3C75]" />
      <span className="text-xs text-[#7F8BB8]">or use your email</span>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#2F3C75]" />
    </div>
  )
}

export function ErrorAlert({ message }: { message?: string }) {
  if (!message) return null
  return (
    <div
      key={message}
      role="alert"
      className="auth-shake flex items-start gap-3 rounded-xl border border-[#5A2A3A] bg-[#2A1420]/80 px-4 py-3 text-sm leading-relaxed text-[#FFB4C2]"
    >
      <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  )
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-[#1F5A44] bg-[#10261E]/80 px-4 py-3 text-sm leading-relaxed text-[#9BE3BE]"
    >
      <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  )
}

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string
  label: string
  icon: LucideIcon
  index?: number
}

export function AuthField({ id, label, icon: Icon, index = 0, className = '', ...rest }: FieldProps) {
  return (
    <div className="auth-field" style={stagger(index)}>
      <label htmlFor={id} className="auth-label">
        {label}
      </label>
      <div className="auth-input-wrap">
        <Icon aria-hidden className="auth-input-icon" />
        <input id={id} name={id} className={`auth-input ${className}`} {...rest} />
      </div>
    </div>
  )
}

export function PasswordField({ id, label, icon: Icon, index = 0, className = '', ...rest }: FieldProps) {
  const [show, setShow] = useState(false)
  return (
    <div className="auth-field" style={stagger(index)}>
      <label htmlFor={id} className="auth-label">
        {label}
      </label>
      <div className="auth-input-wrap">
        <Icon aria-hidden className="auth-input-icon" />
        <input
          id={id}
          name={id}
          type={show ? 'text' : 'password'}
          className={`auth-input ${className}`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
          className="auth-eye"
        >
          {show ? <EyeOff aria-hidden className="h-[18px] w-[18px]" /> : <Eye aria-hidden className="h-[18px] w-[18px]" />}
        </button>
      </div>
    </div>
  )
}

export function SubmitButton({
  loading,
  disabled = false,
  index = 0,
  children,
}: {
  loading: boolean
  disabled?: boolean
  index?: number
  children: React.ReactNode
}) {
  return (
    <div className="auth-field pt-2" style={stagger(index)}>
      <button
        type="submit"
        disabled={loading || disabled}
        aria-busy={loading}
        className="auth-btn"
      >
        <span className="auth-btn-shine" aria-hidden />
        {loading && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
        <span>{children}</span>
      </button>
    </div>
  )
}

export function BackToSignIn({ index = 0 }: { index?: number }) {
  return (
    <div className="auth-field text-center" style={stagger(index)}>
      <Link
        href="/signin"
        className="inline-flex items-center gap-1.5 rounded text-[13px] text-[#9C86FF] transition-colors hover:text-[#B8A8FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]"
      >
        <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
        Back to sign in
      </Link>
    </div>
  )
}

export function SecondaryButton({
  index = 0,
  onClick,
  disabled,
  children,
}: {
  index?: number
  onClick?: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button" // important: inside a <form>, so it must not submit
      onClick={onClick}
      disabled={disabled}
      style={stagger(index)}
      className="auth-field w-full rounded-lg border border-[#243056] bg-transparent px-4 py-2.5 text-sm font-medium text-[#C9D1F5] transition-colors hover:bg-[#10172F] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]"
    >
      {children}
    </button>
  )
}
