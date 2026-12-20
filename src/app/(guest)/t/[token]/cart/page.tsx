import type { Metadata } from 'next';

import { CartView } from '@/components/guest/cart/CartView';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { ServiceUnavailable } from '@/components/guest/ServiceUnavailable';
import { resolveGuestTable } from '@/components/guest/resolve-table';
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
  let currency = FALLBACK_CURRENCY;
  try {
    const settings = await client.fetch<MenuSettings | null>(MENU_SETTINGS_QUERY);
    if (settings?.currency) currency = settings.currency;
  } catch (error) {
    // Keep the fallback currency; never leak Sanity errors to guests.
    console.error('[cart] failed to load settings', error);
  }

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-xl font-semibold">Your cart</h1>
      <CartView token={token} currency={currency} />
    </div>
  );
}