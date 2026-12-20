import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Smart QR Restaurant</CardTitle>
          <CardDescription>
            Phase 0 shared contract and scaffolding. Guests enter via a table QR link at{' '}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">/t/&lt;token&gt;</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/studio">Open Sanity Studio</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/staff/orders">Staff Portal</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
