import { CallWaiterButton } from '@/components/engagement/CallWaiterButton';

export interface GuestFloatingActionsProps {
  tableToken: string;
  tableId?: string;
}

// Track B fills this slot with the Call Waiter button (job B1).
export function GuestFloatingActions({ tableToken, tableId }: GuestFloatingActionsProps) {
  if (!tableId) {
    return null;
  }
  return <CallWaiterButton tableToken={tableToken} tableId={tableId} />;
}
