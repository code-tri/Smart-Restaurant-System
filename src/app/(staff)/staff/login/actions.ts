'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import {
  STAFF_COOKIE,
  STAFF_SESSION_HOURS,
  createStaffCookieValue,
  homeForRole,
  matchStaffPin,
} from '@/lib/staff-session';

export async function loginStaff(formData: FormData) {
  const pin = String(formData.get('pin') ?? '').trim();
  const nextPath = String(formData.get('next') ?? '').trim();

  const role = matchStaffPin(pin);
  if (!role) {
    redirect('/staff/login?error=1');
  }

  const value = await createStaffCookieValue(role);
  if (!value) {
    redirect('/staff/login?error=config');
  }

  const jar = await cookies();
  jar.set(STAFF_COOKIE, value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: STAFF_SESSION_HOURS * 60 * 60,
  });

  const fallback = homeForRole(role);
  const safeNext =
    nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : fallback;

  if (role === 'kitchen' && !safeNext.startsWith('/kitchen')) {
    redirect('/kitchen');
  }
  if (role === 'waiter' && safeNext.startsWith('/admin')) {
    redirect('/staff/orders');
  }
  if (role === 'waiter' && safeNext.startsWith('/kitchen')) {
    redirect('/staff/orders');
  }

  redirect(safeNext || fallback);
}

export async function logoutStaff() {
  const jar = await cookies();
  jar.delete(STAFF_COOKIE);
  redirect('/staff/login');
}
