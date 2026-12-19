import { cn } from '@/lib/utils';
import type { OrderStatus, PaymentStatus } from '@/types';
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  UNKNOWN_STATUS_META,
  type Tone,
} from './order-utils';

const TONES: Record<Tone, string> = {
  neutral: 'border-border bg-muted text-muted-foreground',
  info: 'border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-400',
  success:
    'border-green-600/40 bg-green-600/10 text-green-700 dark:text-green-400',
  warning:
    'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  danger: 'border-destructive/40 bg-destructive/10 text-destructive',
};

function Pill({ tone, children }: { tone: Tone; children: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium',
        TONES[tone]
      )}
    >
      {children}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status] ?? UNKNOWN_STATUS_META;
  return <Pill tone={meta.tone}>{meta.label}</Pill>;
}

export function PaymentStatusBadge({
  paymentStatus,
}: {
  paymentStatus: PaymentStatus;
}) {
  const meta = PAYMENT_STATUS_META[paymentStatus] ?? PAYMENT_STATUS_META.unpaid;
  return <Pill tone={meta.tone}>{meta.label}</Pill>;
}