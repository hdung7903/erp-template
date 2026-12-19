import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE = 'erp_session';

// Top-level system route prefixes that require authentication.
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/hrm',
  '/projects',
  '/calendar',
  '/chat',
  '/tickets',
  '/settings',
  '/profile',
  '/issues',
  '/billing',
  '/resources',
  '/notifications',
  '/timesheet',
  '/audit-logs',
];

/**
 * Server-side route guard (runs before the page renders, cannot be bypassed by
 * disabling client JS):
 *  - Unauthenticated users hitting a protected route  -> redirected to /auth/login
 *  - Authenticated users hitting an /auth/* route      -> redirected to /dashboard
 *
 * Authentication is determined by the presence of the httpOnly `erp_session` cookie
 * (set via the /api/session route handler on login).
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE);

  // Auth pages: bounce logged-in users into the system
  if (pathname.startsWith('/auth')) {
    if (hasSession) {
      const url = request.nextUrl.clone();
      url.pathname = '/dashboard';
      url.search = '';
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // Protected system pages: require a session
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + '/')
  );
  if (isProtected && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/login';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/hrm/:path*',
    '/projects/:path*',
    '/calendar/:path*',
    '/chat/:path*',
    '/tickets/:path*',
    '/settings/:path*',
    '/profile/:path*',
    '/issues/:path*',
    '/billing/:path*',
    '/resources/:path*',
    '/notifications/:path*',
    '/timesheet/:path*',
    '/audit-logs/:path*',
    '/auth/:path*',
  ],
};
