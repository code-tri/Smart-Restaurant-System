import Link from 'next/link';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { requireStaff } from '@/lib/auth';
import { client } from '@/sanity/lib/client';
import { STATIONS_QUERY } from '@/sanity/lib/queries.a';

export const dynamic = 'force-dynamic';

type StationRow = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
};

export default async function KitchenIndexPage() {
  await requireStaff('kitchen');

  let stations: StationRow[] = [];
  try {
    stations = await client.fetch<StationRow[]>(STATIONS_QUERY);
  } catch (error) {
    console.error('[kitchen] failed to load stations', error);
  }

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Kitchen stations</h1>
        <p className="text-sm text-muted-foreground">
          Open the screen for the station you are cooking.
        </p>
      </header>

      {stations.length === 0 ? (
        <p className="text-sm text-muted-foreground">No stations found.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {stations.map((station) => (
            <Card key={station._id}>
              <CardHeader>
                <CardTitle>{station.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {station.description ? (
                  <p className="text-sm text-muted-foreground">{station.description}</p>
                ) : null}
                <Button asChild>
                  <Link href={`/kitchen/${encodeURIComponent(station.slug)}`}>
                    Open station
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
