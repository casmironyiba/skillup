'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]'

/** Search field-style link to /search. Cmd+K (Mac) or Ctrl+K opens search from anywhere. */
export default function SearchTrigger({
  className,
  raised = false,
}: {
  className?: string
  /** Slightly lighter surface, used on course pages */
  raised?: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [modKey, setModKey] = useState('Ctrl')

  // Set after mount so server and client render the same markup.
  useEffect(() => {
    setModKey(/Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl')
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (pathname !== '/search') router.push('/search', { scroll: false })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [router, pathname])

  return (
    <Link
      href="/search"
      scroll={false}
      aria-keyshortcuts="Control+K Meta+K"
      className={cn(
        'group flex h-10 min-w-[180px] items-center gap-3 rounded-lg border px-3.5 text-sm text-[#8D98C4] transition-colors hover:border-[#3A4780] hover:text-[#E8ECFF] sm:min-w-[280px]',
        raised ? 'border-[#2A3566] bg-[#151D3D]' : 'border-[#243056] bg-[#10172F]',
        focusRing,
        className
      )}
    >
      <Search aria-hidden className="h-4 w-4 shrink-0 text-[#7F8BB8] transition-colors group-hover:text-[#B8A8FF]" />
      <span className="hidden sm:inline">Search courses</span>
      <span className="sm:hidden">Search</span>
      <kbd className="ml-auto hidden rounded border border-[#2A3566] bg-[#0B1020] px-1.5 py-0.5 font-sans text-[11px] text-[#7F8BB8] sm:inline-block">
        {modKey} K
      </kbd>
    </Link>
  )
}

/** Compact icon-only version for small screens. */
export function SearchIconLink({ className }: { className?: string }) {
  return (
    <Link
      href="/search"
      scroll={false}
      aria-label="Search courses"
      className={cn(
        'grid h-10 w-10 place-items-center rounded-lg border border-[#243056] bg-[#10172F] text-[#B8C1E6] transition-colors hover:border-[#3A4780] hover:text-white',
        focusRing,
        className
      )}
    >
      <Search aria-hidden className="h-[18px] w-[18px]" />
    </Link>
  )
}
