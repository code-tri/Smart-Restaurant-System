import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { STAFF_COOKIE } from '@/lib/staff-session';

export async function GET() {
  const jar = await cookies();
  jar.delete({ name: STAFF_COOKIE, path: '/' });
  redirect('/staff/login');
}
