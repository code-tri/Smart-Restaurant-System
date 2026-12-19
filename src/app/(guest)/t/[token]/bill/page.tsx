import type { Metadata } from 'next';

import { BillView } from '@/components/engagement/BillView';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { getTableByToken } from '@/lib/table';
import { client } from '@/sanity/lib/client';
import { MENU_SETTINGS_QUERY } from '@/sanity/lib/queries.a';
import { BILL_ORDERS_BY_TABLE_QUERY } from '@/sanity/lib/queries.b';
import type { BillOrder } from '@/types/engagement';
import type { RestaurantSettings, Table } from '@/types';

export const metadata: Metadata = {
  title: 'Your bill',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

const FALLBACK_CURRENCY = 'USD';

type PageProps = {
  params: Promise<{ token: string }>;
};

type BillSettings = Pick<RestaurantSettings, 'currency'>;

export default async function GuestBillPage({ params }: PageProps) {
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

  let orders: BillOrder[];
  let currency: string;
  try {
    const [billOrders, settings] = await Promise.all([
      client.fetch<BillOrder[]>(BILL_ORDERS_BY_TABLE_QUERY, { tableId: table._id }),
      client.fetch<BillSettings | null>(MENU_SETTINGS_QUERY),
    ]);
    orders = billOrders;
    currency = settings?.currency || FALLBACK_CURRENCY;
  } catch {
    return (
      <section className="px-4 py-8 text-center">
        <h1 className="font-semibold">Your bill is temporarily unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Please refresh the page or ask a member of staff for help.
        </p>
      </section>
    );
  }

  return <BillView orders={orders} currency={currency} />;
}
