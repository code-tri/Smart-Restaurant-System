'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';

import { useCart } from '@/hooks/useCart';
import { formatMoney } from '@/lib/money';

type Props = {
  token: string;
  currency: string;
};

export function CartBar({ token, currency }: Props) {
  const { totalItems, subtotal, hydrated } = useCart(token);

  // Render nothing until the cart is loaded from storage (no hydration mismatch).
  if (!hydrated || totalItems === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <Link
        href={`/t/${encodeURIComponent(token)}/cart`}
        aria-label={`View cart, ${totalItems} ${totalItems === 1 ? 'item' : 'items'}, ${formatMoney(subtotal, currency)}`}
        className="pointer-events-auto mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-xl bg-primary px-4 py-3 text-primary-foreground shadow-lg transition active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <span className="flex items-center gap-2 font-medium">
          <span className="relative">
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-background px-1 text-[10px] font-bold leading-none text-foreground">
              {totalItems}
            </span>
          </span>
          <span className="ml-1.5">View cart</span>
        </span>
        <span className="font-semibold tabular-nums">
          {formatMoney(subtotal, currency)}
        </span>
      </Link>
    </div>
  );
}