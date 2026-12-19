'use client';

import { useState } from 'react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { calculateSplit } from '@/lib/split';
import { formatMoney } from '@/lib/money';
import type { BillOrder } from '@/types/engagement';

const PEOPLE_SCHEMA = z.coerce.number().int().min(1).max(10);
const TIP_SCHEMA = z.enum(['0', '10', '15', '20']);
const TIP_OPTIONS = [0, 10, 15, 20] as const;

type BillViewProps = {
  orders: BillOrder[];
  currency: string;
};

export function BillView({ orders, currency }: BillViewProps) {
  const [people, setPeople] = useState(1);
  const [tipPercent, setTipPercent] = useState(0);

  const subtotal = orders.reduce((sum, order) => sum + order.subtotal, 0);
  const tax = orders.reduce((sum, order) => sum + order.tax, 0);
  const total = orders.reduce((sum, order) => sum + order.total, 0);
  const split = calculateSplit(total, people, tipPercent);

  return (
    <section className="space-y-5 px-4 pb-8">
      <div>
        <h1 className="text-xl font-semibold">Your bill</h1>
        <p className="text-sm text-muted-foreground">
          Items from served, unpaid orders at this table.
        </p>
      </div>

      {orders.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          There are no served, unpaid orders on this bill yet.
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order._id} className="rounded-lg border p-4">
              <h2 className="mb-3 text-sm font-semibold">{order.orderNumber}</h2>
              <ul className="space-y-3">
                {order.items.map((item, index) => (
                  <li
                    key={item._key ?? `${order._id}-${index}`}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">
                        {item.qty} × {item.name}
                      </p>
                      {[item.size, item.spice, item.note].filter(Boolean).join(' · ') ? (
                        <p className="text-xs text-muted-foreground">
                          {[item.size, item.spice, item.note].filter(Boolean).join(' · ')}
                        </p>
                      ) : null}
                    </div>
                    <span className="shrink-0 tabular-nums">
                      {formatMoney(item.unitPrice * item.qty, currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      <div className="space-y-2 border-t pt-4 text-sm">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatMoney(subtotal, currency)}</span>
        </div>
        <div className="flex justify-between">
          <span>Tax</span>
          <span className="tabular-nums">{formatMoney(tax, currency)}</span>
        </div>
        <div className="flex justify-between font-medium">
          <span>Order total</span>
          <span className="tabular-nums">{formatMoney(total, currency)}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1 text-sm font-medium">
          Split between
          <select
            className="h-10 w-full rounded-md border bg-background px-3 font-normal"
            value={people}
            onChange={(event) => {
              const parsed = PEOPLE_SCHEMA.safeParse(event.currentTarget.value);
              if (parsed.success) setPeople(parsed.data);
            }}
          >
            {Array.from({ length: 10 }, (_, index) => index + 1).map((count) => (
              <option key={count} value={count}>
                {count} {count === 1 ? 'person' : 'people'}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium">
          Tip
          <select
            className="h-10 w-full rounded-md border bg-background px-3 font-normal"
            value={tipPercent}
            onChange={(event) => {
              const parsed = TIP_SCHEMA.safeParse(event.currentTarget.value);
              if (parsed.success) setTipPercent(Number(parsed.data));
            }}
          >
            {TIP_OPTIONS.map((percent) => (
              <option key={percent} value={percent}>
                {percent}%
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-2 rounded-lg bg-muted p-4 text-sm">
        <div className="flex justify-between">
          <span>Tip ({tipPercent}%)</span>
          <span className="tabular-nums">{formatMoney(split.tip, currency)}</span>
        </div>
        <div className="flex justify-between font-semibold">
          <span>Total with tip</span>
          <span className="tabular-nums">
            {formatMoney(split.totalWithTip, currency)}
          </span>
        </div>
        <div className="border-t pt-2">
          <p className="mb-2 font-medium">Each person&apos;s share</p>
          <ul className="space-y-1">
            {split.shares.map((share, index) => (
              <li key={index} className="flex justify-between">
                <span>Person {index + 1}</span>
                <span className="tabular-nums">{formatMoney(share, currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* TODO(B4): Connect these placeholders to bill and bank-transfer flows. */}
      <div className="grid gap-3">
        <Button type="button" disabled>
          Get the bill
        </Button>
        <Button type="button" variant="outline" disabled>
          Pay by bank transfer
        </Button>
      </div>
    </section>
  );
}
