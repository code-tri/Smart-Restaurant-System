import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { requireStaff } from '@/lib/auth';
import { logoutStaff } from '@/app/(staff)/staff/login/actions';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireStaff('admin');

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-20 border-b bg-background px-6 py-3 print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/admin/qr-codes" className="font-serif text-lg font-semibold">
              Admin
            </Link>
            <Badge variant="outline">{session.role}</Badge>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/staff/orders"
              className="text-sm text-muted-foreground hover:underline"
            >
              Orders
            </Link>
            <Link
              href="/staff/floor"
              className="text-sm text-muted-foreground hover:underline"
            >
              Floor
            </Link>
            <Link
              href="/admin/analytics"
              className="text-sm text-muted-foreground hover:underline"
            >
              Analytics
            </Link>
            <span className="text-xs text-muted-foreground">{session.name}</span>
            <form action={logoutStaff}>
              <button
                type="submit"
                className="text-xs font-medium text-muted-foreground underline-offset-4 hover:underline"
              >
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-6 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}
