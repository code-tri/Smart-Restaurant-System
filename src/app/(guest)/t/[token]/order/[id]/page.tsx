import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';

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
import { GuestWaitingPanel } from '@/components/slots/GuestWaitingPanel';
import { client } from '@/sanity/lib/client';
import {
  GUEST_ORDER_BY_ID_QUERY,
  MENU_SETTINGS_QUERY,
} from '@/sanity/lib/queries.a';
import type { RestaurantSettings } from '@/types';

export const metadata: Metadata = {
  title: 'Order status',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

const FALLBACK_CURRENCY = 'USD';

type PageProps = {
  params: Promise<{ token: string; id: string }>;
};

type GuestOrderDetail = GuestOrder & { tableId: string | null };

export default async function GuestOrderStatusPage({ params }: PageProps) {
  const { token, id } = await params;

  const resolution = await resolveGuestTable(token);
  if (resolution.status === 'invalid') return <InvalidToken />;
  if (resolution.status === 'error') return <ServiceUnavailable />;
  const { table } = resolution;

  const freshClient = client.withConfig({ useCdn: false });
  let order: GuestOrderDetail | null = null;
  let currency = FALLBACK_CURRENCY;
  let loadFailed = false;

  try {
    const [found, settings] = await Promise.all([
      freshClient.fetch<GuestOrderDetail | null>(GUEST_ORDER_BY_ID_QUERY, { id }),
      freshClient.fetch<Pick<RestaurantSettings, 'currency'> | null>(
        MENU_SETTINGS_QUERY
      ),
    ]);
    if (found && found.tableId === table._id) {
      order = found;
    }
    if (settings?.currency) currency = settings.currency;
  } catch (error) {
    console.error('[order] failed to load order', error);
    loadFailed = true;
  }

  const base = `/t/${encodeURIComponent(token)}`;

  return (
    <main className="mx-auto min-h-dvh max-w-2xl pb-32">
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <Button asChild variant="ghost" size="sm">
          <Link href={`${base}/orders`}>
            <ArrowLeft className="mr-1 h-4 w-4" aria-hidden="true" />
            Orders
          </Link>
        </Button>
        <div className="min-w-0 text-center">
          <p className="truncate text-xs uppercase tracking-wide text-muted-foreground">
            {tableTitle(table)}
          </p>
          <h1 className="truncate text-base font-semibold">Order status</h1>
        </div>
        <span className="w-16" />
      </header>

      {loadFailed ? (
        <div className="mx-4 mt-8 space-y-3 rounded-xl border border-dashed px-6 py-12 text-center">
          <p className="font-medium">We could not load this order</p>
          <OrdersRefresh hasActive={false} />
        </div>
      ) : !order ? (
        <div className="mx-4 mt-8 space-y-3 rounded-xl border border-dashed px-6 py-12 text-center">
          <p className="font-medium">Order not found</p>
          <p className="text-sm text-muted-foreground">
            This order is not on your table, or the link is out of date.
          </p>
          <Button asChild>
            <Link href={`${base}/orders`}>Back to my orders</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4 px-4 py-2">
          <OrdersRefresh hasActive={isInProgress(order.status)} />
          <ul>
            <OrderCard order={order} currency={currency} highlighted />
          </ul>
          <GuestWaitingPanel
            orderId={order._id}
            tableToken={token}
            createdAt={order.createdAt}
          />
          {order.status === 'served' ? (
            <Button asChild size="lg" className="w-full">
              <Link href={`${base}/bill`}>Pay bill</Link>
            </Button>
          ) : null}
        </div>
      )}
    </main>
  );
}
