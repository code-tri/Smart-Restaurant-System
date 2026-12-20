import { formatMoney } from '@/lib/money';
import type { BillOrder } from '@/types/engagement';

export type ReceiptOrder = BillOrder & {
  paidAt?: string | null;
  paymentMethod?: string | null;
};

export type ReceiptModel = {
  restaurantName: string;
  tableLabel: string;
  tableNumber: number;
  currency: string;
  paidAt: string;
  orders: ReceiptOrder[];
  subtotal: number;
  tax: number;
  total: number;
};

export function buildReceipt(input: {
  restaurantName: string;
  tableLabel: string;
  tableNumber: number;
  currency: string;
  orders: ReceiptOrder[];
}): ReceiptModel {
  const paidAt =
    input.orders
      .map((order) => order.paidAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1) ?? new Date().toISOString();

  return {
    restaurantName: input.restaurantName,
    tableLabel: input.tableLabel,
    tableNumber: input.tableNumber,
    currency: input.currency,
    paidAt,
    orders: input.orders,
    subtotal: input.orders.reduce((sum, order) => sum + order.subtotal, 0),
    tax: input.orders.reduce((sum, order) => sum + order.tax, 0),
    total: input.orders.reduce((sum, order) => sum + order.total, 0),
  };
}

export function formatReceiptText(receipt: ReceiptModel): string {
  const lines: string[] = [
    receipt.restaurantName,
    `${receipt.tableLabel} · Table ${receipt.tableNumber}`,
    `Paid ${new Date(receipt.paidAt).toLocaleString()}`,
    '',
  ];

  for (const order of receipt.orders) {
    lines.push(order.orderNumber);
    for (const item of order.items) {
      lines.push(
        `  ${item.qty} x ${item.name}  ${formatMoney(item.unitPrice * item.qty, receipt.currency)}`
      );
    }
    lines.push('');
  }

  lines.push(`Subtotal  ${formatMoney(receipt.subtotal, receipt.currency)}`);
  lines.push(`Tax       ${formatMoney(receipt.tax, receipt.currency)}`);
  lines.push(`Total     ${formatMoney(receipt.total, receipt.currency)}`);
  return lines.join('\n');
}
