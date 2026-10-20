import Link from 'next/link'

const SIZES = {
  sm: { mark: 'h-7 w-7', text: 'text-[15px]', gap: 'gap-2' },
  md: { mark: 'h-8 w-8', text: 'text-[17px]', gap: 'gap-2.5' },
  lg: { mark: 'h-10 w-10', text: 'text-xl', gap: 'gap-3' },
} as const

/**
 * The mark: a "C" for casmir with a code cursor sitting in its opening.
 * Put `group` on a parent (BrandLogo does) and the cursor pulses on hover.
 */
export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`}>
      <rect width="24" height="24" rx="6" fill="#6A47F5" />
      <path d="M17.1 8a6.5 6.5 0 1 0 0 8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <rect
        className="group-hover:animate-pulse motion-reduce:animate-none"
        x="13.9"
        y="10.4"
        width="2.6"
        height="3.2"
        rx="0.8"
        fill="#FFB020"
      />
    </svg>
  )
}

type BrandLogoProps = {
  size?: keyof typeof SIZES
  /** Pass null to render without a link (for example inside another link) */
  href?: string | null
  /** Set false for the mark alone, such as in tight spaces */
  showWordmark?: boolean
  className?: string
}

export default function BrandLogo({ size = 'md', href = '/', showWordmark = true, className = '' }: BrandLogoProps) {
  const s = SIZES[size]

  const content = (
    <>
      <BrandMark className={s.mark} />
      {showWordmark && (
        <span className={`font-[family-name:var(--font-display)] ${s.text} font-semibold tracking-tight text-[#F2F4FF]`}>
          code<span className="font-normal text-[#7F8BB8]">with</span>casmir
        </span>
      )}
    </>
  )

  if (href === null) {
    return (
      <span
        className={`group inline-flex items-center ${s.gap} ${className}`}
        {...(showWordmark ? {} : { role: 'img', 'aria-label': 'codewithcasmir' })}
      >
        {content}
      </span>
    )
  }

  return (
    <Link
      href={href}
      scroll={false}
      aria-label="codewithcasmir home"
      className={`group inline-flex items-center rounded-lg ${s.gap} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1020] ${className}`}
    >
      {content}
    </Link>
  )
}
