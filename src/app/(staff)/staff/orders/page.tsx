import { StaffOrdersBoard } from '@/components/staff/StaffOrdersBoard';
import { requireStaff } from '@/lib/auth';

export default async function StaffOrdersPage() {
  await requireStaff();
  return <StaffOrdersBoard />;
}
