'use client';

import { useEffect, useMemo, useState } from 'react';

import {
  cartSubtotal,
  cartTotalItems,
  useCartStore,
  type CartItem,
  type NewCartItem,
} from '@/store/cart';

// Stable reference: a new [] on every render would re-render forever.
const EMPTY_ITEMS: CartItem[] = [];

export function useCart(token: string) {
  const [hydrated, setHydrated] = useState(false);

  const storedItems = useCartStore((s) => s.carts[token]?.items);
  const addItemAction = useCartStore((s) => s.addItem);
  const removeItemAction = useCartStore((s) => s.removeItem);
  const updateQuantityAction = useCartStore((s) => s.updateQuantity);
  const updateNotesAction = useCartStore((s) => s.updateNotes);
  const clearCartAction = useCartStore((s) => s.clearCart);

  useEffect(() => {
    const persist = useCartStore.persist;
    if (persist.hasHydrated()) {
      setHydrated(true);
      return undefined;
    }
    const unsubscribe = persist.onFinishHydration(() => setHydrated(true));
    // If localStorage is blocked, hydration never finishes: fall back to an
    // in-memory cart instead of showing a loading state forever.
    Promise.resolve(persist.rehydrate()).finally(() => setHydrated(true));
    return unsubscribe;
  }, []);

  const items = hydrated && storedItems ? storedItems : EMPTY_ITEMS;
  const totalItems = useMemo(() => cartTotalItems(items), [items]);
  const subtotal = useMemo(() => cartSubtotal(items), [items]);

  const actions = useMemo(
    () => ({
      addItem: (item: NewCartItem, quantity = 1) =>
        addItemAction(token, item, quantity),
      removeItem: (lineId: string) => removeItemAction(token, lineId),
      updateQuantity: (lineId: string, quantity: number) =>
        updateQuantityAction(token, lineId, quantity),
      updateNotes: (lineId: string, notes: string) =>
        updateNotesAction(token, lineId, notes),
      clearCart: () => clearCartAction(token),
    }),
    [
      token,
      addItemAction,
      removeItemAction,
      updateQuantityAction,
      updateNotesAction,
      clearCartAction,
    ]
  );

  return { items, totalItems, subtotal, hydrated, ...actions };
}