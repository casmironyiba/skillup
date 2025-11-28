'use server';

import { cookies } from 'next/headers';
import { adminAuth } from '@/lib/firebase-services/firebaseAdminConfig';

export async function setSession(token: string) {
  try {
    await adminAuth.verifyIdToken(token);

    const cookieStore = await cookies();
    cookieStore.set({
      name: 'session',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      sameSite: 'lax',
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: 'Invalid token' };
  }
}
