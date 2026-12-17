import type { StaffRole, StaffSession } from '@/types';

// Phase 0 stub: always returns a fake admin session.
// Track A replaces this in job A8 with real PIN-verified session cookies.
// Track B keeps calling requireStaff() so integration handshake H1 works seamlessly.
export async function requireStaff(role?: StaffRole): Promise<StaffSession> {
  return {
    id: 'stub-admin',
    name: 'Phase 0 Staff (Stub)',
    role: role ?? 'admin',
  };
}
