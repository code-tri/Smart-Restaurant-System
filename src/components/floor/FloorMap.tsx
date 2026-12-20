'use client';

import { useEffect, useRef, useState } from 'react';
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
import { FLOOR_MAP_QUERY } from '@/sanity/lib/queries.b';

type FloorRequest = {
  _id: string;
  type: 'waiter' | 'bill';
  status: 'open' | 'acknowledged';
  createdAt: string;
  acknowledgedAt?: string;
  responseSeconds?: number;
};

type FloorOrder = {
  _id: string;
  orderNumber: string;
  total: number;
  status: string;
  paymentStatus: string;
};

type PayableOrder = {
  _id: string;
  orderNumber: string;
  total: number;
  paymentStatus: string;
};

type FloorTable = {
  _id: string;
  number: number;
  label: string;
  seats: number;
  orders: FloorOrder[];
  payableOrders: PayableOrder[];
  requests: FloorRequest[];
  pendingTransfers: Array<{ _id: string }>;
};

type FloorMapData = {
  currency: string;
  tables: FloorTable[];
};

type RequestAction = 'acknowledge' | 'resolve';

function getTableStatus(table: FloorTable) {
  if (
    table.pendingTransfers.length > 0 ||
    table.orders.some((order) => order.paymentStatus === 'awaiting_confirmation')
  ) {
    return 'Check transfer';
  }
  if (table.requests.some((request) => request.type === 'bill')) {
    return 'Bill requested';
  }
  if (table.requests.some((request) => request.type === 'waiter')) {
    return 'Needs help';
  }
  return table.orders.length > 0 ? 'Seated' : 'Free';
}

function statusVariant(status: string) {
  if (status === 'Needs help' || status === 'Check transfer') {
    return 'destructive' as const;
  }
  if (status === 'Bill requested') {
    return 'secondary' as const;
  }
  return 'outline' as const;
}

export function FloorMap() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <FloorMapContent
      key={refreshKey}
      onRequestUpdated={() => setRefreshKey((current) => current + 1)}
    />
  );
}

