import Link from 'next/link';

import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import { DishImage } from '@/components/guest/menu/DishImage';
import { spiceLabel } from '@/components/guest/menu/menu-utils';
import { LocalTime } from './LocalTime';
import { OrderStatusBadge, PaymentStatusBadge } from './OrderBadges';
import {
  ORDER_STATUS_META,
  PROGRESS_STEPS,
  UNKNOWN_STATUS_META,
  progressIndex,
  type GuestOrder,
} from './order-utils';

type Props = {
  order: GuestOrder;
  currency: string;
  highlighted?: boolean;
  detailHref?: string;
};

function Progress({ status }: { status: GuestOrder['status'] }) {
  const current = progressIndex(status);
  if (current < 0) return null;

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1" aria-hidden="true">
        {PROGRESS_STEPS.map((step, index) => (
          <div
            key={step.status}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              index <= current ? 'bg-primary' : 'bg-muted'
            )}
          />
        ))}
      </div>
      <p className="text-xs font-medium text-muted-foreground">
        Step {current + 1} of {PROGRESS_STEPS.length}:{' '}
        {PROGRESS_STEPS[current].label}
      </p>
    </div>
  );
}

export function OrderCard({
  order,
  currency,
  highlighted = false,
  detailHref,
}: Props) {
  const meta = ORDER_STATUS_META[order.status] ?? UNKNOWN_STATUS_META;

  return (
    <li
      className={cn(
        'space-y-4 rounded-xl border bg-card p-4 shadow-sm',
        highlighted && 'ring-2 ring-primary'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-wide">{order.orderNumber}</h2>
          <p className="text-xs text-muted-foreground">
            <LocalTime iso={order.createdAt} />
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge paymentStatus={order.paymentStatus} />
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm">{meta.description}</p>
        <Progress status={order.status} />
      </div>

      <ul className="divide-y rounded-lg border">
        {order.items.map((item, index) => {
          const options = [
            item.size ? `Size: ${item.size}` : null,
            item.spice ? `Spice: ${spiceLabel(item.spice)}` : null,
          ]
            .filter(Boolean)
            .join(' · ');

          return (
            <li
              key={item._key ?? `${item.name}-${index}`}
              className="flex items-start justify-between gap-3 p-3 text-sm"
            >
              <DishImage
                url={item.imageUrl}
                slug={item.slug}
                dishId={item.dishId}
                alt={item.name}
                width={160}
                className="h-14 w-14 shrink-0 rounded-lg"
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {item.qty} × {item.name}
                </p>
                {options ? (
                  <p className="text-xs text-muted-foreground">{options}</p>
                ) : null}
                {item.note ? (
                  <p className="break-words text-xs text-muted-foreground">
                    Note: {item.note}
                  </p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  {formatMoney(item.unitPrice, currency)} each
                </p>
              </div>
              <span className="shrink-0 font-medium tabular-nums">
                {formatMoney(item.unitPrice * item.qty, currency)}
              </span>
            </li>
          );
        })}
      </ul>

      <dl className="space-y-1.5 text-sm">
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
      {detailHref ? (
        <Link
          href={detailHref}
          className="inline-flex text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          View live status
        </Link>
      ) : null}
    </li>
  );
}