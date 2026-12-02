import type { Metadata } from 'next'
import ResetPassword from '@/components/auth/ResetPassword'

export const metadata: Metadata = { title: 'Choose a new password | codewithcasmir' }

export default function Page() {
  return <ResetPassword />
}
