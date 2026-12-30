export const money = (cents: number, opts: { compact?: boolean } = {}) =>
  new Intl.NumberFormat('en-US', opts.compact && Math.abs(cents) >= 1_000_000
    ? { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }
    : { style: 'currency', currency: 'USD', maximumFractionDigits: cents % 100 ? 2 : 0, minimumFractionDigits: 0 }).format(cents / 100);
export const num = (n: number) => n.toLocaleString('en-US');
export const pct = (n: number, d = 1) => `${(n * 100).toFixed(d)}%`;
export const day = (iso: string | number | Date) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const dayTime = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export function ago(iso: string) {
  const m = (Date.now() - +new Date(iso)) / 60000;
  if (m < -1440) return `in ${Math.round(-m / 1440)}d`;
  if (m < -60) return `in ${Math.round(-m / 60)}h`;
  if (m < -1) return `in ${Math.round(-m)}m`;
  if (m < 1) return 'just now';
  if (m < 60) return `${Math.floor(m)}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  if (m < 1440 * 14) return `${Math.floor(m / 1440)}d ago`;
  return day(iso);
}
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const SOURCES: Record<string, string> = { tiktok: 'TikTok', google: 'Google', newsletter: 'Newsletter', manual: 'Added by hand', linkedin: 'LinkedIn', youtube: 'YouTube' };
export const sourceName = (s: string) => SOURCES[s] ?? cap(s);
export const campaignName = (s: string) => (s ? cap(s.replaceAll(/[-_]/g, ' ')) : 'No campaign');
