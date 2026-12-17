export type OrderStatus =
  | 'pending'
  | 'approved'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'paid'
  | 'rejected'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'awaiting_confirmation' | 'paid';

export type StaffRole = 'waiter' | 'kitchen' | 'admin';

export interface StaffSession {
  id: string;
  name: string;
  role: StaffRole;
}

export interface Table {
  _id: string;
  number: number;
  label: string;
  token: string;
  seats: number;
  active: boolean;
}

export interface Station {
  _id: string;
  name: string;
  slug: string;
  sortOrder?: number;
  description?: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  sortOrder?: number;
  description?: string;
}

export interface DishSize {
  label: string;
  price: number;
}

export interface Dish {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  categoryId: string;
  stationId: string;
  price: number;
  sizes?: DishSize[];
  allergens?: string[];
  spiceLevels?: string[];
  available: boolean;
  prepTimeMinutes?: number;
}

export interface OrderItem {
  _key?: string;
  dishId: string;
  name: string;
  size?: string;
  spice?: string;
  qty: number;
  unitPrice: number;
  note?: string;
  stationId: string;
  stationName?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  table: {
    _id: string;
    number: number;
    label: string;
    token: string;
  };
  sessionId: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  approvedAt?: string;
  readyAt?: string;
  servedAt?: string;
  paymentStatus: PaymentStatus;
  paidAt?: string;
}

export interface RestaurantSettings {
  _id: string;
  restaurantName: string;
  currency: string;
  taxRateBps: number;
  defaultPrepMinutes: number;
}
