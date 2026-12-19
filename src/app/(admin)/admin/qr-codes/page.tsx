import { QrSheet, type QrTable } from '@/components/staff/QrSheet';
import { requireStaff } from '@/lib/auth';
import { qrSvg } from '@/lib/qr-svg';
import { client } from '@/sanity/lib/client';
import { ACTIVE_TABLES_QUERY } from '@/sanity/lib/queries.shared';
import type { Table } from '@/types';

export const dynamic = 'force-dynamic';

function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(
    /\/$/,
    ''
  );
}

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

  const base = appUrl();
  const sheet: QrTable[] = tables.map((table) => {
    const url = `${base}/t/${table.token}`;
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
