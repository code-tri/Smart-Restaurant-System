import { randomInt } from 'node:crypto';
import { NextResponse } from 'next/server';

import { getTableByToken } from '@/lib/table';
import { priceOrder, type PricingDish } from '@/lib/pricing';
import {
  formatIssues,
  orderRequestSchema,
  type OrderCreatedResponse,
} from '@/lib/validators/order';
import {
  ORDER_BY_ID_QUERY,
  ORDER_DISHES_QUERY,
  ORDER_PENDING_COUNT_QUERY,
  ORDER_SETTINGS_QUERY,
} from '@/sanity/lib/queries.a';
import type { OrderStatus, PaymentStatus } from '@/types';
import { getWriteClient, type WriteClient } from './_lib/write-client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_CHARS = 64 * 1024;
// Protects staff from a flood of orders from one table.
const MAX_PENDING_PER_TABLE = 5;
const NO_STORE = { 'Cache-Control': 'no-store' };

// Contract: new orders start as pending and unpaid. Only Track B marks them paid.
const INITIAL_STATUS: OrderStatus = 'pending';
const INITIAL_PAYMENT_STATUS: PaymentStatus = 'unpaid';

// No 0/O/1/I/L so staff can read order numbers aloud.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

type StoredOrder = {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number;
  tax: number;
  total: number;
  createdAt: string;
  tableId: string | null;
  itemCount: number;
};

function fail(
  status: number,
  code: string,
  message: string,
  extra?: Record<string, unknown>
) {
  return NextResponse.json(
    { error: { code, message, ...extra } },
    { status, headers: NO_STORE }
  );
}

function makeOrderNumber(tableNumber: number): string {
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += CODE_ALPHABET.charAt(randomInt(CODE_ALPHABET.length));
  }
  return `T${tableNumber}-${code}`;
}

function isConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    (error as { statusCode?: unknown }).statusCode === 409
  );
}

