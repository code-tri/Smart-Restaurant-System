import { requireStaff } from '@/lib/auth';
import { formatMoney } from '@/lib/money';
import { client } from '@/sanity/lib/client';
import { ANALYTICS_QUERY } from '@/sanity/lib/queries.b';

export const dynamic = 'force-dynamic';

type AnalyticsData = {
  currency: string;
  restaurantName: string;
  paidToday: Array<{
    total: number;
    items: Array<{ name: string; qty: number; unitPrice: number }>;
  }>;
  reviewsToday: Array<{ rating: number }>;
};

function startOfLocalDayIso(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
}

export default async function AnalyticsPage() {
  await requireStaff('admin');

  let data: AnalyticsData = {
    currency: 'USD',
    restaurantName: 'Restaurant',
    paidToday: [],
    reviewsToday: [],
  };

  try {
    data = await client.withConfig({ useCdn: false }).fetch<AnalyticsData>(
      ANALYTICS_QUERY,
      { startOfDay: startOfLocalDayIso() }
    );
  } catch (error) {
    console.error('[analytics] failed to load', error);
  }

  const revenue = (data.paidToday ?? []).reduce((sum, order) => sum + order.total, 0);
  const dishTotals = new Map<string, { qty: number; revenue: number }>();
  for (const order of data.paidToday ?? []) {
    for (const item of order.items ?? []) {
      const current = dishTotals.get(item.name) ?? { qty: 0, revenue: 0 };
      current.qty += item.qty;
      current.revenue += item.unitPrice * item.qty;
      dishTotals.set(item.name, current);
    }
  }
  const topDishes = [...dishTotals.entries()]
    .sort((a, b) => b[1].qty - a[1].qty)
    .slice(0, 5);
  const ratings = data.reviewsToday ?? [];
  const averageRating =
    ratings.length === 0
      ? null
      : ratings.reduce((sum, review) => sum + review.rating, 0) / ratings.length;

  return (
    <section className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          {data.restaurantName} · paid orders today
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Revenue today</p>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">
            {formatMoney(revenue, data.currency)}
          </p>
        </article>
        <article className="rounded-2xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Paid orders</p>
          <p className="mt-2 font-serif text-3xl font-semibold">
            {data.paidToday?.length ?? 0}
          </p>
        </article>
        <article className="rounded-2xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Average rating</p>
          <p className="mt-2 font-serif text-3xl font-semibold">
            {averageRating === null ? '—' : averageRating.toFixed(1)}
          </p>
        </article>
      </div>

      <article className="rounded-2xl border bg-card p-5">
        <h2 className="font-serif text-xl font-semibold">Top dishes</h2>
        {topDishes.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No paid dishes yet today.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {topDishes.map(([name, stats]) => (
              <li key={name} className="flex items-center justify-between gap-3 text-sm">
                <span>
                  {name} · {stats.qty} sold
                </span>
                <span className="tabular-nums">
                  {formatMoney(stats.revenue, data.currency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}
