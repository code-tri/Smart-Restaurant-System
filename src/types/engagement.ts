export type ServiceRequestType = 'waiter' | 'bill';
export type ServiceRequestStatus = 'open' | 'acknowledged' | 'resolved';

export interface ServiceRequest {
  _id: string;
  type: ServiceRequestType;
  status: ServiceRequestStatus;
  createdAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  responseSeconds?: number;
}

export type PaymentMethod = 'bank_transfer' | 'cash' | 'card';
export type PaymentRecordStatus = 'awaiting_confirmation' | 'confirmed';

export interface Payment {
  _id: string;
  method: PaymentMethod;
  status: PaymentRecordStatus;
  amount: number;
  reference?: string;
  createdAt: string;
  confirmedAt?: string;
  confirmedBy?: string;
}

export interface BillOrderItem {
  _key?: string;
  name: string;
  size?: string;
  spice?: string;
  qty: number;
  unitPrice: number;
  note?: string;
}

export interface BillOrder {
  _id: string;
  orderNumber: string;
  paymentStatus?: 'unpaid' | 'awaiting_confirmation' | 'paid';
  paidAt?: string | null;
  paymentMethod?: string | null;
  items: BillOrderItem[];
  subtotal: number;
  tax: number;
  total: number;
}

export interface WifiDetails {
  wifiName: string;
  wifiPassword: string;
}

export interface ReviewRecord {
  _id: string;
  rating: number;
  orderId: string;
}

export interface BankTransferDetails {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
}
