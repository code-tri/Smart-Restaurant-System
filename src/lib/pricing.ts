import type { OrderItemInput } from '@/lib/validators/order';

/** Dish as loaded from Sanity by ORDER_DISHES_QUERY. */
export type PricingDish = {
  _id: string;
  name: string;
  price: number;
  available: boolean;
  stationId?: string | null;
  sizes: { label: string; price: number }[];
  spiceLevels: string[];
};

export type LineIssueCode =
  | 'DISH_NOT_FOUND'
  | 'DISH_UNAVAILABLE'
  | 'SIZE_REQUIRED'
  | 'SIZE_INVALID'
  | 'SPICE_INVALID';

export type LineIssue = {
  dishId: string;
  code: LineIssueCode;
  message: string;
};

export type PricedLine = {
  dishId: string;
  stationId: string;
  /** Snapshot of the dish name at order time. */
  name: string;
  size?: string;
  spice?: string;
  qty: number;
  /** Integer minor units, from Sanity only. */
  unitPrice: number;
  lineTotal: number;
  note?: string;
};

export type PricingResult =
  | {
      ok: true;
      lines: PricedLine[];
      subtotal: number;
      tax: number;
      total: number;
    }
  | { ok: false; issues: LineIssue[] };

function isMoney(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/** Tax in integer minor units. taxRateBps is basis points (1500 = 15%). */
export function computeTax(subtotal: number, taxRateBps: number): number {
  if (!Number.isInteger(taxRateBps) || taxRateBps <= 0 || taxRateBps > 10000) {
    return 0;
  }
  return Math.round((subtotal * taxRateBps) / 10000);
}

export function priceOrder(
  items: readonly OrderItemInput[],
  dishes: ReadonlyMap<string, PricingDish>,
  taxRateBps: number
): PricingResult {
  const lines: PricedLine[] = [];
  const issues: LineIssue[] = [];
  const seen = new Set<string>();

  function addIssue(dishId: string, code: LineIssueCode, message: string) {
    const key = `${dishId}:${code}`;
    if (seen.has(key)) return;
    seen.add(key);
    issues.push({ dishId, code, message });
  }

  for (const item of items) {
    const dish = dishes.get(item.dishId);

    if (!dish) {
      addIssue(item.dishId, 'DISH_NOT_FOUND', 'No longer on the menu.');
      continue;
    }

    if (!dish.available || !dish.stationId || !isMoney(dish.price)) {
      addIssue(item.dishId, 'DISH_UNAVAILABLE', 'Not available right now.');
      continue;
    }

    let unitPrice = dish.price;
    let size: string | undefined;

    if (dish.sizes.length > 0 || item.sizeLabel !== undefined) {
      if (item.sizeLabel === undefined) {
        addIssue(item.dishId, 'SIZE_REQUIRED', 'Please choose a size.');
        continue;
      }
      const match = dish.sizes.find((s) => s.label === item.sizeLabel);
      if (!match || !isMoney(match.price)) {
        addIssue(item.dishId, 'SIZE_INVALID', 'That size is no longer offered.');
        continue;
      }
      unitPrice = match.price;
      size = match.label;
    }

    let spice: string | undefined;
    if (item.spiceLevel !== undefined) {
      const match = dish.spiceLevels.find((level) => level === item.spiceLevel);
      if (!match) {
        addIssue(
          item.dishId,
          'SPICE_INVALID',
          'That spice level is no longer offered.'
        );
        continue;
      }
      spice = match;
    }

    const lineTotal = unitPrice * item.quantity;
    if (!isMoney(lineTotal)) {
      addIssue(item.dishId, 'DISH_UNAVAILABLE', 'Not available right now.');
      continue;
    }

    lines.push({
      dishId: dish._id,
      stationId: dish.stationId,
      name: dish.name,
      size,
      spice,
      qty: item.quantity,
      unitPrice,
      lineTotal,
      note: item.notes,
    });
  }

  if (issues.length > 0) return { ok: false, issues };

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const tax = computeTax(subtotal, taxRateBps);
  return { ok: true, lines, subtotal, tax, total: subtotal + tax };
}