export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

export function customerIdForPhone(phone: string): string {
  return `customer-${phone}`;
}

/** pointsPerUnit is points per 1 whole currency unit. Money is stored in minor units. */
export function pointsForTotal(totalMinorUnits: number, pointsPerUnit: number): number {
  const rate = Number.isFinite(pointsPerUnit) ? Math.max(0, pointsPerUnit) : 0;
  const wholeUnits = Math.floor(Math.max(0, totalMinorUnits) / 100);
  return Math.round(wholeUnits * rate);
}
