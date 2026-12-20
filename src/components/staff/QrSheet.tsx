'use client';

import { Button } from '@/components/ui/button';

export type QrTable = {
  id: string;
  label: string;
  number: number;
  url: string;
  svg: string;
};

export function QrSheet({ tables }: { tables: QrTable[] }) {
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Table QR codes</h1>
          <p className="text-sm text-muted-foreground">
            Print this sheet and place one code on each table.
          </p>
        </div>
        <Button type="button" onClick={() => window.print()}>
          Print A4 sheet
        </Button>
      </header>

      {tables.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active tables found.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
          {tables.map((table) => (
            <article
              key={table.id}
              className="flex flex-col items-center gap-3 rounded-xl border bg-card p-4 text-center print:break-inside-avoid"
            >
              <h2 className="text-lg font-semibold">{table.label}</h2>
              <div
                className="rounded-md bg-white p-2"
                dangerouslySetInnerHTML={{ __html: table.svg }}
              />
              <p className="text-xs text-muted-foreground">Table {table.number}</p>
              <p className="break-all text-[11px] text-muted-foreground print:hidden">
                {table.url}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