/** Browsers always send Origin on POST. A different host means a cross-site request. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // not a browser cross-site request (curl, server calls)

  const hostHeader =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!hostHeader) return true;

  try {
    return new URL(origin).host === hostHeader.split(',')[0].trim();
  } catch {
    return false;
  }
}

function toBody(order: StoredOrder, replayed: boolean): OrderCreatedResponse {
  return {
    orderId: order._id,
    orderNumber: order.orderNumber,
    status: order.status,
    subtotal: order.subtotal,
    tax: order.tax,
    total: order.total,
    itemCount: order.itemCount,
    createdAt: order.createdAt,
    replayed,
  };
}

function findOrder(writeClient: WriteClient, id: string) {
  return writeClient.fetch<StoredOrder | null>(ORDER_BY_ID_QUERY, { id });
}

export async function POST(request: Request) {
  // 0. Cheap checks before reading the body.
  if (!isSameOrigin(request)) {
    return fail(403, 'FORBIDDEN', 'This request is not allowed.');
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'The request must be JSON.');
  }
  const declaredLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_CHARS) {
    return fail(413, 'PAYLOAD_TOO_LARGE', 'The order is too large.');
  }

  // 1. Read and parse the body safely.
  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return fail(400, 'INVALID_JSON', 'The request body could not be read.');
  }
  if (raw.length > MAX_BODY_CHARS) {
    return fail(413, 'PAYLOAD_TOO_LARGE', 'The order is too large.');
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, 'INVALID_JSON', 'The request body must be valid JSON.');
  }

  // 2. Validate with Zod. Unknown keys (client prices, totals) are stripped.
  const parsed = orderRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, 'INVALID_REQUEST', 'The order is not valid.', {
      details: formatIssues(parsed.error),
    });
  }
  const input = parsed.data;

  const writeClient = getWriteClient();
  if (!writeClient) {
    console.error('[POST /api/orders] SANITY_API_WRITE_TOKEN is not set');
    return fail(
      500,
      'SERVER_ERROR',
      'We could not place your order. Please ask staff for help.'
    );
  }

  try {
    // 3. The table must exist and be active.
    const table = await getTableByToken(input.tableToken);
    if (!table) {
      return fail(
        404,
        'INVALID_TABLE',
        'This table code is not valid. Please scan the QR code again.'
      );
    }

    // 4. Idempotency: the same key always maps to the same order document.
    const orderId = `order-${input.idempotencyKey}`;
    const existing = await findOrder(writeClient, orderId);
    if (existing) {
      if (existing.tableId !== table._id) {
        return fail(409, 'IDEMPOTENCY_CONFLICT', 'This order key was already used.');
      }
      return NextResponse.json(toBody(existing, true), {
        status: 200,
        headers: NO_STORE,
      });
    }

    // 5. Do not let one table flood the staff screen with unconfirmed orders.
    const pendingCount = await writeClient.fetch<number>(
      ORDER_PENDING_COUNT_QUERY,
      { tableId: table._id }
    );
    if (pendingCount >= MAX_PENDING_PER_TABLE) {
      return fail(
        429,
        'TOO_MANY_PENDING',
        'This table already has several orders waiting for confirmation. Please wait for staff, or ask them for help.'
      );
    }

    // 6. Load the real dishes and tax rate from Sanity.
    const ids = Array.from(new Set(input.items.map((item) => item.dishId)));
    const [dishList, settings] = await Promise.all([
      writeClient.fetch<PricingDish[]>(ORDER_DISHES_QUERY, { ids }),
      writeClient.fetch<{ taxRateBps?: number | null } | null>(ORDER_SETTINGS_QUERY),
    ]);
    const dishes = new Map(dishList.map((dish) => [dish._id, dish]));

    // 7. Recompute everything on the server.
    const priced = priceOrder(input.items, dishes, settings?.taxRateBps ?? 0);
    if (!priced.ok) {
      return fail(
        422,
        'ITEMS_UNAVAILABLE',
        'Some items in your cart can no longer be ordered.',
        { issues: priced.issues }
      );
    }

    // 8. Create the order (contract 3.2 field names).
    const createdAt = new Date().toISOString();
    const orderNumber = makeOrderNumber(table.number);

    const doc = {
      _id: orderId,
      _type: 'order',
      orderNumber,
      table: { _type: 'reference', _ref: table._id },
      sessionId: input.sessionId ?? `s-${input.idempotencyKey}`,
      items: priced.lines.map((line, index) => ({
        _key: `line-${index + 1}`,
        dish: { _type: 'reference', _ref: line.dishId },
        name: line.name,
        size: line.size,
        spice: line.spice,
        qty: line.qty,
        unitPrice: line.unitPrice,
        note: line.note,
        station: { _type: 'reference', _ref: line.stationId },
      })),
      subtotal: priced.subtotal,
      tax: priced.tax,
      total: priced.total,
      status: INITIAL_STATUS,
      paymentStatus: INITIAL_PAYMENT_STATUS,
      createdAt,
    };

    try {
      await writeClient.create(doc);
    } catch (error) {
      // Two identical requests raced: the other one won. Return its order.
      if (isConflict(error)) {
        const winner = await findOrder(writeClient, orderId);
        if (winner && winner.tableId === table._id) {
          return NextResponse.json(toBody(winner, true), {
            status: 200,
            headers: NO_STORE,
          });
        }
      }
      throw error;
    }

    const body201: OrderCreatedResponse = {
      orderId,
      orderNumber,
      status: INITIAL_STATUS,
      subtotal: priced.subtotal,
      tax: priced.tax,
      total: priced.total,
      itemCount: priced.lines.reduce((sum, line) => sum + line.qty, 0),
      createdAt,
      replayed: false,
    };
    return NextResponse.json(body201, { status: 201, headers: NO_STORE });
  } catch (error) {
    // Log details on the server only. Never leak them to the guest.
    console.error('[POST /api/orders]', error);
    return fail(
      500,
      'SERVER_ERROR',
      'We could not place your order. Please try again or ask staff for help.'
    );
  }
}