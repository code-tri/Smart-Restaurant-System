'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { formatMoney } from '@/lib/money';
import { STAFF_ORDERS_QUERY } from '@/sanity/lib/queries.a';
import type { OrderStatus } from '@/types';

type StaffOrderItem = {
  _key?: string;
  name: string;
  size?: string;
  spice?: string;
  qty: number;
  note?: string;
  stationName?: string;
};

type StaffOrder = {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: string;
  total: number;
  createdAt: string;
  tableLabel: string;
  tableNumber?: number;
  items: StaffOrderItem[];
};

const CURRENCY = 'USD';

async function patchStatus(id: string, status: OrderStatus) {
  const response = await fetch(`/api/orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof result === 'object' &&
      result !== null &&
      'error' in result &&
      typeof result.error === 'object' &&
      result.error !== null &&
      'message' in result.error &&
      typeof result.error.message === 'string'
        ? result.error.message
        : 'Could not update the order.';
    throw new Error(message);
  }
}

function OrderTicket({
  order,
  busy,
  onAction,
}: {
  order: StaffOrder;
  busy: boolean;
  onAction: (id: string, status: OrderStatus) => void;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle>{order.orderNumber}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {order.tableLabel}
            {order.tableNumber ? ` · Table ${order.tableNumber}` : ''}
          </p>
        </div>
        <Badge variant={order.status === 'pending' ? 'default' : 'outline'}>
          {order.status}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-2 text-sm">
          {order.items.map((item, index) => (
            <li key={item._key ?? `${item.name}-${index}`}>
              <p className="font-medium">
                {item.qty} × {item.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {[item.stationName, item.size, item.spice, item.note]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </li>
          ))}
        </ul>
        <p className="text-sm font-medium tabular-nums">
          {formatMoney(order.total, CURRENCY)}
        </p>
        {order.status === 'pending' ? (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={busy}
              onClick={() => onAction(order._id, 'approved')}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => onAction(order._id, 'rejected')}
            >
              Reject
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function StaffOrdersBoard() {
  const { data, error } = useLiveQuery<StaffOrder[]>(STAFF_ORDERS_QUERY);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function onAction(id: string, status: OrderStatus) {
    setActionError(null);
    setBusyId(id);
    try {
      await patchStatus(id, status);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update the order.');
    } finally {
      setBusyId(null);
    }
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Could not load orders. Refresh the page or check Sanity.
      </p>
    );
  }
  if (!data) {
    return <p className="text-sm text-muted-foreground">Loading orders…</p>;
  }

  const pending = data.filter((order) => order.status === 'pending');
  const active = data.filter((order) => order.status !== 'pending');

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        <p className="text-sm text-muted-foreground">
          Pending orders refresh every 3 seconds. Approve or reject in one tap.
        </p>
      </header>

      {actionError ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {actionError}
        </p>
      ) : null}

      <div className="space-y-3">
        <h2 className="text-lg font-medium">Waiting for approval ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-muted-foreground">No pending orders.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pending.map((order) => (
              <OrderTicket
                key={order._id}
                order={order}
                busy={busyId === order._id}
                onAction={onAction}
              />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium">In the kitchen ({active.length})</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active kitchen orders.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {active.map((order) => (
              <OrderTicket
                key={order._id}
                order={order}
                busy={busyId === order._id}
                onAction={onAction}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
