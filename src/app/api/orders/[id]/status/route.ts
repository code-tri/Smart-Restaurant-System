import { NextResponse } from 'next/server';

import { getStaffSession } from '@/lib/auth';
import { roleCanAccess } from '@/lib/staff-session';
import {
  canTransition,
  remainingStationIds,
  uniqueStationIds,
} from '@/lib/order-status';
import {
  orderIdSchema,
  orderStatusPatchSchema,
} from '@/lib/validators/order-status';
import { STAFF_ORDER_BY_ID_QUERY } from '@/sanity/lib/queries.a';
import type { OrderStatus, StaffRole } from '@/types';
import { getWriteClient } from '../../_lib/write-client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

const WAITER_TARGETS: readonly OrderStatus[] = [
  'approved',
  'rejected',
  'cancelled',
];
const KITCHEN_TARGETS: readonly OrderStatus[] = [
  'preparing',
  'ready',
  'served',
];

type RouteContext = {
  params: Promise<{ id: string }>;
};

function fail(status: number, code: string, message: string) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: NO_STORE }
  );
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;

  const hostHeader =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!hostHeader) return true;

  try {
    return new URL(origin).host === hostHeader.split(',')[0].trim();
  } catch {
    return false;
  }
}

function roleMaySet(role: StaffRole, to: OrderStatus): boolean {
  if (to === 'paid') return false; // Track B only, from a staff-confirmed payment.
  if (role === 'admin') {
    return WAITER_TARGETS.includes(to) || KITCHEN_TARGETS.includes(to);
  }
  if (role === 'waiter') return WAITER_TARGETS.includes(to);
  if (role === 'kitchen') return KITCHEN_TARGETS.includes(to);
  return false;
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isSameOrigin(request)) {
    return fail(403, 'FORBIDDEN', 'This request is not allowed.');
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'The request must be JSON.');
  }

  const { id: rawId } = await context.params;
  const idParsed = orderIdSchema.safeParse(rawId);
  if (!idParsed.success) {
    return fail(400, 'INVALID_ORDER', 'That order id is not valid.');
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, 'INVALID_JSON', 'The request body must be valid JSON.');
  }

  const parsed = orderStatusPatchSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, 'INVALID_REQUEST', 'The status change is not valid.');
  }

  const session = await getStaffSession();
  if (!session) {
    return fail(401, 'UNAUTHENTICATED', 'Please sign in as staff.');
  }
  if (!roleCanAccess(session.role, undefined) || !roleMaySet(session.role, parsed.data.status)) {
    return fail(403, 'FORBIDDEN', 'This role cannot set that order status.');
  }

  const writeClient = getWriteClient();
  if (!writeClient) {
    console.error('[PATCH /api/orders/:id/status] SANITY_API_WRITE_TOKEN is not set');
    return fail(500, 'SERVER_ERROR', 'Could not update the order.');
  }

  try {
    const existing = await writeClient.fetch<{
      _id: string;
      _rev: string;
      status: OrderStatus;
      orderNumber: string;
      stationIds?: Array<string | null>;
      servedStationIds?: string[];
    } | null>(STAFF_ORDER_BY_ID_QUERY, { id: idParsed.data });

    if (!existing) {
      return fail(404, 'ORDER_NOT_FOUND', 'That order was not found.');
    }

    if (existing.status === parsed.data.status) {
      return NextResponse.json(
        { order: existing, replayed: true },
        { headers: NO_STORE }
      );
    }

    if (!canTransition(existing.status, parsed.data.status)) {
      return fail(
        409,
        'INVALID_TRANSITION',
        `Cannot move an order from ${existing.status} to ${parsed.data.status}.`
      );
    }

    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { status: parsed.data.status };
    if (parsed.data.status === 'approved') patch.approvedAt = now;
    if (parsed.data.status === 'ready') patch.readyAt = now;

    if (parsed.data.status === 'served') {
      const stationIds = uniqueStationIds(existing.stationIds ?? []);
      const servedStationIds = uniqueStationIds(existing.servedStationIds ?? []);
      const stationId = parsed.data.stationId;
      const kitchenMustNameStation =
        session.role === 'kitchen' || Boolean(stationId);

      if (kitchenMustNameStation) {
        if (!stationId) {
          return fail(
            400,
            'STATION_REQUIRED',
            'Mark this station served from its kitchen screen.'
          );
        }
        if (!stationIds.includes(stationId)) {
          return fail(
            403,
            'STATION_MISMATCH',
            'This station has no dishes on that order.'
          );
        }
        if (servedStationIds.includes(stationId)) {
          return NextResponse.json(
            {
              order: {
                _id: existing._id,
                status: existing.status,
                orderNumber: existing.orderNumber,
              },
              replayed: true,
            },
            { headers: NO_STORE }
          );
        }

        const nextServed = [...servedStationIds, stationId];
        const remaining = remainingStationIds(stationIds, nextServed);
        if (remaining.length > 0) {
          const updated = await writeClient
            .patch(existing._id)
            .ifRevisionId(existing._rev)
            .set({ servedStationIds: nextServed })
            .commit();

          return NextResponse.json(
            {
              order: {
                _id: updated._id,
                status: existing.status,
                orderNumber: existing.orderNumber,
              },
              replayed: false,
              waitingForStations: remaining.length,
            },
            { headers: NO_STORE }
          );
        }

        patch.servedStationIds = nextServed;
      } else if (stationIds.length > 0) {
        patch.servedStationIds = stationIds;
      }

      patch.servedAt = now;
    }

    const updated = await writeClient
      .patch(existing._id)
      .ifRevisionId(existing._rev)
      .set(patch)
      .commit();

    return NextResponse.json(
      {
        order: {
          _id: updated._id,
          status: parsed.data.status,
          orderNumber: existing.orderNumber,
        },
        replayed: false,
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    const statusCode =
      typeof error === 'object' &&
      error !== null &&
      'statusCode' in error &&
      (error as { statusCode?: unknown }).statusCode;
    if (statusCode === 409) {
      return fail(
        409,
        'CONFLICT',
        'This order was updated by someone else. Refresh and try again.'
      );
    }
    console.error('[PATCH /api/orders/:id/status]', error);
    return fail(500, 'SERVER_ERROR', 'Could not update the order.');
  }
}
