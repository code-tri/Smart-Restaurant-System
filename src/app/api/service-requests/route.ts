import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getTableByToken } from '@/lib/table';
import { getWriteClient } from '@/sanity/lib/client';
import { OPEN_SERVICE_REQUEST_QUERY } from '@/sanity/lib/queries.b';
import type { ServiceRequest } from '@/types/engagement';

const bodySchema = z.object({
  token: z.string().trim().min(12).max(128),
  type: z.enum(['waiter', 'bill']),
});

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

  // Table always comes from the token, never from the client.
  const table = await getTableByToken(token);
  if (!table) {
    return errorResponse(404, 'TABLE_NOT_FOUND', 'This table link is invalid or inactive.');
  }

  try {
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
