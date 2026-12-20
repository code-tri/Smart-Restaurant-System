import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getTableByToken } from '@/lib/table';
import { getWriteClient } from '@/sanity/lib/client';
import {
  BILL_ORDER_FOR_PAYMENT_QUERY,
  PAYMENT_BY_ID_QUERY,
} from '@/sanity/lib/queries.b';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

const bodySchema = z.object({
  token: z.string().trim().min(12).max(128),
  orderId: z.string().min(1).max(128).regex(/^[A-Za-z0-9._-]+$/),
}).strict();

const orderSchema = z.object({
  _id: z.string(),
  _rev: z.string(),
  orderNumber: z.string().min(1),
  total: z.number().int().nonnegative().safe(),
  status: z.literal('served'),
  paymentStatus: z.enum(['unpaid', 'awaiting_confirmation', 'paid']),
}).strict();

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

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: NO_STORE });
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;

  const host =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!host) return true;

  try {
    return new URL(origin).host === host.split(',')[0].trim();
  } catch {
    return false;
  }
}

function isConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    (error as { statusCode?: unknown }).statusCode === 409
  );
}

function paymentIdForOrder(orderId: string): string {
  const digest = createHash('sha256').update(orderId).digest('hex');
  return `payment-${digest}`;
}

function paymentResponse(
  paymentId: string,
  orderTotal: number,
  reference: string,
  alreadySubmitted: boolean
) {
  return NextResponse.json(
    {
      paymentId,
      amount: orderTotal,
      reference,
      alreadySubmitted,
      message: alreadySubmitted
        ? 'Payment was already submitted and is awaiting staff confirmation.'
        : 'Payment submitted. It is awaiting staff confirmation.',
    },
    { status: alreadySubmitted ? 200 : 201, headers: NO_STORE }
  );
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return fail(403, 'FORBIDDEN', 'This request is not allowed.');
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'The request must be JSON.');
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, 'INVALID_INPUT', 'A valid table token and order ID are required.');
  }

  try {
    const table = await getTableByToken(parsed.data.token);
    if (!table) {
      return fail(404, 'TABLE_NOT_FOUND', 'This table link is invalid or inactive.');
    }

    const writeClient = getWriteClient();
    const rawOrder = await writeClient.fetch<unknown>(BILL_ORDER_FOR_PAYMENT_QUERY, {
      tableId: table._id,
      orderId: parsed.data.orderId,
    });
    if (!rawOrder) {
      return fail(404, 'ORDER_NOT_FOUND', 'No served order was found for this table.');
    }

    const parsedOrder = orderSchema.safeParse(rawOrder);
    if (!parsedOrder.success) {
      console.error('[POST /api/payments] Invalid order data returned by Sanity');
      return fail(500, 'INVALID_ORDER', 'The order could not be verified.');
    }
    const order = parsedOrder.data;
    const reference = `Table ${table.number} - ${order.orderNumber}`;
    const paymentId = paymentIdForOrder(order._id);

    const rawExisting = await writeClient.fetch<unknown>(PAYMENT_BY_ID_QUERY, {
      id: paymentId,
    });
    if (rawExisting) {
      const parsedExisting = paymentSchema.safeParse(rawExisting);
      if (!parsedExisting.success) {
        console.error('[POST /api/payments] Invalid existing payment data returned by Sanity');
        return fail(500, 'INVALID_PAYMENT', 'The payment could not be verified.');
      }
      const existing = parsedExisting.data;
      if (existing.orderId !== order._id || existing.tableId !== table._id) {
        return fail(409, 'PAYMENT_CONFLICT', 'A conflicting payment already exists.');
      }
      return paymentResponse(paymentId, existing.amount, existing.reference ?? reference, true);
    }

    if (order.paymentStatus !== 'unpaid') {
      return fail(
        409,
        'PAYMENT_NOT_AVAILABLE',
        'This order already has a payment awaiting confirmation or has been paid.'
      );
    }

    const createdAt = new Date().toISOString();
    const paymentDocument = {
      _id: paymentId,
      _type: 'payment',
      order: { _type: 'reference', _ref: order._id },
      table: { _type: 'reference', _ref: table._id },
      method: 'bank_transfer',
      status: 'awaiting_confirmation',
      amount: order.total,
      reference,
      createdAt,
    };

    try {
      await writeClient
        .transaction()
        .createIfNotExists(paymentDocument)
        .patch(order._id, (patch) =>
          patch.ifRevisionId(order._rev).set({ paymentStatus: 'awaiting_confirmation' })
        )
        .commit();
    } catch (error) {
      if (!isConflict(error)) throw error;

      const rawWinner = await writeClient.fetch<unknown>(PAYMENT_BY_ID_QUERY, {
        id: paymentId,
      });
      if (rawWinner) {
        const parsedWinner = paymentSchema.safeParse(rawWinner);
        if (
          parsedWinner.success &&
          parsedWinner.data.orderId === order._id &&
          parsedWinner.data.tableId === table._id
        ) {
          return paymentResponse(
            paymentId,
            parsedWinner.data.amount,
            parsedWinner.data.reference ?? reference,
            true
          );
        }
      }
      return fail(
        409,
        'ORDER_CHANGED',
        'The order changed while payment was being submitted. Please refresh and try again.'
      );
    }

    return paymentResponse(paymentId, order.total, reference, false);
  } catch (error) {
    console.error('[POST /api/payments]', error);
    return fail(500, 'SERVER_ERROR', 'Could not submit payment. Please try again.');
  }
}
