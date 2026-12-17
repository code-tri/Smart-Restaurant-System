const DEFAULT_CURRENCY = 'USD';

export function formatMoney(
  minorUnits: number,
  currency: string = DEFAULT_CURRENCY
): string {
  const safeUnits = Number.isFinite(minorUnits) ? minorUnits : 0;
  const code = (currency || DEFAULT_CURRENCY).toUpperCase();

  try {
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
    });
    const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
    const major = safeUnits / Math.pow(10, fractionDigits);
    return formatter.format(major);
  } catch {
    return `${code} ${(safeUnits / 100).toFixed(2)}`;
  }
}
