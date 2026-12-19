import { NextResponse, type NextRequest } from 'next/server';

import {
  STAFF_COOKIE,
  readStaffCookieValue,
  roleCanAccess,
} from '@/lib/staff-session';
import type { StaffRole } from '@/types';

function requiredRole(pathname: string): StaffRole | undefined {
  if (pathname.startsWith('/kitchen')) return 'kitchen';
  if (pathname.startsWith('/admin')) return 'admin';
  return undefined;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname === '/staff/login' ||
    pathname.startsWith('/staff/login/') ||
    pathname === '/staff/logout'
  ) {
    return NextResponse.next();
  }

  const needsAuth =
    pathname.startsWith('/staff') ||
    pathname.startsWith('/kitchen') ||
    pathname.startsWith('/admin');

  if (!needsAuth) return NextResponse.next();

  const session = await readStaffCookieValue(
    request.cookies.get(STAFF_COOKIE)?.value
  );

  if (!session || !roleCanAccess(session.role, requiredRole(pathname))) {
    const login = new URL('/staff/login', request.url);
    login.searchParams.set('next', pathname);
    return NextResponse.redirect(login);
  }

  if (pathname.startsWith('/staff') && session.role === 'kitchen') {
    return NextResponse.redirect(new URL('/kitchen', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/staff/:path*', '/kitchen/:path*', '/admin/:path*'],
};
