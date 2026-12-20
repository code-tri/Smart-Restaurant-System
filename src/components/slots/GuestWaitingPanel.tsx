'use client';

import { useEffect, useState } from 'react';
import { Copy, Wifi } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { formatCountdown, useCountdown } from '@/hooks/useCountdown';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import {
  ENGAGEMENT_WIFI_QUERY,
  WAITING_ORDER_QUERY,
} from '@/sanity/lib/queries.b';
import type { WifiDetails } from '@/types/engagement';

export interface GuestWaitingPanelProps {
  orderId?: string;
  tableToken?: string;
  createdAt?: string;
}

type WaitingOrder = {
  _id: string;
  status: string;
  createdAt: string;
  approvedAt?: string;
  servedAt?: string;
  prepTimes?: Array<{ minutes?: number }>;
};

function Elapsed({ startIso }: { startIso: string }) {
  const start = Date.parse(startIso);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const elapsed = Number.isFinite(start)
    ? Math.max(0, Math.floor((now - start) / 1000))
    : 0;

  return <span className="tabular-nums">{formatCountdown(elapsed)}</span>;
}

export function GuestWaitingPanel({
  orderId,
  createdAt,
}: GuestWaitingPanelProps) {
  const { data: order } = useLiveQuery<WaitingOrder | null>(
    WAITING_ORDER_QUERY,
    { id: orderId ?? '' }
  );
  const { data: wifi } = useLiveQuery<WifiDetails | null>(ENGAGEMENT_WIFI_QUERY);
  const [copied, setCopied] = useState<'name' | 'password' | null>(null);

  const startIso = order?.approvedAt ?? order?.createdAt ?? createdAt;
  const prepTimes = (order?.prepTimes ?? []).map((item) => item.minutes ?? 15);
  const prepMinutes = prepTimes.length > 0 ? Math.max(1, ...prepTimes) : 15;
  const deadline =
    (startIso && Number.isFinite(Date.parse(startIso))
      ? Date.parse(startIso)
      : Date.now()) +
    prepMinutes * 60_000;
  const remaining = useCountdown(deadline);
  const cooking =
    order?.status === 'approved' ||
    order?.status === 'preparing' ||
    order?.status === 'ready' ||
    order?.status === 'pending';

  async function copy(field: 'name' | 'password', value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(field);
    } catch {
      setCopied(null);
    }
  }

  if (!orderId) return null;

  return (
    <section className="space-y-3">
      {cooking && startIso ? (
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
            In the kitchen
          </p>
          <p className="mt-2 font-serif text-2xl font-semibold">
            {remaining > 0 ? (
              <>About {formatCountdown(remaining)} left</>
            ) : (
              <>Taking a little longer</>
            )}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Elapsed <Elapsed startIso={startIso} />
          </p>
        </div>
      ) : null}

      {wifi?.wifiName ? (
        <div className="space-y-3 rounded-2xl border bg-card p-4">
          <div className="flex items-center gap-2">
            <Wifi className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="font-medium">Guest WiFi</h2>
          </div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Network</p>
              <p className="font-medium">{wifi.wifiName}</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void copy('name', wifi.wifiName)}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {copied === 'name' ? 'Copied' : 'Copy'}
            </Button>
          </div>
          {wifi.wifiPassword ? (
            <div className="flex items-center justify-between gap-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Password</p>
                <p className="font-medium">{wifi.wifiPassword}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void copy('password', wifi.wifiPassword)}
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                {copied === 'password' ? 'Copied' : 'Copy'}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
