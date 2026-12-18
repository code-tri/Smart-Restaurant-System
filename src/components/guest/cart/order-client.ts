import type { OrderCreatedResponse } from '@/lib/validators/order';

const SESSION_KEY = 'smart-qr-session';
const SESSION_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const REQUEST_TIMEOUT_MS = 20_000;

export type PlaceOrderPayload = {
  tableToken: string;
  idempotencyKey: string;
  sessionId: string;
  items: {
    dishId: string;
    quantity: number;
    sizeLabel?: string;
    spiceLevel?: string;
    notes?: string;
  }[];
};

export type OrderIssue = { dishId: string; code: string; message: string };

export class OrderRequestError extends Error {
  readonly code: string;
  readonly status: number;
  readonly issues: OrderIssue[];

  constructor(code: string, message: string, status = 0, issues: OrderIssue[] = []) {
    super(message);
    this.name = 'OrderRequestError';
    this.code = code;
    this.status = status;
    this.issues = issues;
  }
}

/** Hex id from the Web Crypto API. Works on plain-HTTP LAN dev (no randomUUID). */
export function randomId(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

let memorySessionId: string | null = null;

/** One anonymous id per browser, stored on the order as sessionId. */
export function getSessionId(): string {
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing && SESSION_PATTERN.test(existing)) return existing;
    const created = randomId(12);
    window.localStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    // Storage blocked: keep one id in memory for this page session.
    if (!memorySessionId) memorySessionId = randomId(12);
    return memorySessionId;
  }
}

function parseIssues(value: unknown): OrderIssue[] {
  if (!Array.isArray(value)) return [];
  const issues: OrderIssue[] = [];
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) continue;
    const e = entry as Record<string, unknown>;
    if (typeof e.dishId === 'string' && typeof e.message === 'string') {
      issues.push({
        dishId: e.dishId,
        code: typeof e.code === 'string' ? e.code : 'UNKNOWN',
        message: e.message,
      });
    }
  }
  return issues;
}

function isOrderCreatedResponse(value: unknown): value is OrderCreatedResponse {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.orderId === 'string' &&
    typeof v.orderNumber === 'string' &&
    typeof v.status === 'string' &&
    typeof v.subtotal === 'number' &&
    typeof v.tax === 'number' &&
    typeof v.total === 'number'
  );
}

export async function placeOrder(
  payload: PlaceOrderPayload
): Promise<OrderCreatedResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch {
    // Safe to retry: the same idempotency key can never create a second order.
    throw new OrderRequestError(
      'NETWORK',
      'We could not reach the server. Check your connection and try again.'
    );
  } finally {
    clearTimeout(timer);
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON body: handled below.
  }

  if (!response.ok) {
    const err =
      typeof data === 'object' && data !== null
        ? (data as { error?: Record<string, unknown> }).error
        : undefined;
    throw new OrderRequestError(
      typeof err?.code === 'string' ? err.code : 'REQUEST_FAILED',
      typeof err?.message === 'string'
        ? err.message
        : 'We could not place your order. Please try again.',
      response.status,
      parseIssues(err?.issues)
    );
  }

  if (!isOrderCreatedResponse(data)) {
    throw new OrderRequestError(
      'BAD_RESPONSE',
      'Something went wrong. Please ask staff to check your order.',
      response.status
    );
  }
  return data;
}