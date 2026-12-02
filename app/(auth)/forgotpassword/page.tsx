import type { Metadata } from 'next'
import ForgotPasswordForm from '@/components/auth/ForgotpasswordForm'

export const metadata: Metadata = { title: 'Reset your password | codewithcasmir' }

export default function Page() {
  return <ForgotPasswordForm />
}

