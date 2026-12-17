import { hasSanityConfig } from '@/sanity/env';
import { client } from '@/sanity/lib/client';
import { TABLE_BY_TOKEN_QUERY } from '@/sanity/lib/queries.shared';
import type { Table } from '@/types';

export async function getTableByToken(token: string): Promise<Table | null> {
  const trimmed = token?.trim();
  if (!trimmed || !hasSanityConfig) {
    return null;
  }

  const table = await client.fetch<Table | null, Record<string, unknown>>(
    TABLE_BY_TOKEN_QUERY,
    { token: trimmed }
  );

  if (!table || !table._id || !table.active) {
    return null;
  }

  return table;
}
