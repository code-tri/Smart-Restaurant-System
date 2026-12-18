import { client } from '@/sanity/lib/client';

export type WriteClient = ReturnType<typeof client.withConfig>;

/**
 * Server-only Sanity client with write access. Never import this from client
 * components. The token must not start with NEXT_PUBLIC_.
 * Returns null when the token is missing so the route can fail cleanly.
 */
export function getWriteClient(): WriteClient | null {
  const token = process.env.SANITY_API_WRITE_TOKEN;
  if (!token) return null;
  return client.withConfig({ token, useCdn: false, perspective: 'published' });
}