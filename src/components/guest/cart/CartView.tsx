'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ShoppingBag } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useCart } from '@/hooks/useCart';
import { formatMoney } from '@/lib/money';
import { CartLineItem } from './CartLineItem';

type Props = {
  token: string;
  currency: string;
};

// A4 flips this to true when POST /api/orders exists.
const PLACE_ORDER_ENABLED = false;

export function CartView({ token, currency }: Props) {
  const {
    items,
    totalItems,
    subtotal,
    hydrated,
    updateQuantity,
    removeItem,
    updateNotes,
    clearCart,
  } = useCart(token);
  const [confirmClear, setConfirmClear] = useState(false);

  const menuHref = `/t/${encodeURIComponent(token)}/menu`;

  function handlePlaceOrder() {
    // A4: POST /api/orders with items mapped to
    // { dish: dishId, size: sizeLabel, spice: spiceLevel, qty: quantity, note: notes }
    // plus an idempotency key. The server recomputes all prices.
  }

  if (!hydrated) {
    return (
      <div className="space-y-3 px-4 py-4" aria-busy="true" aria-label="Loading cart">
        {[0, 1, 2].map((n) => (
          <div key={n} className="h-32 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-4 mt-8 flex flex-col items-center gap-4 rounded-xl border border-dashed px-6 py-12 text-center">
        <div className="rounded-full bg-muted p-4">
          <ShoppingBag className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-lg font-semibold">Your cart is empty</p>
          <p className="text-sm text-muted-foreground">
            Pick something tasty from the menu to get started.
          </p>
        </div>
        <Button asChild>
          <Link href={menuHref}>Browse the menu</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5 px-4 py-4">
      <ul className="space-y-3">
        {items.map((item) => (
          <CartLineItem
            key={item.lineId}
            item={item}
            currency={currency}
            onQuantityChange={updateQuantity}
            onRemove={removeItem}
            onNotesChange={updateNotes}
          />
        ))}
      </ul>

      <section
        aria-labelledby="cart-summary"
        className="space-y-3 rounded-xl border bg-card p-4 shadow-sm"
      >
        <h2 id="cart-summary" className="text-base font-semibold">
          Order summary
        </h2>

        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Items</dt>
            <dd className="tabular-nums">{totalItems}</dd>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatMoney(subtotal, currency)}</dd>
          </div>
        </dl>

        <p className="text-xs text-muted-foreground">
          Final prices and taxes are confirmed when you place your order.
        </p>

        <div className="space-y-2 pt-1">
          <Button
            size="lg"
            className="w-full"
            disabled={!PLACE_ORDER_ENABLED}
            onClick={handlePlaceOrder}
          >
            Place order
          </Button>
          {!PLACE_ORDER_ENABLED && (
            <p className="text-center text-xs text-muted-foreground">
              Ordering opens soon. Your cart is saved on this device.
            </p>
          )}
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href={menuHref}>Add more items</Link>
          </Button>
        </div>

        <div className="flex justify-center pt-1">
          {confirmClear ? (
            <div className="flex gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  clearCart();
                  setConfirmClear(false);
                }}
              >
                Yes, clear cart
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmClear(false)}>
                Keep items
              </Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirmClear(true)}>
              Clear cart
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}