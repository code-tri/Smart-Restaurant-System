import type { Metadata } from 'next';

import { QuizView, type PublicQuizQuestion } from '@/components/engagement/QuizView';
import { InvalidToken } from '@/components/guest/InvalidToken';
import { ensureEngagementSettings } from '@/lib/ensure-engagement';
import { getTableByToken } from '@/lib/table';
import { client } from '@/sanity/lib/client';
import { ENGAGEMENT_QUIZ_QUERY } from '@/sanity/lib/queries.b';

export const metadata: Metadata = {
  title: 'Spice quiz',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ token: string }>;
};

export default async function PlayPage({ params }: PageProps) {
  const { token } = await params;
  const table = await getTableByToken(token);
  if (!table) return <InvalidToken />;

  try {
    await ensureEngagementSettings();
  } catch (error) {
    console.error('[play] could not ensure engagement settings', error);
  }

  const data = await client.fetch<{ questions: PublicQuizQuestion[] } | null>(
    ENGAGEMENT_QUIZ_QUERY
  );

  return <QuizView token={token} questions={data?.questions ?? []} />;
}
