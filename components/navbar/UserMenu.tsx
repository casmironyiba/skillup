'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, ChevronDown, LayoutDashboard, LogOut } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { capitalize, getInitial } from '@/lib/utils'

// Add more links here (profile, settings...) as your routes allow.
const ROLE_LINKS: Record<string, { dashboard?: string; courses?: string }> = {
  student: { dashboard: '/student/dashboard', courses: '/student/courses' },
  instructor: { dashboard: '/instructor/dashboard', courses: '/instructor/courses' },
  admin: { courses: '/admin/courses' },
}

const itemClass =
  'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#CFD6F5] transition-colors hover:bg-[#1A2347] hover:text-white focus-visible:bg-[#1A2347] focus-visible:text-white focus-visible:outline-none'

export default function UserMenu() {
  const { user, username, name, userType, signOut } = useAuth()
  const pathname = usePathname()
  const menuId = useId()

  const [open, setOpen] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const displayName = capitalize(user?.displayName) || capitalize(username) || capitalize(name) || 'Account'
  const initial = getInitial(user?.displayName || name || username)
  const photoURL = (user as { photoURL?: string | null } | null)?.photoURL
  const role = String(userType ?? '')
  const links = ROLE_LINKS[role] ?? {}

  // Close after navigating.
  useEffect(() => setOpen(false), [pathname])

  // Outside click and Escape.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  // Move focus into the menu when it opens.
  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
  }, [open])

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    if (!items.length) return
    const i = items.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(i + 1) % items.length].focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(i - 1 + items.length) % items.length].focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      items[0].focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      items[items.length - 1].focus()
    } else if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  const handleSignOut = async () => {
    try {
      await signOut()
      setOpen(false)
    } catch (err) {
      console.error('Error signing out:', err)
    }
  }

  const avatar =
    photoURL && !imgFailed ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoURL}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-8 w-8 rounded-full object-cover"
      />
    ) : (
      <span className="grid h-8 w-8 place-items-center rounded-full bg-[#6A47F5] text-sm font-semibold text-white">
        {initial}
      </span>
    )

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Account menu for ${displayName}`}
        className="flex items-center gap-2 rounded-full border border-[#243056] bg-[#10172F] py-1 pl-1 pr-2.5 transition-colors hover:border-[#3A4780] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] sm:pr-3"
      >
        {avatar}
        <span className="hidden max-w-[120px] truncate text-sm font-medium text-[#E8ECFF] sm:block">{displayName}</span>
        <ChevronDown
          aria-hidden
          className={`h-4 w-4 text-[#7F8BB8] transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label="Account"
            onKeyDown={onMenuKeyDown}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute right-0 top-full z-50 mt-2 w-64 origin-top-right rounded-xl border border-[#243056] bg-[#10172F] p-1.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6)]"
          >
            <div className="px-3 py-2.5">
              <p className="truncate text-sm font-semibold text-[#F2F4FF]">{displayName}</p>
              {user?.email && <p className="truncate text-xs text-[#8D98C4]">{user.email}</p>}
              {role && (
                <span className="mt-2 inline-block rounded-full bg-[#1A1F4A] px-2 py-0.5 text-[11px] font-medium text-[#B8A8FF]">
                  {capitalize(role)}
                </span>
              )}
            </div>
            <div className="my-1 h-px bg-[#1C2650]" />

            {links.dashboard && (
              <Link href={links.dashboard} role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
                <LayoutDashboard aria-hidden className="h-4 w-4 text-[#7F8BB8]" />
                Dashboard
              </Link>
            )}
            {links.courses && (
              <Link href={links.courses} role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
                <BookOpen aria-hidden className="h-4 w-4 text-[#7F8BB8]" />
                My courses
              </Link>
            )}

            {(links.dashboard || links.courses) && <div className="my-1 h-px bg-[#1C2650]" />}
            <button type="button" role="menuitem" onClick={handleSignOut} className={itemClass}>
              <LogOut aria-hidden className="h-4 w-4 text-[#7F8BB8]" />
              Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
