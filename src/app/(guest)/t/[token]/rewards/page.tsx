import type { Metadata } from 'next';

import { RewardsView } from '@/components/engagement/RewardsView';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { ensureEngagementSettings } from '@/lib/ensure-engagement';
import { getTableByToken } from '@/lib/table';
import { client } from '@/sanity/lib/client';
import { ENGAGEMENT_LOYALTY_QUERY } from '@/sanity/lib/queries.b';

export const metadata: Metadata = {
  title: 'Rewards',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ token: string }>;
};

export default async function RewardsPage({ params }: PageProps) {
  const { token } = await params;
  const table = await getTableByToken(token);
  if (!table) return <InvalidToken />;

  try {
    await ensureEngagementSettings();
  } catch (error) {
    console.error('[rewards] could not ensure engagement settings', error);
  }

  const settings = await client.fetch<{ pointsPerUnit?: number } | null>(
    ENGAGEMENT_LOYALTY_QUERY
  );

  return <RewardsView token={token} pointsPerUnit={settings?.pointsPerUnit ?? 1} />;
}
