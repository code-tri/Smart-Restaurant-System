import { z } from 'zod';

export const orderIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9._-]+$/, 'Invalid order id');

export const orderStatusPatchSchema = z
  .object({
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
    stationId: z
      .string()
      .trim()
      .min(1)
      .max(128)
      .regex(/^[A-Za-z0-9._-]+$/, 'Invalid station id')
      .optional(),
  })
  .strict();

export type OrderStatusPatch = z.infer<typeof orderStatusPatchSchema>;
