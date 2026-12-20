import type { OrderStatus } from '@/types';

export const ORDER_STATUS_LIST: readonly OrderStatus[] = [
  'pending',
  'approved',
  'preparing',
  'ready',
  'served',
  'paid',
  'rejected',
  'cancelled',
] as const;

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['approved', 'rejected', 'cancelled'],
  approved: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['served'],
  served: ['paid'], // Only Track B code moves an order from served -> paid
  paid: [],
  rejected: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  const allowed = ALLOWED_ORDER_TRANSITIONS[from];
  if (!allowed) {
    return false;
  }
  return allowed.includes(to);
}

export function uniqueStationIds(
  stationIds: ReadonlyArray<string | null | undefined>
): string[] {
  return Array.from(
    new Set(stationIds.filter((id): id is string => Boolean(id && id.trim())))
  );
}

export function remainingStationIds(
  stationIds: readonly string[],
  servedStationIds: readonly string[]
): string[] {
  const served = new Set(servedStationIds);
  return uniqueStationIds(stationIds).filter((id) => !served.has(id));
}
