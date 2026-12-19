// How the site writes sizes and dates (plan §9).

const MB = new Intl.NumberFormat("en", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Decimal megabytes, one decimal place: 102668168 → "102.7 MB". */
export function formatSize(bytes: number): string {
  return `${MB.format(bytes / 1_000_000)} MB`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * "15 Dec 2026", in UTC so the prerendered page and the browser agree. Spelled out by hand:
 * Intl's short months differ between engines ("Sep" or "Sept").
 */
export function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
