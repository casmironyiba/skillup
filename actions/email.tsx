'use server';

import { cookies } from 'next/headers';
import { updateUserVerificationStatus } from '@/lib/utils'; // <-- your DB function
import { getAuth, sendEmailVerification } from 'firebase/auth'

async function resendVerificationEmail(userId: string) {
  try {
    const auth = getAuth()
    const user = auth.currentUser

    if (!user || user.uid !== userId) {
      throw new Error('User not authenticated or mismatch')
    }

    // await sendEmailVerification(user)
    await sendEmailVerification(user, {
      url: `${process.env.NEXT_PUBLIC_SITE_URL}/emailverify`,
      handleCodeInApp: false,
    })
    return { success: true }
  } catch (err) {
    console.error('resendVerificationEmail error:', err)
    throw err
  }
}

async function markEmailAsVerified(userId: string) {
  // Update Firestore
  await updateUserVerificationStatus(userId); // <- mark as verified in Firestore

  const cookieStore = await cookies(); // ✅ correct

  // Set `isVerified` cookie
  cookieStore.set('isVerified', 'true', {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  // Optional: Force re-sign-in
  cookieStore.set('hasSignedIn', 'false', {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  return true;
}




export { markEmailAsVerified, resendVerificationEmail }
