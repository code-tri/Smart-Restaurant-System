import { guestNavA, staffNavA, type NavItem } from './nav-a';
import { guestNavB, staffNavB } from './nav-b';

export type { NavItem };

export function getGuestNav(tableToken: string): NavItem[] {
  const prefix = `/t/${encodeURIComponent(tableToken)}`;
  return [...guestNavA, ...guestNavB].map((item) => ({
    label: item.label,
    href: `${prefix}${item.href}`,
  }));
}

export const staffNav: NavItem[] = [...staffNavA, ...staffNavB];
