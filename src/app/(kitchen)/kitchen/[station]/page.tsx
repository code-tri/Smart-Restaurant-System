import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { KitchenBoard } from '@/components/kitchen/KitchenBoard';
import { requireStaff } from '@/lib/auth';
import { client } from '@/sanity/lib/client';
import { STATION_BY_SLUG_QUERY } from '@/sanity/lib/queries.a';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ station: string }>;
};

type StationRow = {
  _id: string;
  name: string;
  slug: string;
};

export default async function KitchenStationPage({ params }: PageProps) {
  await requireStaff('kitchen');
  const { station: slug } = await params;

  let station: StationRow | null = null;
  try {
    station = await client.fetch<StationRow | null>(STATION_BY_SLUG_QUERY, {
      slug,
    });
  } catch (error) {
    console.error('[kitchen] failed to load station', error);
  }

  if (!station) {
    return (
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">Station not found</h1>
        <p className="text-sm text-muted-foreground">
          That kitchen station does not exist.
        </p>
        <Button asChild variant="outline">
          <Link href="/kitchen">Back to stations</Link>
        </Button>
      </section>
    );
  }

  return <KitchenBoard stationId={station._id} stationName={station.name} />;
}
