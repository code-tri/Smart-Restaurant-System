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
