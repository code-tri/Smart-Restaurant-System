import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const MAX_LINE_QUANTITY = 20;
export const MAX_NOTE_LENGTH = 200;

const STORAGE_KEY = 'smart-qr-cart';
const CART_TTL_MS = 12 * 60 * 60 * 1000; // carts older than 12 h are dropped

export type CartItem = {
  /** Deterministic: same dish + size + spice + notes => same line. */
  lineId: string;
  dishId: string;
  name: string;
  /** Integer minor units. Display only: the server recomputes prices (A4). */
  unitPrice: number;
  sizeLabel?: string;
  spiceLevel?: string;
  notes?: string;
  quantity: number;
  imageUrl?: string;
};

export type NewCartItem = Omit<CartItem, 'lineId' | 'quantity'>;

type CartEntry = { items: CartItem[]; updatedAt: number };

type CartState = {
  /** One cart per table token, so switching tables never mixes items. */
  carts: Record<string, CartEntry>;
  addItem: (token: string, item: NewCartItem, quantity?: number) => void;
  removeItem: (token: string, lineId: string) => void;
  updateQuantity: (token: string, lineId: string, quantity: number) => void;
  updateNotes: (token: string, lineId: string, notes: string) => void;
  clearCart: (token: string) => void;
};

/* ---------- pure helpers ---------- */

export function normalizeNotes(notes?: string): string | undefined {
  const cleaned = notes?.replace(/\s+/g, ' ').trim().slice(0, MAX_NOTE_LENGTH);
  return cleaned ? cleaned : undefined;
}

export function makeLineId(
  dishId: string,
  sizeLabel?: string,
  spiceLevel?: string,
  notes?: string
): string {
  return JSON.stringify([
    dishId,
    sizeLabel ?? '',
    spiceLevel ?? '',
    (normalizeNotes(notes) ?? '').toLowerCase(),
  ]);
}

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(value)));
}

export function cartTotalItems(items: readonly CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

/** Integer minor units. */
export function cartSubtotal(items: readonly CartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

function withCart(
  carts: Record<string, CartEntry>,
  token: string,
  items: CartItem[]
): Record<string, CartEntry> {
  const next = { ...carts };
  if (items.length === 0) {
    delete next[token];
  } else {
    next[token] = { items, updatedAt: Date.now() };
  }
  return next;
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) return false;
  const i = value as Record<string, unknown>;
  return (
    typeof i.lineId === 'string' &&
    typeof i.dishId === 'string' &&
    typeof i.name === 'string' &&
    typeof i.unitPrice === 'number' &&
    Number.isInteger(i.unitPrice) &&
    i.unitPrice >= 0 &&
    typeof i.quantity === 'number' &&
    Number.isInteger(i.quantity) &&
    i.quantity >= 1 &&
    i.quantity <= MAX_LINE_QUANTITY
  );
}

/* ---------- store ---------- */

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      carts: {},

      addItem: (token, item, quantity = 1) =>
        set((state) => {
          if (!Number.isInteger(item.unitPrice) || item.unitPrice < 0) {
            return state;
          }
          const current = state.carts[token]?.items ?? [];
          const notes = normalizeNotes(item.notes);
          const lineId = makeLineId(
            item.dishId,
            item.sizeLabel,
            item.spiceLevel,
            notes
          );
          const qty = clampQuantity(quantity);
          const exists = current.some((i) => i.lineId === lineId);

          const items = exists
            ? current.map((i) =>
                i.lineId === lineId
                  ? {
                      ...i,
                      unitPrice: item.unitPrice,
                      quantity: clampQuantity(i.quantity + qty),
                    }
                  : i
              )
            : [...current, { ...item, notes, lineId, quantity: qty }];

          return { carts: withCart(state.carts, token, items) };
        }),

      removeItem: (token, lineId) =>
        set((state) => {
          const current = state.carts[token]?.items;
          if (!current) return state;
          const items = current.filter((i) => i.lineId !== lineId);
          return { carts: withCart(state.carts, token, items) };
        }),

      updateQuantity: (token, lineId, quantity) =>
        set((state) => {
          const current = state.carts[token]?.items;
          if (!current) return state;
          const items =
            quantity <= 0
              ? current.filter((i) => i.lineId !== lineId)
              : current.map((i) =>
                  i.lineId === lineId
                    ? { ...i, quantity: clampQuantity(quantity) }
                    : i
                );
          return { carts: withCart(state.carts, token, items) };
        }),

      updateNotes: (token, lineId, newNotes) =>
        set((state) => {
          const current = state.carts[token]?.items;
          if (!current) return state;
          const target = current.find((i) => i.lineId === lineId);
          if (!target) return state;

          const notes = normalizeNotes(newNotes);
          const newId = makeLineId(
            target.dishId,
            target.sizeLabel,
            target.spiceLevel,
            notes
          );
          if (newId === lineId) return state;

          const twin = current.some(
            (i) => i.lineId === newId && i.lineId !== lineId
          );

          const items = twin
            ? // Another line is now identical: merge quantities into it.
              current
                .filter((i) => i.lineId !== lineId)
                .map((i) =>
                  i.lineId === newId
                    ? {
                        ...i,
                        quantity: clampQuantity(i.quantity + target.quantity),
                      }
                    : i
                )
            : current.map((i) =>
                i.lineId === lineId ? { ...i, notes, lineId: newId } : i
              );

          return { carts: withCart(state.carts, token, items) };
        }),

      clearCart: (token) =>
        set((state) => ({ carts: withCart(state.carts, token, []) })),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ carts: state.carts }),
      // Hydrated manually in useCart() after mount, so SSR and first render match.
      skipHydration: true,
      merge: (persisted, current) => {
        const stored = (persisted as { carts?: unknown } | undefined)?.carts;
        const carts: Record<string, CartEntry> = {};

        if (stored && typeof stored === 'object') {
          const now = Date.now();
          for (const [token, entry] of Object.entries(
            stored as Record<string, unknown>
          )) {
            const e = entry as Partial<CartEntry> | null;
            if (!e || typeof e.updatedAt !== 'number') continue;
            if (!Array.isArray(e.items)) continue;
            if (now - e.updatedAt > CART_TTL_MS) continue;
            const items = e.items.filter(isCartItem);
            if (items.length > 0) {
              carts[token] = { items, updatedAt: e.updatedAt };
            }
          }
        }

        return { ...current, carts: { ...carts, ...current.carts } };
      },
    }
  )
);