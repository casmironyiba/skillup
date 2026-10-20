'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Menu, Search, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import NotificationBell from '@/components/NotificationBell'
import BrandLogo from '@/components/BrandLogo'
import SearchTrigger, { SearchIconLink } from '@/components/navbar/SearchTrigger'
import UserMenu from './UserMenu'

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]'

const NonDashboardNavbar = () => {
  const { user, loading } = useAuth()
  const pathname = usePathname()
  const [isScrolled, setIsScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu on navigation, Escape, or when the screen grows.
  useEffect(() => setMenuOpen(false), [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    const mq = window.matchMedia('(min-width: 768px)')
    const onResize = (e: MediaQueryListEvent) => e.matches && setMenuOpen(false)
    document.addEventListener('keydown', onKeyDown)
    mq.addEventListener('change', onResize)

    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      mq.removeEventListener('change', onResize)
      document.body.style.overflow = previous
    }
  }, [menuOpen])

  return (
    <MotionConfig reducedMotion="user">
      <header
        className={`sticky top-0 z-50 border-b backdrop-blur-xl transition-colors duration-300 ${
          isScrolled ? 'border-[#243056] bg-[#0B1020]/90' : 'border-[#1C2650] bg-[#0B1020]/70'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-6">
            <BrandLogo />
            <SearchTrigger className="hidden md:flex" />
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <SearchIconLink className="md:hidden" />
            {user && <NotificationBell />}

            {loading ? (
              <div aria-hidden className="h-10 w-28 animate-pulse rounded-lg bg-[#1A2347] motion-reduce:animate-none" />
            ) : user ? (
              <UserMenu />
            ) : (
              <>
                <div className="hidden items-center gap-2 md:flex">
                  <Link
                    href="/signin"
                    scroll={false}
                    className={`rounded-lg px-4 py-2 text-sm font-medium text-[#CFD6F5] transition-colors hover:bg-[#10172F] hover:text-white ${focusRing}`}
                  >
                    Log in
                  </Link>
                  <Link
                    href="/signup"
                    scroll={false}
                    className={`rounded-lg bg-[#6A47F5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] ${focusRing}`}
                  >
                    Sign up
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                  aria-expanded={menuOpen}
                  aria-controls="mobile-menu"
                  className={`grid h-10 w-10 place-items-center rounded-lg border border-[#243056] bg-[#10172F] text-[#B8C1E6] transition-colors hover:border-[#3A4780] hover:text-white md:hidden ${focusRing}`}
                >
                  {menuOpen ? <X aria-hidden className="h-5 w-5" /> : <Menu aria-hidden className="h-5 w-5" />}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Rendered outside the header: its backdrop blur would otherwise trap these fixed elements. */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="scrim"
            aria-hidden
            onClick={() => setMenuOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 md:hidden"
          />
        )}
        {menuOpen && (
          <motion.nav
            key="panel"
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed inset-x-0 top-16 z-40 space-y-2 border-b border-[#243056] bg-[#0E1433] px-4 pb-5 pt-3 md:hidden"
          >
            <Link
              href="/search"
              scroll={false}
              className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-[#E8ECFF] transition-colors hover:bg-[#10172F] ${focusRing}`}
            >
              <Search aria-hidden className="h-[18px] w-[18px] text-[#7F8BB8]" />
              Browse courses
            </Link>
            <Link
              href="/signin"
              scroll={false}
              className={`flex h-11 items-center justify-center rounded-lg border border-[#243056] text-sm font-medium text-[#E8ECFF] transition-colors hover:border-[#3A4780] ${focusRing}`}
            >
              Log in
            </Link>
            <Link
              href="/signup"
              scroll={false}
              className={`flex h-11 items-center justify-center rounded-lg bg-[#6A47F5] text-sm font-semibold text-white transition-colors hover:bg-[#5B38E6] ${focusRing}`}
            >
              Sign up
            </Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}

export default NonDashboardNavbar
