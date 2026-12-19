import type { OrderCreatedResponse } from '@/lib/validators/order';

const SESSION_KEY = 'smart-qr-session';
const SESSION_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const ATTEMPT_PREFIX = 'smart-qr-attempt:';
const ATTEMPT_KEY_PATTERN = /^[A-Za-z0-9]{16,64}$/;
const ATTEMPT_TTL_MS = 10 * 60 * 1000;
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

/* ---------- idempotency key that survives a page reload ---------- */

type Attempt = { key: string; fingerprint: string; at: number };

const memoryAttempts = new Map<string, Attempt>();

function isValidAttempt(value: unknown, fingerprint: string): value is Attempt {
  if (typeof value !== 'object' || value === null) return false;
  const a = value as Partial<Attempt>;
  return (
    typeof a.key === 'string' &&
    ATTEMPT_KEY_PATTERN.test(a.key) &&
    a.fingerprint === fingerprint &&
    typeof a.at === 'number' &&
    Date.now() - a.at < ATTEMPT_TTL_MS
  );
}

/**
 * Same table + same cart contents => same key, even after a reload.
 * If a response was lost, retrying can never create a second order.
 */
export function getAttemptKey(token: string, fingerprint: string): string {
  const storageKey = `${ATTEMPT_PREFIX}${token}`;

  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (raw) {
      const stored: unknown = JSON.parse(raw);
      if (isValidAttempt(stored, fingerprint)) return stored.key;
    }
  } catch {
    // Storage blocked or corrupt: fall through to memory.
  }

  const inMemory = memoryAttempts.get(token);
  if (inMemory && isValidAttempt(inMemory, fingerprint)) return inMemory.key;

  const attempt: Attempt = { key: randomId(16), fingerprint, at: Date.now() };
  memoryAttempts.set(token, attempt);
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(attempt));
  } catch {
    // Memory copy is enough for this page session.
  }
  return attempt.key;
}

export function clearAttemptKey(token: string): void {
  memoryAttempts.delete(token);
  try {
    window.sessionStorage.removeItem(`${ATTEMPT_PREFIX}${token}`);
  } catch {
    // Nothing to clean up.
  }
}

/* ---------- request ---------- */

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
  } catch (error) {
    // Safe to retry: the same idempotency key can never create a second order.
    const aborted = error instanceof DOMException && error.name === 'AbortError';
    throw new OrderRequestError(
      aborted ? 'TIMEOUT' : 'NETWORK',
      aborted
        ? 'The order is taking longer than expected. Tap "Try again". It will not create a duplicate order.'
        : 'We could not reach the server. Check your connection and tap "Try again".'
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
    const code = typeof err?.code === 'string' ? err.code : 'REQUEST_FAILED';
    const message =
      code === 'INVALID_REQUEST'
        ? 'Part of your cart could not be sent. Please remove some items, or clear the cart, and try again.'
        : typeof err?.message === 'string'
          ? err.message
          : 'We could not place your order. Please try again.';
    throw new OrderRequestError(code, message, response.status, parseIssues(err?.issues));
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