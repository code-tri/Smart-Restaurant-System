import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getTableByToken } from '@/lib/table';
import { getWriteClient } from '@/sanity/lib/client';
import {
  REVIEW_BY_ORDER_QUERY,
  REVIEW_ORDER_QUERY,
} from '@/sanity/lib/queries.b';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

const bodySchema = z
  .object({
    token: z.string().trim().min(12).max(128),
    orderId: z.string().min(1).max(128).regex(/^[A-Za-z0-9._-]+$/),
    rating: z.number().int().min(1).max(5),
  })
  .strict();

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: NO_STORE });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, 'INVALID_INPUT', 'A table token, order, and 1–5 rating are required.');
  }

  try {
    const table = await getTableByToken(parsed.data.token);
    if (!table) {
      return fail(404, 'TABLE_NOT_FOUND', 'This table link is invalid or inactive.');
    }

    const writeClient = getWriteClient();
    const order = await writeClient.fetch<{
      _id: string;
      status: string;
      paymentStatus: string;
    } | null>(REVIEW_ORDER_QUERY, {
      orderId: parsed.data.orderId,
      tableId: table._id,
    });

    if (!order) {
      return fail(404, 'ORDER_NOT_FOUND', 'That order was not found for this table.');
    }
    if (order.status !== 'paid' && order.paymentStatus !== 'paid') {
      return fail(409, 'ORDER_NOT_PAID', 'Please wait until the bill is marked paid.');
    }

    const existing = await writeClient.fetch<{ _id: string; rating: number } | null>(
      REVIEW_BY_ORDER_QUERY,
      { orderId: order._id }
    );
    if (existing) {
      return NextResponse.json(
        { saved: false, rating: existing.rating, message: 'This order already has a rating.' },
        { headers: NO_STORE }
      );
    }

    await writeClient.createIfNotExists({
      _id: `review-${order._id}`,
      _type: 'review',
      order: { _type: 'reference', _ref: order._id },
      table: { _type: 'reference', _ref: table._id },
      rating: parsed.data.rating,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(
      { saved: true, rating: parsed.data.rating, message: 'Thank you for the rating.' },
      { status: 201, headers: NO_STORE }
    );
  } catch (error) {
    console.error('[POST /api/reviews]', error);
    return fail(500, 'SERVER_ERROR', 'Could not save the rating. Please try again.');
  }
}
