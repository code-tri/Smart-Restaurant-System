import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import {
  STAFF_COOKIE,
  readStaffCookieValue,
  roleCanAccess,
} from '@/lib/staff-session';
import type { StaffRole, StaffSession } from '@/types';

export async function getStaffSession(): Promise<StaffSession | null> {
  const jar = await cookies();
  return readStaffCookieValue(jar.get(STAFF_COOKIE)?.value);
}

// Track A job A8: real PIN session. Track B keeps calling requireStaff().
export async function requireStaff(role?: StaffRole): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session) {
    redirect('/staff/login');
  }
  if (!roleCanAccess(session.role, role)) {
    redirect('/staff/login');
  }
  return session;
}
