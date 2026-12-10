export function formatBillingMonth(yyyyMm: string): string {
  const parts = yyyyMm.split('-');
  if (parts.length === 2 && parts[0].length === 4 && parts[1].length === 2) {
    return `${parts[1]}-${parts[0]}`;
  }
  return yyyyMm;
}
