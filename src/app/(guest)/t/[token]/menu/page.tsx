import type { Metadata } from 'next';

import { InvalidToken } from '@/components/guest/InvalidToken';
import { ServiceUnavailable } from '@/components/guest/ServiceUnavailable';
import { MenuView } from '@/components/guest/menu/MenuView';
import type { MenuDish } from '@/components/guest/menu/menu-utils';
import { resolveGuestTable } from '@/components/guest/resolve-table';
import { client } from '@/sanity/lib/client';
import {
  MENU_CATEGORIES_QUERY,
  MENU_DISHES_QUERY,
  MENU_SETTINGS_QUERY,
} from '@/sanity/lib/queries.a';
import type { Category, RestaurantSettings } from '@/types';

export const metadata: Metadata = {
  title: 'Menu',
  robots: { index: false, follow: false },
};

// Availability and prices change often: never serve a cached menu.
export const dynamic = 'force-dynamic';

// Set to true to also show unavailable dishes (greyed out with a "Sold out" badge).
const SHOW_UNAVAILABLE = false;

const FALLBACK_CURRENCY = 'USD';

type PageProps = {
  params: Promise<{ token: string }>;
};

type MenuSettings = Pick<RestaurantSettings, 'restaurantName' | 'currency'>;

export default async function GuestMenuPage({ params }: PageProps) {
  const { token } = await params;

  const resolution = await resolveGuestTable(token);
  if (resolution.status === 'invalid') return <InvalidToken />;
  if (resolution.status === 'error') return <ServiceUnavailable />;
  let categories: Category[] = [];
  let dishes: MenuDish[] = [];
  let settings: MenuSettings | null = null;
  let loadFailed = false;

  try {
    [categories, dishes, settings] = await Promise.all([
      client.fetch<Category[]>(MENU_CATEGORIES_QUERY),
      client.fetch<MenuDish[]>(MENU_DISHES_QUERY, {
        includeUnavailable: SHOW_UNAVAILABLE,
      }),
      client.fetch<MenuSettings | null>(MENU_SETTINGS_QUERY),
    ]);
  } catch (error) {
    // Details stay in the server log. Never leak Sanity errors to guests.
    console.error('[menu] failed to load menu', error);
    loadFailed = true;
  }

  const currency = settings?.currency || FALLBACK_CURRENCY;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-xl font-semibold">Menu</h1>
      {loadFailed ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center">
          <p className="font-medium">The menu is temporarily unavailable</p>
          <p className="text-sm text-muted-foreground">
            Please refresh the page, or ask a member of staff for help.
          </p>
        </div>
      ) : (
        <MenuView
          token={token}
          categories={categories}
          dishes={dishes}
          currency={currency}
        />
      )}
    </div>
  );
}