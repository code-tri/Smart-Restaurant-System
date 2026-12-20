import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getStaffSession } from '@/lib/auth';
import { homeForRole } from '@/lib/staff-session';
import { redirect } from 'next/navigation';

import { loginStaff } from './actions';

type PageProps = {
  searchParams: Promise<{ error?: string; next?: string }>;
};

export default async function StaffLoginPage({ searchParams }: PageProps) {
  const session = await getStaffSession();
  if (session) redirect(homeForRole(session.role));

  const query = await searchParams;
  const nextPath =
    typeof query.next === 'string' && query.next.startsWith('/')
      ? query.next
      : '';

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-serif">Staff login</CardTitle>
          <CardDescription>
            Enter the PIN for waiter, kitchen, or admin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={loginStaff} className="space-y-4">
            <input type="hidden" name="next" value={nextPath} />
            <label className="block space-y-1.5 text-sm font-medium">
              PIN
              <input
                name="pin"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                required
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </label>
            {query.error === 'config' ? (
              <p role="alert" className="text-sm text-destructive">
                Staff login is not configured. Set STAFF_SESSION_SECRET.
              </p>
            ) : query.error ? (
              <p role="alert" className="text-sm text-destructive">
                That PIN is not valid.
              </p>
            ) : null}
            <Button type="submit" className="w-full">
              Sign in
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
