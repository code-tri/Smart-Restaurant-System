import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, ReceiptText, ShoppingBag } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { ServiceUnavailable } from '@/components/guest/ServiceUnavailable';
import { OrderCard } from '@/components/guest/orders/OrderCard';
import { OrdersRefresh } from '@/components/guest/orders/OrdersRefresh';
import {
  isInProgress,
  type GuestOrder,
} from '@/components/guest/orders/order-utils';
import { resolveGuestTable, tableTitle } from '@/components/guest/resolve-table';
import { client } from '@/sanity/lib/client';
import {
  MENU_SETTINGS_QUERY,
  ORDERS_BY_TABLE_QUERY,
} from '@/sanity/lib/queries.a';
import type { RestaurantSettings } from '@/types';

export const metadata: Metadata = {
  title: 'Your orders',
  robots: { index: false, follow: false },
};

// Statuses change all the time: never cache this page.
export const dynamic = 'force-dynamic';

const FALLBACK_CURRENCY = 'USD';
// Hide orders of earlier guests who sat at this table.
const ORDER_WINDOW_HOURS = 12;

type PageProps = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ placed?: string | string[] }>;
};

type MenuSettings = Pick<RestaurantSettings, 'restaurantName' | 'currency'>;

export default async function GuestOrdersPage({
  params,
  searchParams,
}: PageProps) {
  const { token } = await params;
  const query = await searchParams;
  // Only used to highlight a card that belongs to this table. Never loads data.
  const placed = typeof query.placed === 'string' ? query.placed : undefined;

  const resolution = await resolveGuestTable(token);
  if (resolution.status === 'invalid') return <InvalidToken />;
  if (resolution.status === 'error') return <ServiceUnavailable />;
  const { table } = resolution;

  // Bypass the CDN so a status change shows up on the next refresh.
  const freshClient = client.withConfig({ useCdn: false });
  const since = new Date(
    Date.now() - ORDER_WINDOW_HOURS * 60 * 60 * 1000
  ).toISOString();

  let orders: GuestOrder[] = [];
  let currency = FALLBACK_CURRENCY;
  let loadFailed = false;

  try {
    const [list, settings] = await Promise.all([
      freshClient.fetch<GuestOrder[]>(ORDERS_BY_TABLE_QUERY, {
        tableId: table._id,
        since,
      }),
      freshClient.fetch<MenuSettings | null>(MENU_SETTINGS_QUERY),
    ]);
    orders = list ?? [];
    if (settings?.currency) currency = settings.currency;
  } catch (error) {
    // Details stay in the server log. Never leak Sanity errors to guests.
    console.error('[orders] failed to load orders', error);
    loadFailed = true;
  }

  const base = `/t/${encodeURIComponent(token)}`;
  const hasActive = orders.some((order) => isInProgress(order.status));

  return (
    <main className="mx-auto min-h-dvh max-w-2xl pb-32">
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
          <h1 className="truncate text-base font-semibold">Your orders</h1>
        </div>

        <Button asChild variant="outline" size="sm">
          <Link href={`${base}/cart`}>
            <ShoppingBag className="mr-1 h-4 w-4" aria-hidden="true" />
            Cart
          </Link>
        </Button>
      </header>

      {loadFailed ? (
        <div className="mx-4 mt-8 flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
          <p className="font-medium">We could not load your orders</p>
          <p className="text-sm text-muted-foreground">
            Please try again, or ask a member of staff for help.
          </p>
          <OrdersRefresh hasActive={false} />
        </div>
      ) : orders.length === 0 ? (
        <div className="mx-4 mt-8 flex flex-col items-center gap-4 rounded-xl border border-dashed px-6 py-12 text-center">
          <div className="rounded-full bg-muted p-4">
            <ReceiptText
              className="h-8 w-8 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
          <div className="space-y-1">
            <p className="text-lg font-semibold">No orders yet</p>
            <p className="text-sm text-muted-foreground">
              Orders you place from this table will show up here.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button asChild>
              <Link href={`${base}/menu`}>Browse the menu</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`${base}/cart`}>View cart</Link>
            </Button>
          </div>
          <OrdersRefresh hasActive={false} />
        </div>
      ) : (
        <div className="space-y-4 px-4 py-2">
          <OrdersRefresh hasActive={hasActive} />

          <ul className="space-y-4">
            {orders.map((order) => (
              <OrderCard
                key={order._id}
                order={order}
                currency={currency}
                highlighted={order._id === placed}
                detailHref={`${base}/order/${encodeURIComponent(order._id)}`}
              />
            ))}
          </ul>

          <p className="text-center text-xs text-muted-foreground">
            Showing orders from the last {ORDER_WINDOW_HOURS} hours at this
            table.
          </p>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild size="lg" className="flex-1">
              <Link href={`${base}/menu`}>Order more</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="flex-1">
              <Link href={`${base}/cart`}>View cart</Link>
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}