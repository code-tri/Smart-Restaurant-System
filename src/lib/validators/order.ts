import { z } from 'zod';

import type { OrderStatus } from '@/types';

export const ORDER_LIMITS = {
  maxLines: 30,
  maxQuantityPerLine: 20,
  maxTotalQuantity: 100,
  /** Keep in sync with MAX_NOTE_LENGTH in src/store/cart.ts. */
  maxNoteLength: 200,
} as const;

// Collapse whitespace, trim, cap the length, and turn "" into undefined.
const noteField = z
  .string()
  .max(2000)
  .transform((value) => {
    const cleaned = value
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, ORDER_LIMITS.maxNoteLength);
    return cleaned.length > 0 ? cleaned : undefined;
  })
  .optional();

const labelField = z.string().trim().min(1).max(80).optional();

export const orderItemInputSchema = z.object({
  dishId: z
    .string()
    .trim()
    .min(1)
    .max(128)
    .regex(/^[A-Za-z0-9._-]+$/, 'Invalid dish id'),
  quantity: z.number().int().min(1).max(ORDER_LIMITS.maxQuantityPerLine),
  sizeLabel: labelField,
  spiceLevel: labelField,
  notes: noteField,
});

// Unknown keys (unitPrice, total, ...) are stripped, never trusted.
export const orderRequestSchema = z
  .object({
    tableToken: z.string().trim().min(1).max(128),
    idempotencyKey: z
      .string()
      .regex(/^[A-Za-z0-9]{16,64}$/, 'Invalid idempotency key'),
    sessionId: z
      .string()
      .regex(/^[A-Za-z0-9_-]{8,64}$/, 'Invalid session id')
      .optional(),
    items: z.array(orderItemInputSchema).min(1).max(ORDER_LIMITS.maxLines),
    // Validated for forward compatibility; the order contract has no field for it yet.
    orderNotes: noteField,
  })
  .refine(
    (order) =>
      order.items.reduce((sum, item) => sum + item.quantity, 0) <=
      ORDER_LIMITS.maxTotalQuantity,
    {
      message: `An order can have at most ${ORDER_LIMITS.maxTotalQuantity} items`,
      path: ['items'],
    }
  );

export type OrderItemInput = z.infer<typeof orderItemInputSchema>;
export type OrderRequest = z.infer<typeof orderRequestSchema>;

export function formatIssues(error: z.ZodError): {
  path: string;
  message: string;
}[] {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

/** Body of a successful POST /api/orders (shared with the client by type only). */
export type OrderCreatedResponse = {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  /** Integer minor units, computed on the server. */
  subtotal: number;
  tax: number;
  total: number;
  itemCount: number;
  createdAt: string;
  /** true when this was a retry of an order that already existed. */
  replayed: boolean;
};