import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig } from './auth.config';
import { SECURITY_HEADERS } from './lib/types';
import { isEmailAllowed } from './lib/whitelist';

const { auth } = NextAuth(authConfig);

const PUBLIC_PATHS = new Set([
  '/',
  '/login',
  '/register',
  '/favicon.ico',
  '/og-image.png',
  '/apple-touch-icon.png',
]);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = Boolean(req.auth?.user);

  if (pathname.startsWith('/api/auth') || pathname === '/api/register') {
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/')) {
    if (!isLoggedIn) {
      return NextResponse.json(
        { success: false, data: null, error: 'Belum login' },
        { status: 401, headers: SECURITY_HEADERS }
      );
    }
    if (!isEmailAllowed(req.auth?.user?.email)) {
      return NextResponse.json(
        { success: false, data: null, error: 'Akun tidak diizinkan' },
        { status: 403, headers: SECURITY_HEADERS }
      );
    }
    return NextResponse.next();
  }

  const hasLoginError =
    pathname === '/login' && req.nextUrl.searchParams.has('error');
  const isAllowedUser = isLoggedIn && isEmailAllowed(req.auth?.user?.email);

  if (
    isAllowedUser &&
    (pathname === '/register' || (pathname === '/login' && !hasLoginError))
  ) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  if (!isLoggedIn && !PUBLIC_PATHS.has(pathname)) {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!api/auth|_next/static|_next/image|og-image\\.png|apple-touch-icon\\.png|favicon\\.ico).*)',
  ],
};
