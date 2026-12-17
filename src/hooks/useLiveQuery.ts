'use client';

import { useEffect, useState } from 'react';
import { hasSanityConfig } from '@/sanity/env';
import { client } from '@/sanity/lib/client';

const POLL_INTERVAL_MS = 3000;

export function useLiveQuery<T>(
  groq: string,
  params?: Record<string, unknown>
): { data?: T; error?: Error } {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | undefined>(undefined);
  const serializedParams = JSON.stringify(params ?? {});

  useEffect(() => {
    if (!hasSanityConfig) {
      return;
    }

    let cancelled = false;
    const parsedParams = JSON.parse(serializedParams) as Record<string, unknown>;

    async function fetchOnce() {
      try {
        const result = await client.fetch<T, Record<string, unknown>>(groq, parsedParams);
        if (!cancelled) {
          setData(result);
          setError(undefined);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }

    void fetchOnce();
    const timer = setInterval(() => {
      void fetchOnce();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [groq, serializedParams]);

  return { data, error };
}