function FloorMapContent({
  onRequestUpdated,
}: {
  onRequestUpdated: () => void;
}) {
  const { data, error } = useLiveQuery<FloorMapData>(FLOOR_MAP_QUERY);
  const [busyRequests, setBusyRequests] = useState<Set<string>>(new Set());
  const [busyTables, setBusyTables] = useState<Set<string>>(new Set());
  const [payMethodFor, setPayMethodFor] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [flashingTables, setFlashingTables] = useState<Set<string>>(new Set());
  const seenRequestIds = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!data) return;

    const requestTables = new Map<string, string>();
    for (const table of data.tables) {
      for (const request of table.requests) {
        requestTables.set(request._id, table._id);
      }
    }

    const previousIds = seenRequestIds.current;
    seenRequestIds.current = new Set(requestTables.keys());
    if (previousIds) {
      const newTableIds = new Set<string>();
      for (const [requestId, tableId] of requestTables) {
        if (!previousIds.has(requestId)) newTableIds.add(tableId);
      }
      if (newTableIds.size > 0) {
        setFlashingTables(newTableIds);
        const timer = window.setTimeout(() => setFlashingTables(new Set()), 2500);
        return () => window.clearTimeout(timer);
      }
    }
  }, [data]);

  async function updateRequest(id: string, action: RequestAction) {
    setActionError(null);
    setBusyRequests((current) => new Set(current).add(id));

    try {
      const response = await fetch('/api/service-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action }),
      });
      const result: unknown = await response.json();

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
            : 'Could not update the service request.';
        throw new Error(message);
      }
      onRequestUpdated();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not update the service request.'
      );
    } finally {
      setBusyRequests((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  async function markPaid(tableId: string, method: 'cash' | 'card') {
    setActionError(null);
    setBusyTables((current) => new Set(current).add(tableId));
    try {
      const response = await fetch('/api/payments/mark-paid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableId, method }),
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
            : 'Could not mark this table as paid.';
        throw new Error(message);
      }
      setPayMethodFor(null);
      onRequestUpdated();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not mark this table as paid.'
      );
    } finally {
      setBusyTables((current) => {
        const next = new Set(current);
        next.delete(tableId);
        return next;
      });
    }
  }

  async function confirmTransfers(table: FloorTable) {
    setActionError(null);
    setBusyTables((current) => new Set(current).add(table._id));
    try {
      for (const payment of table.pendingTransfers) {
        const response = await fetch(
          `/api/payments/${encodeURIComponent(payment._id)}/confirm`,
          { method: 'PATCH' }
        );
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
              : 'Could not confirm the transfer.';
          throw new Error(message);
        }
      }
      onRequestUpdated();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not confirm the transfer.'
      );
    } finally {
      setBusyTables((current) => {
        const next = new Set(current);
        next.delete(table._id);
        return next;
      });
    }
  }

  if (error) {
    return <p role="alert">Could not load the floor map: {error.message}</p>;
  }
  if (!data) {
    return <p className="text-sm text-muted-foreground">Loading floor map…</p>;
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Floor map</h1>
          <p className="text-sm text-muted-foreground">
            Live table status · refreshes every 3 seconds
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          {data.tables.length} active tables
        </p>
      </header>

      {actionError && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
          {actionError}
        </p>
      )}

      {data.tables.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active tables found.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.tables.map((table) => {
            const status = getTableStatus(table);
            const revenue = table.orders.reduce((sum, order) => sum + order.total, 0);
            const canMarkPaid = (table.payableOrders ?? []).length > 0;
            const canConfirm = table.pendingTransfers.length > 0;
            const tableBusy = busyTables.has(table._id);

            return (
              <Card
                key={table._id}
                className={
                  flashingTables.has(table._id)
                    ? 'animate-pulse border-primary ring-2 ring-primary/40'
                    : undefined
                }
              >
                <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
                  <div>
                    <CardTitle>{table.label}</CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {table.seats} seats
                    </p>
                  </div>
                  <Badge variant={statusVariant(status)}>{status}</Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Open orders</dt>
                      <dd className="font-medium">{table.orders.length}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Running revenue</dt>
                      <dd className="font-medium tabular-nums">
                        {formatMoney(revenue, data.currency)}
                      </dd>
                    </div>
                  </dl>

                  {table.requests.length > 0 && (
                    <div className="space-y-3 border-t pt-3">
                      <h2 className="text-sm font-medium">Service requests</h2>
                      {table.requests.map((request) => (
                        <div key={request._id} className="space-y-2 rounded-md bg-muted/50 p-3">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="font-medium">
                              {request.type === 'bill' ? 'Bill requested' : 'Needs help'}
                            </span>
                            <span className="text-xs capitalize text-muted-foreground">
                              {request.status}
                            </span>
                          </div>
                          {typeof request.responseSeconds === 'number' && (
                            <p className="text-xs text-muted-foreground">
                              Response time: {request.responseSeconds}s
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={request.status !== 'open' || busyRequests.has(request._id)}
                              onClick={() => void updateRequest(request._id, 'acknowledge')}
                            >
                              Acknowledge
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyRequests.has(request._id)}
                              onClick={() => void updateRequest(request._id, 'resolve')}
                            >
                              Resolve
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2 border-t pt-3">
                    {payMethodFor === table._id ? (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          disabled={tableBusy}
                          onClick={() => void markPaid(table._id, 'cash')}
                        >
                          Cash
                        </Button>
                        <Button
                          size="sm"
                          disabled={tableBusy}
                          onClick={() => void markPaid(table._id, 'card')}
                        >
                          Card
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={tableBusy}
                          onClick={() => setPayMethodFor(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!canMarkPaid || tableBusy}
                          onClick={() => setPayMethodFor(table._id)}
                        >
                          Mark paid (Cash/Card)
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!canConfirm || tableBusy}
                          onClick={() => void confirmTransfers(table)}
                        >
                          Confirm transfer
                        </Button>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Confirm only after cash/card is collected, or after the transfer
                      appears in the bank.
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
