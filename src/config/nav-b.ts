import type { NavItem } from './nav-a';

// Track B owns this file. Add Track B guest/staff links here.
export const guestNavB: NavItem[] = [
  { label: 'Bill', href: '/bill' },
  { label: 'Play', href: '/play' },
  { label: 'Rewards', href: '/rewards' },
];

export const staffNavB: NavItem[] = [
  { label: 'Floor', href: '/staff/floor' },
  { label: 'Analytics', href: '/admin/analytics' },
];
