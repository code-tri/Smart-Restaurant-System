import type { OrderStatus, PaymentStatus } from '@/types';

export type GuestOrderItem = {
  _key?: string | null;
  name: string;
  size?: string | null;
  spice?: string | null;
  qty: number;
  /** Integer minor units, as stored by the server in A4. */
  unitPrice: number;
  note?: string | null;
  dishId?: string | null;
  slug?: string | null;
  imageUrl?: string | null;
};

export type GuestOrder = {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  subtotal: number;
  tax: number;
  total: number;
  createdAt: string;
  items: GuestOrderItem[];
};

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

type StatusMeta = { label: string; description: string; tone: Tone };

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  pending: {
    label: 'Waiting for confirmation',
    description: 'Our staff will confirm your order shortly.',
    tone: 'warning',
  },
  approved: {
    label: 'Confirmed',
    description: 'Your order is confirmed. The kitchen will start soon.',
    tone: 'info',
  },
  preparing: {
    label: 'Being prepared',
    description: 'The kitchen is cooking your order.',
    tone: 'info',
  },
  ready: {
    label: 'Ready',
    description: 'Your order is ready and will be brought to your table.',
    tone: 'success',
  },
  served: {
    label: 'Served',
    description: 'Enjoy your meal!',
    tone: 'success',
  },
  paid: {
    label: 'Paid',
    description: 'Payment received. Thank you!',
    tone: 'success',
  },
  rejected: {
    label: 'Not accepted',
    description:
      'Sorry, the restaurant could not accept this order. Please ask a member of staff.',
    tone: 'danger',
  },
  cancelled: {
    label: 'Cancelled',
    description: 'This order was cancelled.',
    tone: 'neutral',
  },
};

export const UNKNOWN_STATUS_META: StatusMeta = {
  label: 'Updating',
  description: 'Please ask a member of staff if this takes long.',
  tone: 'neutral',
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; tone: Tone }
> = {
  unpaid: { label: 'Unpaid', tone: 'neutral' },
  awaiting_confirmation: { label: 'Payment being confirmed', tone: 'warning' },
  paid: { label: 'Paid', tone: 'success' },
};

export const PROGRESS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'pending', label: 'Sent' },
  { status: 'approved', label: 'Confirmed' },
  { status: 'preparing', label: 'Cooking' },
  { status: 'ready', label: 'Ready' },
  { status: 'served', label: 'Served' },
];

/** Index of the current step, or -1 when the order has no progress (rejected, cancelled, unknown). */
export function progressIndex(status: OrderStatus): number {
  if (status === 'paid') return PROGRESS_STEPS.length - 1;
  return PROGRESS_STEPS.findIndex((step) => step.status === status);
}

/** Statuses that will still change on their own, so auto-update is worth it. */
export function isInProgress(status: OrderStatus): boolean {
  return (
    status === 'pending' ||
    status === 'approved' ||
    status === 'preparing' ||
    status === 'ready'
  );
}