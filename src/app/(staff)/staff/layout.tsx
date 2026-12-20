import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { staffNav } from '@/config/nav';
import { getStaffSession } from '@/lib/auth';
import { logoutStaff } from './login/actions';

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getStaffSession();
  // Login lives under /staff, so the shared layout must render it without a session.
  if (!session) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-20 border-b bg-background px-6 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-serif text-lg font-semibold">Staff Console</span>
            <Badge variant="outline">{session.role}</Badge>
          </div>
          <nav className="flex flex-wrap items-center gap-2">
            {staffNav
              .filter((item) => {
                if (session.role !== 'admin' && item.href.startsWith('/admin')) {
                  return false;
                }
                if (session.role === 'waiter' && item.href.startsWith('/kitchen')) {
                  return false;
                }
                return true;
              })
              .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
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
      <main className="mx-auto max-w-6xl p-6">{children}</main>
    </div>
  );
}
