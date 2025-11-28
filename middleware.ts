import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const token = request.cookies.get("token")?.value;
  const userType = request.cookies.get("userType")?.value;
  const emailVerified = request.cookies.get("emailVerified")?.value === 'true';
  const isActive = request.cookies.get("isActive")?.value === 'true';
  const hasSignedIn = request.cookies.get('hasSignedIn')?.value === 'true';
  const hasReported = request.cookies.get('reported')?.value === 'true';

  // 🛡️ ADMIN OVERRIDE: Force admin to be treated as active
  const effectiveIsActive = userType === 'admin' ? true : isActive;

  // Define ALL route categories at the top
  const isPublicPath = [
    '/',
    '/landing',
    '/signin/email',
    '/signup/email',
    '/signin/admin',
    '/signup/admin',
    '/forgot-password'
  ].includes(path);

  const isEmailVerifyPath = path === '/emailverify';
  const isInactivePath = path === '/inactive';
  const isProtectedPath = 
    path.startsWith('/admin') ||
    path.startsWith('/instructor') ||
    path.startsWith('/student');

  console.log("=== MIDDLEWARE DEBUG ===");
  console.log("Path:", path);
  console.log("Token exists:", !!token);
  console.log("UserType:", userType);
  console.log("EmailVerified:", emailVerified);
  console.log("IsActive:", isActive);
  console.log("EffectiveIsActive:", effectiveIsActive); // Show the override
  console.log("HasSignedIn:", hasSignedIn);
  console.log("Route checks:", {
    isPublicPath,
    isEmailVerifyPath,
    isInactivePath,
    isProtectedPath
  });
  console.log("========================");

  // 🛡️ ADMIN SPECIAL HANDLING - Complete bypass for admins
  if (userType === 'admin') {
    console.log("🛡️ ADMIN DETECTED - Full bypass mode");
    
    // If no token, redirect admin to admin signin
    if (!token) {
      console.log("🛡️ Admin without token, redirecting to admin signin");
      return NextResponse.redirect(new URL('/signin/admin', request.url));
    }
    
    // Admin accessing admin routes - always allow
    if (path.startsWith('/admin')) {
      console.log("🛡️ Admin accessing admin routes - allowed");
      const response = NextResponse.next();
      response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      return response;
    }
    
    // Admin on public pages - redirect to admin dashboard if verified
    if (isPublicPath && emailVerified && hasSignedIn) {
      console.log("🛡️ Admin on public page, redirecting to admin dashboard");
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
    
    // Admin on email verify page - redirect to dashboard if verified
    if (isEmailVerifyPath && emailVerified && hasSignedIn) {
      console.log("🛡️ Admin on emailverify page, redirecting to admin dashboard");
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
    
    // Admin on inactive page - redirect to dashboard
    if (isInactivePath) {
      console.log("🛡️ Admin on inactive page, redirecting to admin dashboard");
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
    
    // Allow other admin requests
    console.log("🛡️ Allowing admin request to:", path);
    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    return response;
  }

  // 🚨 NON-ADMIN USER LOGIC STARTS HERE
  console.log("👤 Processing non-admin user logic");

  // Check if user is inactive (non-admins only) - use effectiveIsActive
  const isUserInactive = token && userType && (
    effectiveIsActive === false || 
    request.cookies.get("isActive")?.value === 'false' ||
    request.cookies.get("isActive")?.value === '' ||
    !request.cookies.get("isActive")?.value
  );
  
  console.log("🚨 INACTIVE CHECK:", {
    hasToken: !!token,
    hasUserType: !!userType,
    userType: userType,
    isActiveValue: effectiveIsActive,
    rawCookieValue: request.cookies.get("isActive")?.value,
    isUserInactive
  });

  // 1. Handle inactive users first
  if (isUserInactive && !isInactivePath && !isPublicPath) {
    console.log("🚨 Redirecting inactive user to /inactive");
    const redirectUrl = new URL('/inactive', request.url);
    const response = NextResponse.redirect(redirectUrl);
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    return response;
  }

  // 2. Allow inactive users on public pages (for signin/signup)
  if (isUserInactive && isPublicPath) {
    console.log("👤 Allowing inactive user on public path");
    return NextResponse.next();
  }

  // 3. Allow inactive users on inactive page
  if (isInactivePath && isUserInactive) {
    console.log("👤 Allowing access to inactive page");
    return NextResponse.next();
  }

  // 4. If user became active while on inactive page, redirect to dashboard
  if (isInactivePath && token && userType && emailVerified && effectiveIsActive && hasSignedIn) {
    console.log("👤 User became active, redirecting from inactive page");
    
    let redirectPath = '/signin/email'; // Default fallback
    
    if (userType === 'instructor') {
      redirectPath = '/instructor/dashboard';
    } else if (userType === 'student') {
      redirectPath = '/student/dashboard';
    }
    
    console.log("👤 Redirecting to:", redirectPath);
    const response = NextResponse.redirect(new URL(redirectPath, request.url));
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    return response;
  }

  // 5. If no token, redirect to signin (except public paths and inactive page)
  if (!token && !isPublicPath && !isEmailVerifyPath && !isInactivePath) {
    console.log("👤 No token, redirecting to signin");
    return NextResponse.redirect(new URL('/signin/email', request.url));
  }

  // 6. Email verification enforcement (only for active users)
  if (token && userType && effectiveIsActive) {
    // If user is not verified and trying to access protected routes
    if (!emailVerified && isProtectedPath) {
      console.log("👤 Unverified user accessing protected route, redirecting to emailverify");
      return NextResponse.redirect(new URL('/emailverify', request.url));
    }

    // If user is verified but on email verify page, redirect to dashboard
    if (emailVerified && isEmailVerifyPath && hasSignedIn) {
      console.log("👤 Verified user on emailverify page, redirecting to dashboard");
      if (userType === 'instructor') {
        return NextResponse.redirect(new URL('/instructor/dashboard', request.url));
      }
      if (userType === 'student') {
        return NextResponse.redirect(new URL('/student/dashboard', request.url));
      }
    }
  }

  // 7. Redirect verified users from public pages to their dashboards
  if (isPublicPath && token && userType && emailVerified && effectiveIsActive && hasSignedIn) {
    console.log("👤 Verified user on public path, redirecting to dashboard");
    if (userType === 'instructor') {
      return NextResponse.redirect(new URL('/instructor/dashboard', request.url));
    }
    if (userType === 'student') {
      return NextResponse.redirect(new URL('/student/dashboard', request.url));
    }
  }

  // 8. Protect instructor routes
  if (path.startsWith('/instructor') && token && userType !== 'instructor') {
    console.log("👤 Non-instructor accessing instructor route");
    return NextResponse.redirect(new URL('/signin/email', request.url));
  }

  // 9. Protect student routes
  if (path.startsWith('/student') && token && userType !== 'student') {
    console.log("👤 Non-student accessing student route");
    return NextResponse.redirect(new URL('/signin/email', request.url));
  }

  // 10. If someone without token tries to access inactive page
  if (isInactivePath && !token) {
    console.log("👤 No token on inactive page, redirecting to signin");
    return NextResponse.redirect(new URL('/signin/email', request.url));
  }

  // 11. Allow all other requests
  console.log("✅ Allowing request to:", path);
  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  return response;
}

export const config = {
  matcher: [
    // '/',
    '/landing',
    '/signin/:path*',
    '/signup/:path*',
    '/emailverify',
    '/inactive',
    '/admin/:path*',
    '/instructor/:path*',
    '/student/:path*',
    '/forgot-password'
  ]
}

