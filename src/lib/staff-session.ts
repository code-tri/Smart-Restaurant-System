import type { StaffRole, StaffSession } from '@/types';

export const STAFF_COOKIE = 'srs_staff';
export const STAFF_SESSION_HOURS = 12;

const ROLE_NAMES: Record<StaffRole, string> = {
  waiter: 'Waiter',
  kitchen: 'Kitchen',
  admin: 'Admin',
};

type SessionPayload = {
  role: StaffRole;
  name: string;
  exp: number;
};

function encoder() {
  return new TextEncoder();
}

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  for (const byte of arr) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array | null {
  try {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/');
    const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
    const binary = atob(padded + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function sessionSecret(): string {
  return process.env.STAFF_SESSION_SECRET?.trim() ?? '';
}

async function hmac(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder().encode(value));
  return toBase64Url(signature);
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function matchStaffPin(pin: string): StaffRole | null {
  const waiter = process.env.STAFF_PIN_WAITER?.trim();
  const kitchen = process.env.STAFF_PIN_KITCHEN?.trim();
  const admin = process.env.STAFF_PIN_ADMIN?.trim();

  if (admin && safeEqual(pin, admin)) return 'admin';
  if (kitchen && safeEqual(pin, kitchen)) return 'kitchen';
  if (waiter && safeEqual(pin, waiter)) return 'waiter';
  return null;
}

export function sessionForRole(role: StaffRole): StaffSession {
  return {
    id: `pin-${role}`,
    name: ROLE_NAMES[role],
    role,
  };
}

export async function createStaffCookieValue(role: StaffRole): Promise<string | null> {
  const secret = sessionSecret();
  if (!secret) return null;

  const payload: SessionPayload = {
    role,
    name: ROLE_NAMES[role],
    exp: Date.now() + STAFF_SESSION_HOURS * 60 * 60 * 1000,
  };
  const body = toBase64Url(encoder().encode(JSON.stringify(payload)));
  const signature = await hmac(secret, body);
  return `${body}.${signature}`;
}

export async function readStaffCookieValue(
  value: string | undefined
): Promise<StaffSession | null> {
  const secret = sessionSecret();
  if (!secret || !value) return null;

  const [body, signature] = value.split('.');
  if (!body || !signature) return null;

  const expected = await hmac(secret, body);
  if (!safeEqual(signature, expected)) return null;

  const bytes = fromBase64Url(body);
  if (!bytes) return null;

  try {
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as SessionPayload;
    if (
      payload.role !== 'waiter' &&
      payload.role !== 'kitchen' &&
      payload.role !== 'admin'
    ) {
      return null;
    }
    if (!Number.isFinite(payload.exp) || payload.exp < Date.now()) return null;
    return {
      id: `pin-${payload.role}`,
      name: payload.name || ROLE_NAMES[payload.role],
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export function roleCanAccess(sessionRole: StaffRole, required?: StaffRole): boolean {
  if (!required) return true;
  if (sessionRole === 'admin') return true;
  return sessionRole === required;
}

export function homeForRole(role: StaffRole): string {
  if (role === 'kitchen') return '/kitchen';
  if (role === 'admin') return '/staff/orders';
  return '/staff/orders';
}
