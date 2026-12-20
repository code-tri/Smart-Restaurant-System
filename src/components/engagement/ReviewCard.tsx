'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ReviewCardProps = {
  token: string;
  orderId: string;
  existingRating?: number;
};

export function ReviewCard({ token, orderId, existingRating }: ReviewCardProps) {
  const [rating, setRating] = useState(existingRating ?? 0);
  const [saved, setSaved] = useState(Boolean(existingRating));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(next: number) {
    if (saved || busy) return;
    setRating(next);
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, orderId, rating: next }),
      });
      const body = (await response.json().catch(() => null)) as
        | { rating?: number; error?: { message?: string } }
        | null;
      if (!response.ok) {
        throw new Error(body?.error?.message ?? 'Could not save your rating.');
      }
      setRating(body?.rating ?? next);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your rating.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border bg-card p-5 print:hidden">
      <div>
        <h2 className="font-serif text-xl font-semibold">How was your meal?</h2>
        <p className="text-sm text-muted-foreground">
          One tap is enough. Your rating helps the kitchen.
        </p>
      </div>
      <div className="flex justify-center gap-2" role="group" aria-label="Star rating">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            disabled={saved || busy}
            onClick={() => void submit(value)}
            className="rounded-full p-1.5 text-primary transition hover:bg-accent disabled:opacity-80"
            aria-label={`${value} star${value === 1 ? '' : 's'}`}
          >
            <Star
              className={cn(
                'h-8 w-8',
                value <= rating ? 'fill-primary text-primary' : 'text-muted-foreground'
              )}
            />
          </button>
        ))}
      </div>
      {saved ? (
        <p role="status" className="text-center text-sm text-muted-foreground">
          Thank you — {rating} star{rating === 1 ? '' : 's'} saved.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {!saved ? (
        <Button type="button" variant="ghost" className="w-full" disabled>
          Tap a star to rate
        </Button>
      ) : null}
    </section>
  );
}
