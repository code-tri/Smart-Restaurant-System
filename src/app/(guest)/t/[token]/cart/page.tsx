import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CartView } from '@/components/guest/cart/CartView';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { getTableByToken } from '@/lib/table';
import { client } from '@/sanity/lib/client';
import { MENU_SETTINGS_QUERY } from '@/sanity/lib/queries.a';
import type { RestaurantSettings, Table } from '@/types';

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

function tableTitle(table: Table): string {
  const label = table.label?.trim();
  return label ? label : `Table ${table.number}`;
}

export default async function GuestCartPage({ params }: PageProps) {
  const { token } = await params;

  let table: Table | null = null;
  try {
    table = await getTableByToken(token);
  } catch {
    table = null;
  }

  if (!table) {
    return <InvalidToken />;
  }

  let currency = FALLBACK_CURRENCY;
  try {
    const settings = await client.fetch<MenuSettings | null>(MENU_SETTINGS_QUERY);
    if (settings?.currency) currency = settings.currency;
  } catch {
    // Keep the fallback currency; never leak Sanity errors to guests.
  }

  const menuHref = `/t/${encodeURIComponent(token)}/menu`;

  return (
    <main className="mx-auto min-h-dvh max-w-2xl pb-16">
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <Button asChild variant="ghost" size="sm">
          <Link href={menuHref}>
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

        {/* Spacer keeps the title centred. */}
        <div className="w-[72px]" aria-hidden="true" />
      </header>

      <CartView token={token} currency={currency} />
    </main>
  );
}