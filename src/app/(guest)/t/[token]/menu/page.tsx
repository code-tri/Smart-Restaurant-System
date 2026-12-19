import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, ReceiptText, ShoppingBag } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { ServiceUnavailable } from '@/components/guest/ServiceUnavailable';
import { MenuView } from '@/components/guest/menu/MenuView';
import type { MenuDish } from '@/components/guest/menu/menu-utils';
import { resolveGuestTable, tableTitle } from '@/components/guest/resolve-table';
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
  const { table } = resolution;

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

  const basePath = `/t/${encodeURIComponent(token)}`;
  const title = tableTitle(table);
  const currency = settings?.currency || FALLBACK_CURRENCY;

  return (
    <main className="mx-auto min-h-dvh max-w-2xl pb-24">
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <Button asChild variant="ghost" size="sm">
          <Link href={basePath}>
            <ArrowLeft className="mr-1 h-4 w-4" aria-hidden="true" />
            Back
          </Link>
        </Button>

        <div className="min-w-0 text-center">
          {settings?.restaurantName ? (
            <p className="truncate text-xs uppercase tracking-wide text-muted-foreground">
              {settings.restaurantName}
            </p>
          ) : null}
          <h1 className="truncate text-base font-semibold">{title}</h1>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="icon" aria-label="My orders">
            <Link href={`${basePath}/orders`}>
              <ReceiptText className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`${basePath}/cart`}>
              <ShoppingBag className="mr-1 h-4 w-4" aria-hidden="true" />
              Cart
            </Link>
          </Button>
        </div>
      </header>

      {loadFailed ? (
        <div className="mx-4 mt-8 flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center">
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
    </main>
  );
}