'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { AlertCircle, Loader2, ReceiptText, ShoppingBag } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useCart } from '@/hooks/useCart';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import type { OrderCreatedResponse } from '@/lib/validators/order';
import { CartLineItem } from './CartLineItem';
import { OrderPlaced } from './OrderPlaced';
import {
  OrderRequestError,
  clearAttemptKey,
  getAttemptKey,
  getSessionId,
  placeOrder,
  type OrderIssue,
} from './order-client';

type Props = {
  token: string;
  currency: string;
};

type Failure = { message: string; issues: OrderIssue[] };

// Keep in sync with ORDER_LIMITS in src/lib/validators/order.ts
// (duplicated so the client bundle does not need Zod).
const MAX_ORDER_LINES = 30;
const MAX_ORDER_ITEMS = 100;

function toFailure(error: unknown): Failure {
  if (error instanceof OrderRequestError) {
    return { message: error.message, issues: error.issues };
  }
  return {
    message: 'We could not place your order. Please try again.',
    issues: [],
  };
}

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
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [placed, setPlaced] = useState<OrderCreatedResponse | null>(null);

  // The ref blocks a second tap before React re-renders; the state drives the UI.
  const submittingRef = useRef(false);

  const base = `/t/${encodeURIComponent(token)}`;
  const menuHref = `${base}/menu`;
  const ordersHref = `${base}/orders`;
  const overLimit = items.length > MAX_ORDER_LINES || totalItems > MAX_ORDER_ITEMS;

  async function handlePlaceOrder() {
    if (submittingRef.current || items.length === 0 || overLimit) return;
    submittingRef.current = true;
    setSubmitting(true);
    setFailure(null);

    // Same cart contents => same key (kept in sessionStorage), so a retry,
    // even after a reload, can never create a second order.
    const fingerprint = items.map((i) => `${i.lineId}x${i.quantity}`).join('|');

    try {
      const idempotencyKey = getAttemptKey(token, fingerprint);
      // No prices are sent: the server recomputes everything from Sanity.
      const order = await placeOrder({
        tableToken: token,
        idempotencyKey,
        sessionId: getSessionId(),
        items: items.map((item) => ({
          dishId: item.dishId,
          quantity: item.quantity,
          sizeLabel: item.sizeLabel,
          spiceLevel: item.spiceLevel,
          notes: item.notes,
        })),
      });
      clearAttemptKey(token);
      clearCart();
      setPlaced(order);
    } catch (error) {
      setFailure(toFailure(error));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function removeFlaggedItems() {
    const flagged = new Set(failure?.issues.map((issue) => issue.dishId) ?? []);
    for (const item of items) {
      if (flagged.has(item.dishId)) removeItem(item.lineId);
    }
    clearAttemptKey(token);
    setFailure(null);
  }

  if (placed) {
    return <OrderPlaced token={token} currency={currency} order={placed} />;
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
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button asChild>
            <Link href={menuHref}>Browse the menu</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={ordersHref}>
              <ReceiptText className="mr-1.5 h-4 w-4" aria-hidden="true" />
              View my orders
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const itemName = (dishId: string) =>
    items.find((i) => i.dishId === dishId)?.name ?? 'An item';

  return (
    // A disabled fieldset also disables every button and textarea inside it
    // while the order is being sent.
    <fieldset
      disabled={submitting}
      aria-busy={submitting}
      className="min-w-0 space-y-5 px-4 py-4"
    >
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

        {overLimit && (
          <p
            role="alert"
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400"
          >
            One order can have at most {MAX_ORDER_ITEMS} items in {MAX_ORDER_LINES}{' '}
            lines. Please remove some items, then place a second order for the rest.
          </p>
        )}

        {failure && (
          <div
            role="alert"
            className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <p className="flex items-start gap-2 font-medium">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {failure.message}
            </p>
            {failure.issues.length > 0 && (
              <>
                <ul className="list-disc space-y-0.5 pl-9">
                  {failure.issues.map((issue) => (
                    <li key={`${issue.dishId}:${issue.code}`}>
                      <span className="font-medium">{itemName(issue.dishId)}:</span>{' '}
                      {issue.message}
                    </li>
                  ))}
                </ul>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="ml-9 border-destructive/40"
                  onClick={removeFlaggedItems}
                >
                  Remove these items
                </Button>
              </>
            )}
          </div>
        )}

        <div className="space-y-2 pt-1">
          <Button
            size="lg"
            className="w-full"
            disabled={submitting || overLimit}
            onClick={handlePlaceOrder}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Placing order…
              </>
            ) : failure ? (
              'Try again'
            ) : (
              'Place order'
            )}
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link
              href={menuHref}
              aria-disabled={submitting}
              tabIndex={submitting ? -1 : undefined}
              className={cn(submitting && 'pointer-events-none opacity-50')}
            >
              Add more items
            </Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link
              href={ordersHref}
              aria-disabled={submitting}
              tabIndex={submitting ? -1 : undefined}
              className={cn(submitting && 'pointer-events-none opacity-50')}
            >
              <ReceiptText className="mr-1.5 h-4 w-4" aria-hidden="true" />
              View my orders
            </Link>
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
                  clearAttemptKey(token);
                  setConfirmClear(false);
                  setFailure(null);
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
    </fieldset>
  );
}