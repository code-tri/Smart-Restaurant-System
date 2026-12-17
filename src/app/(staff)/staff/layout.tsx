import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { staffNav } from '@/config/nav';
import { requireStaff } from '@/lib/auth';

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireStaff();

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-20 border-b bg-background px-6 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-base font-semibold">Staff Console</span>
            <Badge variant="outline">{session.role}</Badge>
          </div>
          <nav className="flex flex-wrap items-center gap-2">
            {staffNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <span className="text-xs text-muted-foreground">{session.name}</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-6">{children}</main>
    </div>
  );
}
