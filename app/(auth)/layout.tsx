
import { Suspense, type ReactNode } from 'react'
import type { Metadata } from 'next'
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google'
import AuthShell from '@/components/auth/AuthShell'

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display' })
const body = DM_Sans({ subsets: ['latin'], variable: '--font-body' })

export const metadata: Metadata = {
  title: 'Sign in or create an account | codewithcasmir',
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${display.variable} ${body.variable}`}>
      {/* useSearchParams in AuthShell and the forms needs a Suspense boundary */}
      <Suspense fallback={null}>
        <AuthShell>{children}</AuthShell>
      </Suspense>
    </div>
  )
}
