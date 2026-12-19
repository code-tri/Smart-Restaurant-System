import { getTableByToken } from '@/lib/table';
import type { Table } from '@/types';

// Printable ASCII without spaces, 1 to 128 chars. Anything else can never be a valid token.
const TOKEN_PATTERN = /^[\x21-\x7E]{1,128}$/;

export type TableResolution =
  | { status: 'ok'; table: Table }
  | { status: 'invalid' }
  | { status: 'error' };

/**
 * Resolves the table for a guest page.
 * - invalid: malformed, unknown or inactive token (show the "scan again" page)
 * - error:   Sanity failed (show "try again", do not blame the QR code)
 */
export async function resolveGuestTable(
  token: string
): Promise<TableResolution> {
  if (!TOKEN_PATTERN.test(token)) return { status: 'invalid' };

  try {
    const table = await getTableByToken(token);
    return table ? { status: 'ok', table } : { status: 'invalid' };
  } catch (error) {
    // Details stay in the server log, never on the page.
    console.error('[resolveGuestTable]', error);
    return { status: 'error' };
  }
}

export function tableTitle(table: Table): string {
  const label = table.label?.trim();
  return label ? label : `Table ${table.number}`;
}