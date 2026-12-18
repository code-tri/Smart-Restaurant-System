import Link from 'next/link';
import type { Metadata } from 'next';
import { UtensilsCrossed } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { getTableByToken } from '@/lib/table';
import type { Table } from '@/types';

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

function tableTitle(table: Table): string {
  const label = table.label?.trim();
  return label ? label : `Table ${table.number}`;
}

export default async function GuestWelcomePage({ params }: PageProps) {
  const { token } = await params;

  let table: Table | null = null;
  try {
    table = await getTableByToken(token);
  } catch {
    // Network or Sanity failure: show the invalid-token page, never leak details.
    table = null;
  }

  if (!table) {
    return <InvalidToken />;
  }

  const title = tableTitle(table);
  const menuHref = `/t/${encodeURIComponent(token)}/menu`;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="rounded-full bg-primary/10 p-4">
        <UtensilsCrossed className="h-8 w-8 text-primary" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          {title}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Welcome! Ready to order?
        </h1>
        <p className="text-muted-foreground">
          Browse the menu, add your dishes and send your order straight to the
          kitchen. No app and no waiting.
        </p>
      </div>

      <Button asChild size="lg" className="w-full">
        <Link href={menuHref}>View menu</Link>
      </Button>
    </main>
  );
}