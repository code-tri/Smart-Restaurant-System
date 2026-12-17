import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getTableByToken } from '@/lib/table';

// Track A owns this file and replaces it with the full welcome page in job A1.
export default async function GuestTablePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const table = await getTableByToken(token);

  if (!table) {
    notFound();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{table.label}</CardTitle>
        <CardDescription>
          Table {table.number} ({table.seats} seats) — Phase 0 smoke-test page.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Button asChild>
          <Link href={`/t/${encodeURIComponent(table.token)}/menu`}>Browse Menu</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
