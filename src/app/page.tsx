import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 p-6">
      <Card className="rounded-2xl">
        <CardHeader>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Table service
          </p>
          <CardTitle className="font-serif text-3xl">Smart QR Bistro</CardTitle>
          <CardDescription>
            Guests order from the table QR. Staff run the floor, kitchen, and payments from
            one console.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/staff/orders">Staff Portal</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/studio">Open Sanity Studio</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
