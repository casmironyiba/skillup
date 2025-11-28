'use server'

import { cookies } from 'next/headers';

export const setUserCookies = async ({
  token,
  userType,
  emailVerified,
  isActive,
  hasSignedIn
}: {
  token: string;
  userType: string;
  emailVerified: boolean;
  isActive: boolean
  hasSignedIn: boolean
}) => {
  const cookieStore = await cookies();

  cookieStore.set('token', token, {
    httpOnly: true,
    secure: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 1 week
  });

  cookieStore.set('userType', userType, {
    httpOnly: true,
    secure: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  cookieStore.set('emailVerified', emailVerified.toString(), {
    httpOnly: true,
    secure: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  cookieStore.set('hasSignedIn', hasSignedIn.toString(), {
    httpOnly: true,
    secure: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  cookieStore.set('isActive', isActive.toString(), {
    httpOnly: true,
    secure: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });


};

