import type { Metadata } from 'next';

import { BillView } from '@/components/engagement/BillView';
import { LoyaltyClaim } from '@/components/engagement/LoyaltyClaim';
import { ReviewCard } from '@/components/engagement/ReviewCard';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { OrdersRefresh } from '@/components/guest/orders/OrdersRefresh';
import { ReceiptView } from '@/components/payments/ReceiptView';
import { ensureEngagementSettings } from '@/lib/ensure-engagement';
import { buildReceipt } from '@/lib/receipt';
import { getTableByToken } from '@/lib/table';
import { client } from '@/sanity/lib/client';
import { MENU_SETTINGS_QUERY } from '@/sanity/lib/queries.a';
import {
  BILL_ORDERS_BY_TABLE_QUERY,
  ENGAGEMENT_PAYMENT_SETTINGS_QUERY,
  PAID_ORDERS_BY_TABLE_QUERY,
  REVIEWS_BY_TABLE_QUERY,
} from '@/sanity/lib/queries.b';
import type {
  BankTransferDetails,
  BillOrder,
  ReviewRecord,
} from '@/types/engagement';
import type { RestaurantSettings, Table } from '@/types';

export const metadata: Metadata = {
  title: 'Your bill',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

const FALLBACK_CURRENCY = 'USD';
const PAID_WINDOW_HOURS = 12;

type PageProps = {
  params: Promise<{ token: string }>;
};

type BillSettings = Pick<RestaurantSettings, 'currency' | 'restaurantName'>;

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

  try {
    await ensureEngagementSettings();
  } catch (error) {
    console.error('[bill] could not ensure engagement settings', error);
  }

  let orders: BillOrder[] = [];
  let paidOrders: BillOrder[] = [];
  let reviews: ReviewRecord[] = [];
  let currency = FALLBACK_CURRENCY;
  let restaurantName = 'Smart QR Restaurant';
  let bankDetails: BankTransferDetails = {
    bankName: '',
    accountTitle: '',
    accountNumber: '',
  };

  try {
    const since = new Date(
      Date.now() - PAID_WINDOW_HOURS * 60 * 60 * 1000
    ).toISOString();
    const [billOrders, paid, reviewRows, settings, engagementSettings] =
      await Promise.all([
        client.fetch<BillOrder[]>(BILL_ORDERS_BY_TABLE_QUERY, { tableId: table._id }),
        client.fetch<BillOrder[]>(PAID_ORDERS_BY_TABLE_QUERY, {
          tableId: table._id,
          since,
        }),
        client.fetch<ReviewRecord[]>(REVIEWS_BY_TABLE_QUERY, { tableId: table._id }),
        client.fetch<BillSettings | null>(MENU_SETTINGS_QUERY),
        client.fetch<BankTransferDetails | null>(ENGAGEMENT_PAYMENT_SETTINGS_QUERY),
      ]);
    orders = billOrders ?? [];
    paidOrders = paid ?? [];
    reviews = reviewRows ?? [];
    currency = settings?.currency || FALLBACK_CURRENCY;
    restaurantName = settings?.restaurantName || restaurantName;
    bankDetails = engagementSettings ?? bankDetails;
  } catch {
    return (
      <section className="px-4 py-8 text-center">
        <h1 className="font-serif text-xl font-semibold">Your bill is temporarily unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Please refresh the page or ask a member of staff for help.
        </p>
      </section>
    );
  }

  const receipt =
    paidOrders.length > 0
      ? buildReceipt({
          restaurantName,
          tableLabel: table.label,
          tableNumber: table.number,
          currency,
          orders: paidOrders,
        })
      : null;
  const reviewOrder = paidOrders[0];
  const existingReview = reviewOrder
    ? reviews.find((review) => review.orderId === reviewOrder._id)
    : undefined;
  const waitingOnStaff = orders.some(
    (order) => order.paymentStatus === 'awaiting_confirmation'
  );

  return (
    <div className="space-y-6 pb-8">
      <OrdersRefresh hasActive={orders.length > 0 || waitingOnStaff} />

      {orders.length > 0 ? (
        <BillView
          orders={orders}
          currency={currency}
          token={token}
          tableNumber={table.number}
          bankDetails={bankDetails}
        />
      ) : null}

      {receipt ? <ReceiptView receipt={receipt} /> : null}

      {reviewOrder ? (
        <ReviewCard
          token={token}
          orderId={reviewOrder._id}
          existingRating={existingReview?.rating}
        />
      ) : null}

      {paidOrders.length > 0 ? (
        <LoyaltyClaim token={token} orderIds={paidOrders.map((order) => order._id)} />
      ) : null}

      {orders.length === 0 && paidOrders.length === 0 ? (
        <section className="rounded-2xl border border-dashed px-5 py-10 text-center">
          <h1 className="font-serif text-xl font-semibold">No bill yet</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Served orders will appear here when it is time to pay.
          </p>
        </section>
      ) : null}
    </div>
  );
}
