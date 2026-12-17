import { createClient, type SanityClient } from 'next-sanity';
import { apiVersion, dataset, hasSanityConfig, projectId } from '../env';

export const client: SanityClient = createClient({
  projectId: projectId || 'unconfigured',
  dataset,
  apiVersion,
  useCdn: false,
});

export function getWriteClient(): SanityClient {
  if (typeof window !== 'undefined') {
    throw new Error('Sanity write client must never be used in client code.');
  }
  if (!hasSanityConfig) {
    throw new Error(
      'Missing NEXT_PUBLIC_SANITY_PROJECT_ID. Copy .env.example to .env.local and fill in your Sanity project ID.'
    );
  }
  const token = process.env.SANITY_API_WRITE_TOKEN;
  if (!token) {
    throw new Error(
      'Missing SANITY_API_WRITE_TOKEN. Add a Sanity Editor/Write token in .env.local (never prefix with NEXT_PUBLIC_).'
    );
  }

  return createClient({
    projectId,
    dataset,
    apiVersion,
    token,
    useCdn: false,
  });
}

export const writeClient: SanityClient = createClient({
  projectId: projectId || 'unconfigured',
  dataset,
  apiVersion,
  token: typeof window === 'undefined' ? process.env.SANITY_API_WRITE_TOKEN : undefined,
  useCdn: false,
});
