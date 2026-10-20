import type { Metadata } from 'next'
import EmailVerify from '@/components/auth/EmailVerify'

export const metadata: Metadata = { title: 'Verify your email | codewithcasmir' }

export default function Page() {
  return <EmailVerify />
}


