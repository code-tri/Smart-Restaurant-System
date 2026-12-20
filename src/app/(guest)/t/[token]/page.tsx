import Link from 'next/link';
import type { Metadata } from 'next';
import { UtensilsCrossed } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { ServiceUnavailable } from '@/components/guest/ServiceUnavailable';
import { resolveGuestTable, tableTitle } from '@/components/guest/resolve-table';

// Table pages are private to the guest: keep them out of search engines.
export const metadata: Metadata = {
  title: 'Welcome',
  robots: { index: false, follow: false },
};

// Tokens are per-table and the table's active flag can change, so never cache.
export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ token: string }>;
};

export default async function GuestWelcomePage({ params }: PageProps) {
  const { token } = await params;

  const resolution = await resolveGuestTable(token);
  if (resolution.status === 'invalid') return <InvalidToken />;
  if (resolution.status === 'error') return <ServiceUnavailable />;

  const title = tableTitle(resolution.table);
  const base = `/t/${encodeURIComponent(token)}`;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="rounded-full bg-primary/10 p-4">
        <UtensilsCrossed className="h-8 w-8 text-primary" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          {title}
        </p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">
          Welcome! Ready to order?
        </h1>
        <p className="text-muted-foreground">
          Browse the menu, add your dishes and send your order straight to the
          kitchen. No app and no waiting.
        </p>
      </div>

      <div className="w-full space-y-2">
        <Button asChild size="lg" className="w-full">
          <Link href={`${base}/menu`}>View menu</Link>
        </Button>
        <Button asChild variant="ghost" size="lg" className="w-full">
          <Link href={`${base}/orders`}>My orders</Link>
        </Button>
      </div>
    </main>
  );
}