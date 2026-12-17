export interface NavItem {
  label: string;
  href: string;
}

// Track A owns this file. Add Track A guest/staff links here.
export const guestNavA: NavItem[] = [
  { label: 'Menu', href: '/menu' },
  { label: 'Cart', href: '/cart' },
];

export const staffNavA: NavItem[] = [
  { label: 'Orders', href: '/staff/orders' },
  { label: 'QR Codes', href: '/admin/qr-codes' },
];
