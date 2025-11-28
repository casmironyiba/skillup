// 'use server';
//
// import { cookies } from 'next/headers';
// import { redirect } from 'next/navigation';
//
// export async function logoutServerAction(userType: string) {
//   const cookieStore = await cookies();
//
//   // Clear all relevant cookies
//   cookieStore.set('token', '', { path: '/', maxAge: 0 });
//   cookieStore.set('userType', '', { path: '/', maxAge: 0 });
//   cookieStore.set('emailVerified', '', { path: '/', maxAge: 0 });
//   cookieStore.set('hasSignedIn', '', { path: '/', maxAge: 0 });
//   cookieStore.set('isActive', '', { path: '/', maxAge: 0 });
//   cookieStore.set('session', '', { path: '/', maxAge: 0 });
//
//   // Redirect accordingly
//   redirect(userType === 'admin' ? '/signin/admin' : '/signin/email');
// }
'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function logoutAction(formData: FormData) {
  const userType = formData.get('userType') as string;
    const cookieStore = await cookies();

  // Clear cookies
  cookieStore.delete('token');
  cookieStore.delete('userType');
  cookieStore.delete('emailVerified');
  cookieStore.delete('isActive');

  redirect(userType === 'admin' ? '/signin/admin' : '/signin/email');
}

