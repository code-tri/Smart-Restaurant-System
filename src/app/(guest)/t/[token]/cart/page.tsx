import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, ReceiptText } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CartView } from '@/components/guest/cart/CartView';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { ServiceUnavailable } from '@/components/guest/ServiceUnavailable';
import { resolveGuestTable, tableTitle } from '@/components/guest/resolve-table';
import { client } from '@/sanity/lib/client';
import { MENU_SETTINGS_QUERY } from '@/sanity/lib/queries.a';
import type { RestaurantSettings } from '@/types';

export const metadata: Metadata = {
  title: 'Your cart',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

const FALLBACK_CURRENCY = 'USD';

type PageProps = {
  params: Promise<{ token: string }>;
};

type MenuSettings = Pick<RestaurantSettings, 'restaurantName' | 'currency'>;

export default async function GuestCartPage({ params }: PageProps) {
  const { token } = await params;

  const resolution = await resolveGuestTable(token);
  if (resolution.status === 'invalid') return <InvalidToken />;
  if (resolution.status === 'error') return <ServiceUnavailable />;
  const { table } = resolution;

  let currency = FALLBACK_CURRENCY;
  try {
    const settings = await client.fetch<MenuSettings | null>(MENU_SETTINGS_QUERY);
    if (settings?.currency) currency = settings.currency;
  } catch (error) {
    // Keep the fallback currency; never leak Sanity errors to guests.
    console.error('[cart] failed to load settings', error);
  }

  const base = `/t/${encodeURIComponent(token)}`;

  return (
    <main className="mx-auto min-h-dvh max-w-2xl pb-16">
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <Button asChild variant="ghost" size="sm">
          <Link href={`${base}/menu`}>
            <ArrowLeft className="mr-1 h-4 w-4" aria-hidden="true" />
            Menu
          </Link>
        </Button>

        <div className="min-w-0 text-center">
          <p className="truncate text-xs uppercase tracking-wide text-muted-foreground">
            {tableTitle(table)}
          </p>
          <h1 className="truncate text-base font-semibold">Your cart</h1>
        </div>

        <Button asChild variant="outline" size="sm">
          <Link href={`${base}/orders`}>
            <ReceiptText className="mr-1 h-4 w-4" aria-hidden="true" />
            Orders
          </Link>
        </Button>
      </header>

      <CartView token={token} currency={currency} />
    </main>
  );
}