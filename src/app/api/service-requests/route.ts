import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getStaffSession } from '@/lib/auth';
import { getTableByToken } from '@/lib/table';
import { getWriteClient } from '@/sanity/lib/client';
import {
  OPEN_SERVICE_REQUEST_QUERY,
  SERVICE_REQUEST_BY_ID_QUERY,
} from '@/sanity/lib/queries.b';
import type { ServiceRequest } from '@/types/engagement';

const bodySchema = z.object({
  token: z.string().trim().min(12).max(128),
  type: z.enum(['waiter', 'bill']),
});

const staffActionSchema = z.object({
  id: z.string().min(1).max(128).regex(/^[A-Za-z0-9._-]+$/),
  action: z.enum(['acknowledge', 'resolve']),
}).strict();

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return errorResponse(400, 'INVALID_INPUT', 'Missing or invalid token / type.');
  }
  const { token, type } = parsed.data;

  try {
    // Table always comes from the token, never from the client.
    const table = await getTableByToken(token);
    if (!table) {
      return errorResponse(404, 'TABLE_NOT_FOUND', 'This table link is invalid or inactive.');
    }

    const writeClient = getWriteClient();

    // One open request per type per table: reuse it instead of creating a duplicate.
    const existing = await writeClient.fetch<Pick<ServiceRequest, '_id' | 'type' | 'status' | 'createdAt'> | null>(
      OPEN_SERVICE_REQUEST_QUERY,
      { tableId: table._id, type }
    );
    if (existing) {
      return NextResponse.json({ created: false, request: existing }, { status: 200 });
    }

    const created = await writeClient.create({
      _type: 'serviceRequest',
      table: { _type: 'reference', _ref: table._id },
      type,
      status: 'open',
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        created: true,
        request: { _id: created._id, type, status: 'open', createdAt: created.createdAt },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/service-requests failed', err);
    return errorResponse(500, 'SERVER_ERROR', 'Could not send your request. Please try again.');
  }
}

export async function PATCH(request: Request) {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }

  const parsed = staffActionSchema.safeParse(json);
  if (!parsed.success) {
    return errorResponse(400, 'INVALID_INPUT', 'Missing or invalid request id / action.');
  }

  try {
    const writeClient = getWriteClient();
    const existing = await writeClient.fetch<
      (Pick<ServiceRequest, '_id' | 'type' | 'status' | 'createdAt' | 'acknowledgedAt' | 'resolvedAt' | 'responseSeconds'>) | null
    >(SERVICE_REQUEST_BY_ID_QUERY, { id: parsed.data.id });

    if (!existing) {
      return errorResponse(404, 'REQUEST_NOT_FOUND', 'Service request was not found.');
    }
    if (existing.status === 'resolved') {
      return errorResponse(409, 'REQUEST_RESOLVED', 'This service request is already resolved.');
    }

    if (parsed.data.action === 'acknowledge') {
      if (existing.status === 'acknowledged') {
        return NextResponse.json({ request: existing });
      }

      const createdAt = Date.parse(existing.createdAt);
      if (!Number.isFinite(createdAt)) {
        return errorResponse(500, 'INVALID_REQUEST_DATE', 'Service request has an invalid creation time.');
      }
      const acknowledgedAt = new Date().toISOString();
      const responseSeconds = Math.max(0, Math.floor((Date.now() - createdAt) / 1000));
      const updated = await writeClient
        .patch(existing._id)
        .set({ status: 'acknowledged', acknowledgedAt, responseSeconds })
        .commit();

      return NextResponse.json({
        request: { ...existing, status: 'acknowledged', acknowledgedAt, responseSeconds, _rev: updated._rev },
      });
    }

    const resolvedAt = new Date().toISOString();
    const updated = await writeClient
      .patch(existing._id)
      .set({ status: 'resolved', resolvedAt })
      .commit();

    return NextResponse.json({
      request: { ...existing, status: 'resolved', resolvedAt, _rev: updated._rev },
    });
  } catch (err) {
    console.error('PATCH /api/service-requests failed', err);
    return errorResponse(500, 'SERVER_ERROR', 'Could not update the service request.');
  }
}
