import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireStaff } from '@/lib/auth';
import { canTransition } from '@/lib/order-status';
import { getWriteClient } from '@/sanity/lib/client';
import {
  PAYMENT_BY_ID_QUERY,
  PAYMENT_ORDER_BY_ID_QUERY,
} from '@/sanity/lib/queries.b';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

const idSchema = z.string().min(1).max(128).regex(/^[A-Za-z0-9._-]+$/);
const paymentSchema = z.object({
  _id: z.string(),
  _rev: z.string(),
  orderId: z.string(),
  tableId: z.string(),
  method: z.enum(['bank_transfer', 'cash', 'card']),
  status: z.enum(['awaiting_confirmation', 'confirmed']),
  amount: z.number().int().nonnegative().safe(),
  reference: z.string().nullish(),
  createdAt: z.string(),
  confirmedAt: z.string().nullish(),
  confirmedBy: z.string().nullish(),
}).strict();
const orderSchema = z.object({
  _id: z.string(),
  _rev: z.string(),
  status: z.enum([
    'pending',
    'approved',
    'preparing',
    'ready',
    'served',
    'paid',
    'rejected',
    'cancelled',
  ]),
  paymentStatus: z.enum(['unpaid', 'awaiting_confirmation', 'paid']),
}).strict();

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: NO_STORE });
}

function isConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    (error as { statusCode?: unknown }).statusCode === 409
  );
}

function confirmedResponse(alreadyConfirmed: boolean) {
  return NextResponse.json(
    {
      confirmed: !alreadyConfirmed,
      message: alreadyConfirmed
        ? 'Payment was already confirmed; no changes were made.'
        : 'Payment confirmed and order marked as paid.',
    },
    { headers: NO_STORE }
  );
}

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const parsedId = idSchema.safeParse(params.id);
  if (!parsedId.success) {
    return fail(400, 'INVALID_PAYMENT_ID', 'Payment ID is invalid.');
  }

  try {
    const staff = await requireStaff();
    const writeClient = getWriteClient();
    const rawPayment = await writeClient.fetch<unknown>(PAYMENT_BY_ID_QUERY, {
      id: parsedId.data,
    });
    if (!rawPayment) {
      return fail(404, 'PAYMENT_NOT_FOUND', 'Payment was not found.');
    }

    const parsedPayment = paymentSchema.safeParse(rawPayment);
    if (!parsedPayment.success) {
      console.error('[PATCH /api/payments/[id]/confirm] Invalid payment data returned by Sanity');
      return fail(500, 'INVALID_PAYMENT', 'The payment could not be verified.');
    }
    const payment = parsedPayment.data;
    if (payment.status === 'confirmed') {
      return confirmedResponse(true);
    }
    if (payment.method !== 'bank_transfer') {
      return fail(409, 'PAYMENT_METHOD_MISMATCH', 'This payment cannot be confirmed here.');
    }

    const rawOrder = await writeClient.fetch<unknown>(PAYMENT_ORDER_BY_ID_QUERY, {
      id: payment.orderId,
    });
    if (!rawOrder) {
      return fail(404, 'ORDER_NOT_FOUND', 'The order for this payment was not found.');
    }

    const parsedOrder = orderSchema.safeParse(rawOrder);
    if (!parsedOrder.success) {
      console.error('[PATCH /api/payments/[id]/confirm] Invalid order data returned by Sanity');
      return fail(500, 'INVALID_ORDER', 'The order could not be verified.');
    }
    const order = parsedOrder.data;
    if (order.paymentStatus !== 'awaiting_confirmation') {
      return fail(
        409,
        'ORDER_PAYMENT_MISMATCH',
        'The order is not awaiting payment confirmation.'
      );
    }
    if (!canTransition(order.status, 'paid')) {
      return fail(409, 'INVALID_STATUS_TRANSITION', 'This order cannot be marked as paid.');
    }

    const confirmedAt = new Date().toISOString();
    try {
      await writeClient
        .transaction()
        .patch(payment._id, (patch) =>
          patch.ifRevisionId(payment._rev).set({
            status: 'confirmed',
            confirmedAt,
            confirmedBy: staff.name,
          })
        )
        .patch(order._id, (patch) =>
          patch.ifRevisionId(order._rev).set({
            status: 'paid',
            paymentStatus: 'paid',
            paidAt: confirmedAt,
          })
        )
        .commit();
    } catch (error) {
      if (!isConflict(error)) throw error;

      const latestPayment = await writeClient.fetch<unknown>(PAYMENT_BY_ID_QUERY, {
        id: payment._id,
      });
      const parsedLatest = paymentSchema.safeParse(latestPayment);
      if (parsedLatest.success && parsedLatest.data.status === 'confirmed') {
        return confirmedResponse(true);
      }
      return fail(
        409,
        'PAYMENT_CHANGED',
        'The payment changed while it was being confirmed. Refresh and try again.'
      );
    }

    return confirmedResponse(false);
  } catch (error) {
    console.error('[PATCH /api/payments/[id]/confirm]', error);
    return fail(500, 'SERVER_ERROR', 'Could not confirm payment.');
  }
}
