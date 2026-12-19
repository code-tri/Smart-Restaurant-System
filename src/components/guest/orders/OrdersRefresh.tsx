'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';

const POLL_MS = 5000;

type Props = {
  /** True while at least one order is pending, approved, preparing or ready. */
  hasActive: boolean;
};

export function OrdersRefresh({ hasActive }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [auto, setAuto] = useState(true);
  const [updatedAt, setUpdatedAt] = useState('');

  const refresh = useCallback(() => {
    // Re-runs the server page, so data always comes from Sanity, not from the browser.
    startTransition(() => router.refresh());
  }, [router]);

  // Runs on mount and after every finished refresh.
  useEffect(() => {
    if (!isPending) setUpdatedAt(new Date().toLocaleTimeString());
  }, [isPending]);

  useEffect(() => {
    if (!auto || !hasActive) return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [auto, hasActive, refresh]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={refresh}
          disabled={isPending}
        >
          {isPending ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
          )}
          Refresh
        </Button>
        {updatedAt ? (
          <span className="text-xs text-muted-foreground" aria-live="polite">
            Updated {updatedAt}
          </span>
        ) : null}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={auto && hasActive}
          disabled={!hasActive}
          onChange={(e) => setAuto(e.target.checked)}
          className="h-4 w-4 rounded border-input"
        />
        <span className={hasActive ? undefined : 'text-muted-foreground'}>
          Auto-update
        </span>
      </label>
    </div>
  );
}