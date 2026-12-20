import { NextResponse } from 'next/server';

import { getStaffSession } from '@/lib/auth';
import type { StaffSession } from '@/types';

const NO_STORE = { 'Cache-Control': 'no-store' };

export function paymentFail(status: number, code: string, message: string) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: NO_STORE }
  );
}

export async function requirePaymentStaff(): Promise<
  { session: StaffSession } | { response: NextResponse }
> {
  const session = await getStaffSession();
  if (!session) {
    return {
      response: paymentFail(401, 'UNAUTHENTICATED', 'Please sign in as staff.'),
    };
  }
  if (session.role !== 'waiter' && session.role !== 'admin') {
    return {
      response: paymentFail(
        403,
        'FORBIDDEN',
        'Only a waiter or admin can confirm payment.'
      ),
    };
  }
  return { session };
}
