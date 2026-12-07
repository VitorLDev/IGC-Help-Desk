export function parseDateRange(fromValue: unknown, toValue: unknown) {
  const now = new Date();
  const from = typeof fromValue === 'string'
    ? new Date(fromValue)
    : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const to = typeof toValue === 'string' ? new Date(toValue) : now;

  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime())) return null;
  if (typeof toValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(toValue)) {
    to.setUTCDate(to.getUTCDate() + 1);
  }
  if (from >= to || to.getTime() - from.getTime() > 366 * 24 * 60 * 60 * 1000) return null;
  return { from, to };
}
