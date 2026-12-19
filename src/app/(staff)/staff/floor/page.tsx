import { FloorMap } from '@/components/floor/FloorMap';
import { requireStaff } from '@/lib/auth';

export default async function FloorPage() {
  await requireStaff();

  return <FloorMap />;
}
