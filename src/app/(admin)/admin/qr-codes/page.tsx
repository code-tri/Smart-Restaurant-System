import { QrSheet, type QrTable } from '@/components/staff/QrSheet';
import { tableQrUrl } from '@/lib/app-url';
import { requireStaff } from '@/lib/auth';
import { qrSvg } from '@/lib/qr-svg';
import { client } from '@/sanity/lib/client';
import { ACTIVE_TABLES_QUERY } from '@/sanity/lib/queries.shared';
import type { Table } from '@/types';

export const dynamic = 'force-dynamic';

export default async function QrCodesPage() {
  await requireStaff('admin');

  let tables: Table[] = [];
  try {
    tables = await client.withConfig({ useCdn: false }).fetch<Table[]>(
      ACTIVE_TABLES_QUERY
    );
  } catch (error) {
    console.error('[qr-codes] failed to load tables', error);
  }

  const sheet: QrTable[] = tables.map((table) => {
    const url = tableQrUrl(table.token);
    return {
      id: table._id,
      label: table.label,
      number: table.number,
      url,
      svg: qrSvg(url, 180),
    };
  });

  return <QrSheet tables={sheet} />;
}
