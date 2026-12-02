'use client'

import Link from 'next/link'
import { SidebarTrigger } from '@/components/ui/sidebar'
import NotificationBell from '@/components/NotificationBell'
import BrandLogo from '@/components/BrandLogo'
import SearchTrigger, { SearchIconLink } from '@/components/navbar/SearchTrigger'
import UserMenu from '@/components/navbar/UserMenu'
import { useAuth } from '@/context/AuthContext'

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1020]'

const NavBar = ({ isCoursePage }: { isCoursePage: boolean }) => {
  const { user, loading } = useAuth()

  return (
    <header className="relative z-50 border-b border-[#1C2650] bg-[#0B1020]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="tablet:hidden">
            <SidebarTrigger
              className={`h-10 w-10 rounded-lg border border-[#243056] bg-[#10172F] text-[#B8C1E6] transition-colors hover:border-[#3A4780] hover:bg-[#151D3D] hover:text-white ${focusRing}`}
            />
          </div>

          {/* Mark only on small screens, full logo from sm up */}
          <BrandLogo showWordmark={false} className="sm:hidden" />
          <BrandLogo className="hidden sm:inline-flex" />

          <span aria-hidden className="hidden h-6 w-px bg-[#243056] sm:block" />

          <SearchIconLink className="sm:hidden" />
          <SearchTrigger raised={isCoursePage} className="hidden sm:flex" />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {user && <NotificationBell />}

          {loading ? (
            <div aria-hidden className="h-10 w-28 animate-pulse rounded-lg bg-[#1A2347] motion-reduce:animate-none" />
          ) : user ? (
            <UserMenu />
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/signin"
                scroll={false}
                className={`rounded-lg px-3 py-2 text-sm font-medium text-[#B8C1E6] transition-colors hover:bg-[#151D3D] hover:text-white sm:px-4 ${focusRing}`}
              >
                Log in
              </Link>
              <Link
                href="/signup"
                scroll={false}
                className={`rounded-lg bg-[#6A47F5] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_-12px_rgba(106,71,245,0.8)] transition-colors hover:bg-[#5B38E6] sm:px-5 ${focusRing}`}
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default NavBar
