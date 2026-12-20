import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { canTransition } from '@/lib/order-status';
import { paymentFail, requirePaymentStaff } from '@/lib/payments/staff-guard';
import { getWriteClient } from '@/sanity/lib/client';
import {
  OPEN_BILL_REQUESTS_BY_TABLE_QUERY,
  PAYABLE_ORDERS_BY_TABLE_QUERY,
  PAYMENT_BY_ORDER_QUERY,
  TABLE_BY_ID_QUERY,
} from '@/sanity/lib/queries.b';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

const bodySchema = z
  .object({
    tableId: z.string().min(1).max(128).regex(/^[A-Za-z0-9._-]+$/),
    method: z.enum(['cash', 'card']),
  })
  .strict();

const tableSchema = z.object({
  _id: z.string(),
  number: z.number(),
  label: z.string(),
  active: z.boolean().optional(),
});

const orderSchema = z.object({
  _id: z.string(),
  _rev: z.string(),
  orderNumber: z.string().min(1),
  total: z.number().int().nonnegative().safe(),
  status: z.literal('served'),
  paymentStatus: z.enum(['unpaid', 'awaiting_confirmation', 'paid']),
});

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

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) {
      return paymentFail(403, 'FORBIDDEN', 'This request is not allowed.');
    }
    if (!request.headers.get('content-type')?.includes('application/json')) {
      return paymentFail(415, 'UNSUPPORTED_MEDIA_TYPE', 'The request must be JSON.');
    }

    const staffResult = await requirePaymentStaff();
    if ('response' in staffResult) return staffResult.response;
    const staff = staffResult.session;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return paymentFail(400, 'INVALID_JSON', 'Request body must be valid JSON.');
    }

    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return paymentFail(
        400,
        'INVALID_INPUT',
        'A valid table and cash or card method are required.'
      );
    }

    const writeClient = getWriteClient();
    const rawTable = await writeClient.fetch<unknown>(TABLE_BY_ID_QUERY, {
      id: parsed.data.tableId,
    });
    const tableParsed = tableSchema.safeParse(rawTable);
    if (!tableParsed.success || tableParsed.data.active === false) {
      return paymentFail(404, 'TABLE_NOT_FOUND', 'That table was not found.');
    }
    const table = tableParsed.data;

    const rawOrders = await writeClient.fetch<unknown[]>(
      PAYABLE_ORDERS_BY_TABLE_QUERY,
      { tableId: table._id }
    );
    const orders = (rawOrders ?? [])
      .map((row) => orderSchema.safeParse(row))
      .filter((result) => result.success)
      .map((result) => result.data);

    if (orders.length === 0) {
      return paymentFail(
        409,
        'NOTHING_TO_PAY',
        'This table has no served unpaid orders.'
      );
    }

    const paidAt = new Date().toISOString();
    const paidOrderIds: string[] = [];

    for (const order of orders) {
      if (!canTransition(order.status, 'paid')) {
        return paymentFail(
          409,
          'INVALID_STATUS_TRANSITION',
          'This order cannot be marked as paid.'
        );
      }

      const paymentId = paymentIdForOrder(order._id);
      const reference = `Table ${table.number} - ${order.orderNumber}`;
      const existing = await writeClient.fetch<{
        _id: string;
        _rev: string;
        status: string;
      } | null>(PAYMENT_BY_ORDER_QUERY, { orderId: order._id });

      try {
        let tx = writeClient.transaction();
        if (existing) {
          tx = tx.patch(existing._id, (patch) =>
            patch.ifRevisionId(existing._rev).set({
              method: parsed.data.method,
              status: 'confirmed',
              amount: order.total,
              confirmedAt: paidAt,
              confirmedBy: staff.name,
            })
          );
        } else {
          tx = tx.createIfNotExists({
            _id: paymentId,
            _type: 'payment',
            order: { _type: 'reference', _ref: order._id },
            table: { _type: 'reference', _ref: table._id },
            method: parsed.data.method,
            status: 'confirmed',
            amount: order.total,
            reference,
            createdAt: paidAt,
            confirmedAt: paidAt,
            confirmedBy: staff.name,
          });
        }

        await tx
          .patch(order._id, (patch) =>
            patch.ifRevisionId(order._rev).set({
              status: 'paid',
              paymentStatus: 'paid',
              paidAt,
            })
          )
          .commit();
        paidOrderIds.push(order._id);
      } catch (error) {
        if (!isConflict(error)) throw error;
        const latest = await writeClient.fetch<{ status?: string } | null>(
          `*[_type == "order" && _id == $id][0]{ status }`,
          { id: order._id }
        );
        if (latest?.status === 'paid') {
          paidOrderIds.push(order._id);
          continue;
        }
        return paymentFail(
          409,
          'ORDER_CHANGED',
          'The order changed while it was being marked paid. Refresh and try again.'
        );
      }
    }

    const billRequests = await writeClient.fetch<Array<{ _id: string }>>(
      OPEN_BILL_REQUESTS_BY_TABLE_QUERY,
      { tableId: table._id }
    );
    for (const requestDoc of billRequests ?? []) {
      await writeClient
        .patch(requestDoc._id)
        .set({ status: 'resolved', resolvedAt: paidAt })
        .commit();
    }

    return NextResponse.json(
      {
        paid: true,
        method: parsed.data.method,
        orderIds: paidOrderIds,
        message: 'Payment recorded and orders marked as paid.',
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    console.error('[POST /api/payments/mark-paid]', error);
    return paymentFail(500, 'SERVER_ERROR', 'Could not mark the table as paid.');
  }
}
