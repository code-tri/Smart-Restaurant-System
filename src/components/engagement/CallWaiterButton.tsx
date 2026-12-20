'use client';

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/hooks/useCart';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { OPEN_SERVICE_REQUEST_QUERY } from '@/sanity/lib/queries.b';

interface CallWaiterButtonProps {
  tableToken: string;
  tableId: string;
}

type OpenRequest = { _id: string; status: 'open' | 'acknowledged' } | null;

export function CallWaiterButton({ tableToken, tableId }: CallWaiterButtonProps) {
  const pathname = usePathname();
  const { totalItems, hydrated } = useCart(tableToken);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cartBarVisible =
    hydrated && totalItems > 0 && pathname.endsWith('/menu');

  // Polls every 3s, so the button resets by itself once staff resolve the request.
  const { data: openRequest } = useLiveQuery<OpenRequest>(OPEN_SERVICE_REQUEST_QUERY, {
    tableId,
    type: 'waiter',
  });

  const waiting = Boolean(openRequest);
  const acknowledged = openRequest?.status === 'acknowledged';

  async function callWaiter() {
    if (sending || waiting) return; // double-tap guard
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/service-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tableToken, type: 'waiter' }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(body?.error?.message ?? 'Could not call the waiter. Please try again.');
      }
    } catch {
      setError('No connection. Please try again.');
    } finally {
      setSending(false);
    }
  }

  const label = acknowledged
    ? 'Waiter is on the way'
    : waiting || sending
      ? 'Waiter has been called…'
      : 'Call Waiter';

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-40 mx-auto flex max-w-md flex-col items-end gap-2 px-4 ${
        cartBarVisible
          ? 'bottom-[calc(6.75rem+env(safe-area-inset-bottom))]'
          : 'bottom-[calc(1.25rem+env(safe-area-inset-bottom))]'
      }`}
    >
      {error ? (
        <p className="pointer-events-auto rounded-md bg-destructive px-3 py-1.5 text-xs text-white shadow">
          {error}
        </p>
      ) : null}
      <Button
        type="button"
        onClick={callWaiter}
        disabled={sending || waiting}
        className="pointer-events-auto rounded-full shadow-lg"
        aria-live="polite"
      >
        {label}
      </Button>
    </div>
  );
}
