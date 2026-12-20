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
import { formatCountdown, useCountdown } from '@/hooks/useCountdown';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { KITCHEN_TICKETS_QUERY } from '@/sanity/lib/queries.a';
import type { OrderStatus } from '@/types';

type KitchenItem = {
  _key?: string;
  name: string;
  size?: string;
  spice?: string;
  qty: number;
  note?: string;
  prepTimeMinutes: number;
};

type KitchenTicket = {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  createdAt: string;
  approvedAt?: string;
  tableLabel: string;
  tableNumber?: number;
  stationCount?: number;
  items: KitchenItem[];
};

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  approved: 'preparing',
  preparing: 'ready',
  ready: 'served',
};

const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  approved: 'Start preparing',
  preparing: 'Mark ready',
  ready: 'Mark served',
};

async function patchStatus(id: string, status: OrderStatus, stationId: string) {
  const response = await fetch(`/api/orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, stationId }),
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
        : 'Could not update the ticket.';
    throw new Error(message);
  }
}

function TicketTimer({ ticket }: { ticket: KitchenTicket }) {
  const start = Date.parse(ticket.approvedAt ?? ticket.createdAt);
  const prepMinutes = Math.max(
    1,
    ...ticket.items.map((item) => item.prepTimeMinutes || 15)
  );
  const deadline = (Number.isFinite(start) ? start : Date.now()) + prepMinutes * 60_000;
  const remaining = useCountdown(deadline);
  const overdue = remaining === 0;

  return (
    <p className={overdue ? 'text-sm font-medium text-destructive' : 'text-sm text-muted-foreground'}>
      {overdue ? 'Overdue' : `Due in ${formatCountdown(remaining)}`}
    </p>
  );
}

export function KitchenBoard({
  stationId,
  stationName,
}: {
  stationId: string;
  stationName: string;
}) {
  const { data, error } = useLiveQuery<KitchenTicket[]>(KITCHEN_TICKETS_QUERY, {
    stationId,
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function advance(ticket: KitchenTicket) {
    const next = NEXT_STATUS[ticket.status];
    if (!next) return;
    setActionError(null);
    setBusyId(ticket._id);
    try {
      await patchStatus(ticket._id, next, stationId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update the ticket.');
    } finally {
      setBusyId(null);
    }
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Could not load kitchen tickets.
      </p>
    );
  }
  if (!data) {
    return <p className="text-sm text-muted-foreground">Loading tickets…</p>;
  }

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{stationName}</h1>
        <p className="text-sm text-muted-foreground">
          Only dishes for this station · refreshes every 3 seconds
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

      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground">No tickets for this station.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((ticket) => {
            const nextLabel = NEXT_LABEL[ticket.status];
            return (
              <Card key={ticket._id}>
                <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
                  <div>
                    <CardTitle>{ticket.orderNumber}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {ticket.tableLabel}
                    </p>
                  </div>
                  <Badge variant="outline">{ticket.status}</Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  <TicketTimer ticket={ticket} />
                  <ul className="space-y-2 text-sm">
                    {ticket.items.map((item, index) => (
                      <li key={item._key ?? `${item.name}-${index}`}>
                        <p className="font-medium">
                          {item.qty} × {item.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {[item.size, item.spice, item.note].filter(Boolean).join(' · ')}
                        </p>
                      </li>
                    ))}
                  </ul>
                  {nextLabel ? (
                    <div className="space-y-2">
                      {ticket.status === 'ready' && (ticket.stationCount ?? 1) > 1 ? (
                        <p className="text-xs text-muted-foreground">
                          Marks this station served. The order stays open until
                          every station is done.
                        </p>
                      ) : null}
                      <Button
                        className="w-full"
                        disabled={busyId === ticket._id}
                        onClick={() => void advance(ticket)}
                      >
                        {nextLabel}
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
