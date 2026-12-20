import Link from 'next/link';
import { GuestFloatingActions } from '@/components/slots/GuestFloatingActions';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getGuestNav } from '@/config/nav';
import { ensureEngagementSettings } from '@/lib/ensure-engagement';
import { getTableByToken } from '@/lib/table';

export default async function GuestTableLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const table = await getTableByToken(token);

  if (!table) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-4">
        <Card>
          <CardHeader>
            <CardTitle className="font-serif">Invalid table QR code</CardTitle>
            <CardDescription>
              This table link is expired, inactive, or could not be found. Please ask a staff member
              for assistance.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Checked token via <code>getTableByToken()</code>.
          </CardContent>
        </Card>
      </div>
    );
  }

  try {
    await ensureEngagementSettings();
  } catch (error) {
    console.error('[guest] could not ensure engagement settings', error);
  }

  const navItems = getGuestNav(table.token);

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-serif text-base font-semibold leading-tight">Smart QR Bistro</p>
            <p className="text-xs text-muted-foreground">Welcome to {table.label}</p>
          </div>
          <Badge variant="secondary">Table {table.number}</Badge>
        </div>
        <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="flex-1 px-4 py-5 pb-44">{children}</main>

      <GuestFloatingActions tableToken={table.token} tableId={table._id} />
    </div>
  );
}
