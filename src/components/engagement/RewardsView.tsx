'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';

export function RewardsView({
  token,
  pointsPerUnit,
}: {
  token: string;
  pointsPerUnit: number;
}) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [points, setPoints] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function lookup() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/loyalty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'lookup',
          token,
          phone,
          name: name.trim() || undefined,
        }),
      });
      const body = (await response.json().catch(() => null)) as
        | { points?: number; error?: { message?: string } }
        | null;
      if (!response.ok) {
        throw new Error(body?.error?.message ?? 'Could not load rewards.');
      }
      setPoints(body?.points ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load rewards.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Rewards</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Earn {pointsPerUnit} point{pointsPerUnit === 1 ? '' : 's'} for every whole
          currency unit on a paid bill.
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border bg-card p-5">
        <label className="block space-y-1 text-sm font-medium">
          Phone number
          <input
            value={phone}
            onChange={(event) => setPhone(event.currentTarget.value)}
            inputMode="tel"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"
          />
        </label>
        <label className="block space-y-1 text-sm font-medium">
          Name (optional)
          <input
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"
          />
        </label>
        <Button
          type="button"
          className="w-full"
          disabled={busy || phone.trim().length < 8}
          onClick={() => void lookup()}
        >
          {busy ? 'Looking up…' : 'Show my points'}
        </Button>
        {points !== null ? (
          <p className="rounded-xl bg-secondary px-4 py-3 text-center font-serif text-3xl font-semibold">
            {points} pts
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
