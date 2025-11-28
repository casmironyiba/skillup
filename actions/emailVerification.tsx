
'use server'

import { db } from '@/lib/firebaseConfig'
import { doc, updateDoc } from 'firebase/firestore'
import { redirect } from 'next/navigation'

export default async function emailVerification(userId: string) {
  if (!userId) throw new Error('Missing userId')

  const userRef = doc(db, 'users', userId)

  await updateDoc(userRef, {
    emailVerified: true,
  })

  redirect('/login?verified=true')
}

