// components/AuthGuard.tsx
'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebaseConfig';

interface AuthGuardProps {
  children: React.ReactNode;
}

export default function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  // Routes that don't require authentication or verification
  const publicRoutes = [
    '/signin',
    '/signin/email',
    '/signup',
    '/signup/email',
    '/forgot-password',
    '/',
    '/landing'
  ];

  // Routes that require authentication but not email verification
  const unverifiedAllowedRoutes = [
    '/emailverify'
  ];

  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));
  const isUnverifiedAllowedRoute = unverifiedAllowedRoutes.some(route => pathname.startsWith(route));

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      console.log('AuthGuard - Auth state changed:', currentUser?.uid || 'null');
      console.log('AuthGuard - Current pathname:', pathname);
      console.log('AuthGuard - Is public route:', isPublicRoute);
      console.log('AuthGuard - Is unverified allowed route:', isUnverifiedAllowedRoute);

      try {
        if (currentUser) {
          // Refresh user data to get latest verification status
          await currentUser.reload();
          console.log('AuthGuard - User email verified:', currentUser.emailVerified);
          
          setUser(currentUser);

          // If user is not verified and trying to access protected routes
          if (!currentUser.emailVerified && !isPublicRoute && !isUnverifiedAllowedRoute) {
            console.log('AuthGuard - Redirecting unverified user to email verification');
            router.push('/emailverify');
            setLoading(false);
            return;
          }

          // If user is verified and on verification page, redirect to dashboard
          if (currentUser.emailVerified && pathname === '/emailverify') {
            console.log('AuthGuard - Verified user on verification page, redirecting to dashboard');
            router.push('/student/dashboard');
            setLoading(false);
            return;
          }

          // If user is not verified and on public routes, allow access
          // If user is verified, allow access to all routes
          setLoading(false);

        } else {
          // No user signed in
          setUser(null);
          
          // If trying to access protected routes without authentication
          if (!isPublicRoute) {
            console.log('AuthGuard - No user, redirecting to signin');
            router.push('/signin/email');
            setLoading(false);
            return;
          }

          setLoading(false);
        }
      } catch (error) {
        console.error('AuthGuard - Error checking auth state:', error);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [pathname, router, isPublicRoute, isUnverifiedAllowedRoute]);

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // If user is not verified and trying to access protected routes, show verification required message
  if (user && !user.emailVerified && !isPublicRoute && !isUnverifiedAllowedRoute) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center text-white">
          <h2 className="text-xl font-semibold mb-4">Email Verification Required</h2>
          <p className="mb-4">Please verify your email before accessing this page.</p>
          <button
            onClick={() => router.push('/emailverify')}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
          >
            Go to Email Verification
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
