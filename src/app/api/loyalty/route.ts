import { NextResponse } from 'next/server';
import { z } from 'zod';

import {
  customerIdForPhone,
  normalizePhone,
  pointsForTotal,
} from '@/lib/loyalty';
import { getTableByToken } from '@/lib/table';
import { getWriteClient } from '@/sanity/lib/client';
import {
  CUSTOMER_BY_PHONE_QUERY,
  ENGAGEMENT_LOYALTY_QUERY,
  ENGAGEMENT_QUIZ_ANSWERS_QUERY,
  PAID_ORDER_FOR_LOYALTY_QUERY,
} from '@/sanity/lib/queries.b';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

const phoneSchema = z.string().trim().min(8).max(20);

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('lookup'),
      token: z.string().trim().min(12).max(128),
      phone: phoneSchema,
      name: z.string().trim().max(80).optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('claim'),
      token: z.string().trim().min(12).max(128),
      phone: phoneSchema,
      orderId: z.string().min(1).max(128).regex(/^[A-Za-z0-9._-]+$/),
    })
    .strict(),
  z
    .object({
      action: z.literal('quiz'),
      token: z.string().trim().min(12).max(128),
      phone: phoneSchema,
      answers: z.array(z.number().int().min(0).max(10)).max(20),
    })
    .strict(),
]);

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: NO_STORE });
}

type CustomerDoc = {
  _id: string;
  _rev: string;
  phone: string;
  name?: string;
  points: number;
  awardedOrderIds?: string[];
  quizAwarded?: boolean;
};

async function getOrCreateCustomer(
  writeClient: ReturnType<typeof getWriteClient>,
  phone: string,
  name?: string
): Promise<CustomerDoc> {
  const existing = await writeClient.fetch<CustomerDoc | null>(CUSTOMER_BY_PHONE_QUERY, {
    phone,
  });
  if (existing) {
    if (name && name !== existing.name) {
      await writeClient.patch(existing._id).set({ name }).commit();
      return { ...existing, name };
    }
    return existing;
  }

  const created = {
    _id: customerIdForPhone(phone),
    _type: 'customer' as const,
    phone,
    name: name || undefined,
    points: 0,
    awardedOrderIds: [] as string[],
    quizAwarded: false,
    createdAt: new Date().toISOString(),
  };
  await writeClient.createIfNotExists(created);
  const stored = await writeClient.fetch<CustomerDoc | null>(CUSTOMER_BY_PHONE_QUERY, {
    phone,
  });
  return stored ?? { ...created, _rev: '' };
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
    return fail(400, 'INVALID_INPUT', 'A valid table token and phone number are required.');
  }

  const phone = normalizePhone(parsed.data.phone);
  if (!phone) {
    return fail(400, 'INVALID_PHONE', 'Enter a phone number with 8 to 15 digits.');
  }

  try {
    const table = await getTableByToken(parsed.data.token);
    if (!table) {
      return fail(404, 'TABLE_NOT_FOUND', 'This table link is invalid or inactive.');
    }

    const writeClient = getWriteClient();
    const settings = await writeClient.fetch<{ pointsPerUnit?: number } | null>(
      ENGAGEMENT_LOYALTY_QUERY
    );
    const pointsPerUnit = settings?.pointsPerUnit ?? 1;

    if (parsed.data.action === 'lookup') {
      const customer = await getOrCreateCustomer(
        writeClient,
        phone,
        parsed.data.name
      );
      return NextResponse.json(
        {
          phone: customer.phone,
          name: customer.name ?? '',
          points: customer.points ?? 0,
          pointsPerUnit,
        },
        { headers: NO_STORE }
      );
    }

    const customer = await getOrCreateCustomer(writeClient, phone);

    if (parsed.data.action === 'claim') {
      const order = await writeClient.fetch<{
        _id: string;
        status: string;
        paymentStatus: string;
        total: number;
      } | null>(PAID_ORDER_FOR_LOYALTY_QUERY, {
        orderId: parsed.data.orderId,
        tableId: table._id,
      });
      if (!order) {
        return fail(404, 'ORDER_NOT_FOUND', 'That order was not found for this table.');
      }
      if (order.status !== 'paid' && order.paymentStatus !== 'paid') {
        return fail(409, 'ORDER_NOT_PAID', 'Points are added after the bill is paid.');
      }

      const awarded = customer.awardedOrderIds ?? [];
      if (awarded.includes(order._id)) {
        return NextResponse.json(
          {
            points: customer.points ?? 0,
            added: 0,
            message: 'Points for this order were already added.',
          },
          { headers: NO_STORE }
        );
      }

      const added = pointsForTotal(order.total, pointsPerUnit);
      const nextPoints = (customer.points ?? 0) + added;
      await writeClient
        .patch(customer._id)
        .set({
          points: nextPoints,
          awardedOrderIds: [...awarded, order._id],
        })
        .commit();

      return NextResponse.json(
        {
          points: nextPoints,
          added,
          message: added > 0 ? `Added ${added} points.` : 'No points for this order.',
        },
        { headers: NO_STORE }
      );
    }

    if (customer.quizAwarded) {
      return NextResponse.json(
        {
          points: customer.points ?? 0,
          added: 0,
          score: 0,
          message: 'Quiz points were already added for this phone.',
        },
        { headers: NO_STORE }
      );
    }

    if (parsed.data.action !== 'quiz') {
      return fail(400, 'INVALID_INPUT', 'Unknown loyalty action.');
    }

    const quiz = await writeClient.fetch<{
      questions: Array<{ correctIndex?: number; points?: number }>;
    } | null>(ENGAGEMENT_QUIZ_ANSWERS_QUERY);
    const questions = quiz?.questions ?? [];
    let score = 0;
    let added = 0;
    questions.forEach((question, index) => {
      if (parsed.data.action === 'quiz' && parsed.data.answers[index] === question.correctIndex) {
        score += 1;
        added += question.points ?? 0;
      }
    });

    const nextPoints = (customer.points ?? 0) + added;
    await writeClient
      .patch(customer._id)
      .set({ points: nextPoints, quizAwarded: true })
      .commit();

    return NextResponse.json(
      {
        points: nextPoints,
        added,
        score,
        total: questions.length,
        message: `You scored ${score} of ${questions.length}.`,
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    console.error('[POST /api/loyalty]', error);
    return fail(500, 'SERVER_ERROR', 'Could not update loyalty points.');
  }
}
