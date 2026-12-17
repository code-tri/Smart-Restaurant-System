import { NextStudio } from 'next-sanity/studio';
import config from '@/../sanity.config';
import { hasSanityConfig } from '@/sanity/env';

export const dynamic = 'force-dynamic';

export { metadata, viewport } from 'next-sanity/studio';

export default function StudioPage() {
  if (!hasSanityConfig) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-3 p-6">
        <h1 className="text-xl font-semibold">Sanity Studio not configured</h1>
        <p className="text-sm text-muted-foreground">
          Copy <code>.env.example</code> to <code>.env.local</code> and set{' '}
          <code>NEXT_PUBLIC_SANITY_PROJECT_ID</code> to launch Sanity Studio.
        </p>
      </main>
    );
  }

  return <NextStudio config={config} />;
}
