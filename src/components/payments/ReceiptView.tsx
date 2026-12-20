'use client';

import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/money';
import { formatReceiptText, type ReceiptModel } from '@/lib/receipt';

export function ReceiptView({ receipt }: { receipt: ReceiptModel }) {
  async function copyReceipt() {
    try {
      await navigator.clipboard.writeText(formatReceiptText(receipt));
    } catch {
      // Clipboard can fail on insecure origins; print still works.
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 print:border-0 print:p-0">
      <header className="space-y-1 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Receipt
        </p>
        <h2 className="font-serif text-2xl font-semibold">{receipt.restaurantName}</h2>
        <p className="text-sm text-muted-foreground">
          {receipt.tableLabel} · {new Date(receipt.paidAt).toLocaleString()}
        </p>
      </header>

      <div className="space-y-4">
        {receipt.orders.map((order) => (
          <article key={order._id} className="space-y-2 border-t pt-3">
            <h3 className="text-sm font-semibold">{order.orderNumber}</h3>
            <ul className="space-y-2 text-sm">
              {order.items.map((item, index) => (
                <li
                  key={item._key ?? `${order._id}-${index}`}
                  className="flex items-start justify-between gap-3"
                >
                  <span>
                    {item.qty} × {item.name}
                  </span>
                  <span className="tabular-nums">
                    {formatMoney(item.unitPrice * item.qty, receipt.currency)}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <dl className="space-y-1 border-t pt-3 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{formatMoney(receipt.subtotal, receipt.currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Tax</dt>
          <dd className="tabular-nums">{formatMoney(receipt.tax, receipt.currency)}</dd>
        </div>
        <div className="flex justify-between text-base font-semibold">
          <dt>Total paid</dt>
          <dd className="tabular-nums">{formatMoney(receipt.total, receipt.currency)}</dd>
        </div>
      </dl>

      <div className="flex gap-2 print:hidden">
        <Button type="button" className="flex-1" onClick={() => window.print()}>
          Print receipt
        </Button>
        <Button type="button" variant="outline" className="flex-1" onClick={() => void copyReceipt()}>
          Copy
        </Button>
      </div>
    </section>
  );
}
