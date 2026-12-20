'use client';

import { useState } from 'react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { calculateSplit } from '@/lib/split';
import { formatMoney } from '@/lib/money';
import type { BankTransferDetails, BillOrder } from '@/types/engagement';

const PEOPLE_SCHEMA = z.coerce.number().int().min(1).max(10);
const TIP_SCHEMA = z.enum(['0', '10', '15', '20']);
const TIP_OPTIONS = [0, 10, 15, 20] as const;
const ApiErrorSchema = z.object({ error: z.object({ message: z.string() }) });
const PaymentResponseSchema = z.object({ message: z.string() });

type BillViewProps = {
  orders: BillOrder[];
  currency: string;
  token: string;
  tableNumber: number;
  bankDetails: BankTransferDetails;
};

async function getApiError(response: Response, fallback: string): Promise<string> {
  try {
    const body: unknown = await response.json();
    const parsed = ApiErrorSchema.safeParse(body);
    return parsed.success ? parsed.data.error.message : fallback;
  } catch {
    return fallback;
  }
}

function CopyField({
  label,
  value,
  disabled,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="break-all font-medium">{value}</p>
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={onCopy}
      >
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  );
}

export function BillView({
  orders,
  currency,
  token,
  tableNumber,
  bankDetails,
}: BillViewProps) {
  const [people, setPeople] = useState(1);
  const [tipPercent, setTipPercent] = useState(0);
  const [billRequested, setBillRequested] = useState(false);
  const [requestingBill, setRequestingBill] = useState(false);
  const [billError, setBillError] = useState<string | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(orders[0]?._id ?? '');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const subtotal = orders.reduce((sum, order) => sum + order.subtotal, 0);
  const tax = orders.reduce((sum, order) => sum + order.tax, 0);
  const total = orders.reduce((sum, order) => sum + order.total, 0);
  const split = calculateSplit(total, people, tipPercent);
  const selectedOrder =
    orders.find((order) => order._id === selectedOrderId) ?? orders[0];
  const reference = selectedOrder
    ? `Table ${tableNumber} - ${selectedOrder.orderNumber}`
    : '';
  const hasBankDetails = Boolean(
    bankDetails.bankName.trim() &&
      bankDetails.accountTitle.trim() &&
      bankDetails.accountNumber.trim()
  );

  async function requestBill() {
    setRequestingBill(true);
    setBillError(null);
    try {
      const response = await fetch('/api/service-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, type: 'bill' }),
      });
      if (!response.ok) {
        throw new Error(
          await getApiError(response, 'Could not request the bill. Please try again.')
        );
      }
      setBillRequested(true);
    } catch (error) {
      setBillError(
        error instanceof Error ? error.message : 'Could not request the bill. Please try again.'
      );
    } finally {
      setRequestingBill(false);
    }
  }

  async function submitPayment() {
    if (!selectedOrder) return;
    setSubmittingPayment(true);
    setPaymentError(null);
    try {
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, orderId: selectedOrder._id }),
      });
      if (!response.ok) {
        throw new Error(
          await getApiError(response, 'Could not submit payment. Please try again.')
        );
      }
      const body: unknown = await response.json();
      const parsed = PaymentResponseSchema.safeParse(body);
      if (!parsed.success) {
        throw new Error('The payment response was invalid. Please refresh and try again.');
      }
      setPaymentMessage(parsed.data.message);
      setPaymentSubmitted(true);
    } catch (error) {
      setPaymentError(
        error instanceof Error ? error.message : 'Could not submit payment. Please try again.'
      );
    } finally {
      setSubmittingPayment(false);
    }
  }

  async function copyField(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setCopyError(null);
    } catch {
      setCopyError(`Could not copy ${label}. Please copy it manually.`);
    }
  }

  return (
    <section className="space-y-5 pb-2">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Your bill</h1>
        <p className="text-sm text-muted-foreground">
          Items from served orders at this table. Staff confirm every payment.
        </p>
      </div>
      {orders.some((order) => order.paymentStatus === 'awaiting_confirmation') ? (
        <p className="rounded-xl border bg-secondary px-4 py-3 text-sm">
          Bank transfer submitted. Staff will confirm once the money arrives.
        </p>
      ) : null}

      {orders.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          There are no served, unpaid orders on this bill yet.
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order._id} className="rounded-2xl border bg-card p-4">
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

      <div className="space-y-2 rounded-2xl bg-secondary p-4 text-sm">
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

      <div className="grid gap-3">
        <Button
          type="button"
          disabled={requestingBill || billRequested}
          onClick={requestBill}
        >
          {requestingBill
            ? 'Requesting bill…'
            : billRequested
              ? 'Waiter is coming with your bill'
              : 'Get the bill'}
        </Button>
        {billError ? (
          <p role="alert" className="text-sm text-destructive">
            {billError}
          </p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          disabled={orders.length === 0}
          aria-expanded={transferOpen}
          onClick={() => setTransferOpen((open) => !open)}
        >
          Pay by bank transfer
        </Button>
      </div>

      {transferOpen ? (
        <section
          role="region"
          aria-label="Bank transfer payment details"
          className="space-y-4 rounded-2xl border bg-card p-4"
        >
          <h2 className="font-semibold">Bank transfer details</h2>
          {orders.length > 1 ? (
            <>
              <p className="text-sm text-muted-foreground">
                Choose an order; each order is paid separately.
              </p>
              <label className="block space-y-1 text-sm font-medium">
                Order
                <select
                  className="h-10 w-full rounded-md border bg-background px-3 font-normal"
                  value={selectedOrder?._id ?? ''}
                  onChange={(event) => {
                    setSelectedOrderId(event.currentTarget.value);
                    setPaymentSubmitted(false);
                    setPaymentMessage(null);
                    setPaymentError(null);
                  }}
                >
                  {orders.map((order) => (
                    <option key={order._id} value={order._id}>
                      {order.orderNumber}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : null}

          {!hasBankDetails ? (
            <p className="text-sm text-muted-foreground">
              Bank transfer details are not configured. Please ask a member of staff for help.
            </p>
          ) : null}

          <div className="space-y-3">
            <CopyField
              label="Bank name"
              value={bankDetails.bankName || 'Not configured'}
              disabled={!bankDetails.bankName}
              copied={copiedField === 'Bank name'}
              onCopy={() => copyField('Bank name', bankDetails.bankName)}
            />
            <CopyField
              label="Account title"
              value={bankDetails.accountTitle || 'Not configured'}
              disabled={!bankDetails.accountTitle}
              copied={copiedField === 'Account title'}
              onCopy={() => copyField('Account title', bankDetails.accountTitle)}
            />
            <CopyField
              label="Account number / IBAN"
              value={bankDetails.accountNumber || 'Not configured'}
              disabled={!bankDetails.accountNumber}
              copied={copiedField === 'Account number / IBAN'}
              onCopy={() =>
                copyField('Account number / IBAN', bankDetails.accountNumber)
              }
            />
            <CopyField
              label="Amount due"
              value={selectedOrder ? formatMoney(selectedOrder.total, currency) : ''}
              copied={copiedField === 'Amount due'}
              onCopy={() =>
                selectedOrder &&
                copyField('Amount due', formatMoney(selectedOrder.total, currency))
              }
            />
            <CopyField
              label="Payment reference"
              value={reference}
              copied={copiedField === 'Payment reference'}
              onCopy={() => copyField('Payment reference', reference)}
            />
          </div>

          {copyError ? (
            <p role="alert" className="text-sm text-destructive">
              {copyError}
            </p>
          ) : null}
          {paymentError ? (
            <p role="alert" className="text-sm text-destructive">
              {paymentError}
            </p>
          ) : null}
          {paymentMessage ? (
            <p role="status" className="text-sm text-muted-foreground">
              {paymentMessage}
            </p>
          ) : null}
          <Button
            type="button"
            className="w-full"
            disabled={
              !selectedOrder ||
              !hasBankDetails ||
              submittingPayment ||
              paymentSubmitted
            }
            onClick={submitPayment}
          >
            {submittingPayment
              ? 'Submitting…'
              : paymentSubmitted
                ? 'Payment awaiting confirmation'
                : 'I have paid'}
          </Button>
        </section>
      ) : null}
    </section>
  );
}
