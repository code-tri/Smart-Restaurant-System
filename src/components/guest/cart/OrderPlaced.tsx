import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/money';
import type { OrderCreatedResponse } from '@/lib/validators/order';

// A7 builds /t/[token]/order/[id]. Flip this to true when that page exists.
const ORDER_STATUS_PAGE_READY = false;

type Props = {
  token: string;
  currency: string;
  order: OrderCreatedResponse;
};

export function OrderPlaced({ token, currency, order }: Props) {
  const base = `/t/${encodeURIComponent(token)}`;

  return (
    <div className="space-y-5 px-4 py-6" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="rounded-full bg-primary/10 p-4">
          <CheckCircle2 className="h-10 w-10 text-primary" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-semibold tracking-tight">Order sent!</h2>
        <p className="text-sm text-muted-foreground">
          Our staff will confirm it shortly. Please keep this number handy.
        </p>
        <p className="rounded-lg border bg-card px-5 py-2 text-2xl font-bold tracking-wider">
          {order.orderNumber}
        </p>
      </div>

      <section
        aria-label="Order summary"
        className="space-y-3 rounded-xl border bg-card p-4 shadow-sm"
      >
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Items</dt>
            <dd className="tabular-nums">{order.itemCount}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tabular-nums">{formatMoney(order.subtotal, currency)}</dd>
          </div>
          {order.tax > 0 && (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Tax</dt>
              <dd className="tabular-nums">{formatMoney(order.tax, currency)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatMoney(order.total, currency)}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          Status: waiting for confirmation. Prices are confirmed by the restaurant.
        </p>
      </section>

      <div className="space-y-2">
        {ORDER_STATUS_PAGE_READY ? (
          <Button asChild size="lg" className="w-full">
            <Link href={`${base}/order/${encodeURIComponent(order.orderId)}`}>
              Track my order
            </Link>
          </Button>
        ) : (
          <>
            <Button size="lg" className="w-full" disabled>
              Track my order
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Live order tracking is coming soon.
            </p>
          </>
        )}
        <Button asChild variant="outline" size="lg" className="w-full">
          <Link href={`${base}/menu`}>Back to menu</Link>
        </Button>
      </div>
    </div>
  );
}