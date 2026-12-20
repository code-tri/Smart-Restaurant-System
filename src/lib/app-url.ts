const LIVE_APP_URL = 'https://smart-restaurant-system-p8cu.vercel.app';

function isLocalOrigin(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(url);
}

/** Public site origin for table QR links. Never falls back to localhost. */
export function getPublicAppUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '');
  if (configured && !isLocalOrigin(configured)) {
    return configured;
  }
  return LIVE_APP_URL;
}

export function tableQrUrl(token: string): string {
  return `${getPublicAppUrl()}/t/${token}`;
}
