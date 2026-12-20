'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';

export function LoyaltyClaim({
  token,
  orderIds,
}: {
  token: string;
  orderIds: string[];
}) {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function claim() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      let lastPoints = 0;
      let addedTotal = 0;
      for (const orderId of orderIds) {
        const response = await fetch('/api/loyalty', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'claim', token, phone, orderId }),
        });
        const body = (await response.json().catch(() => null)) as
          | { points?: number; added?: number; error?: { message?: string }; message?: string }
          | null;
        if (!response.ok) {
          throw new Error(body?.error?.message ?? 'Could not add loyalty points.');
        }
        lastPoints = body?.points ?? lastPoints;
        addedTotal += body?.added ?? 0;
      }
      setMessage(
        addedTotal > 0
          ? `Added ${addedTotal} points. You now have ${lastPoints}.`
          : `You now have ${lastPoints} points.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add loyalty points.');
    } finally {
      setBusy(false);
    }
  }

  if (orderIds.length === 0) return null;

  return (
    <section className="space-y-3 rounded-2xl border bg-card p-5 print:hidden">
      <h2 className="font-serif text-xl font-semibold">Collect loyalty points</h2>
      <p className="text-sm text-muted-foreground">
        Enter your phone number to keep points from this paid bill.
      </p>
      <input
        value={phone}
        onChange={(event) => setPhone(event.currentTarget.value)}
        inputMode="tel"
        placeholder="Phone number"
        className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
      />
      <Button type="button" className="w-full" disabled={busy || phone.trim().length < 8} onClick={() => void claim()}>
        {busy ? 'Saving…' : 'Add points'}
      </Button>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
