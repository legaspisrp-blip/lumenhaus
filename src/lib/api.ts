const BASE = import.meta.env.VITE_SUPABASE_URL ?? '';
const KEY = import.meta.env.VITE_SUPABASE_KEY ?? '';

export class ApiError extends Error {}

export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: KEY },
      body: JSON.stringify(args),
    });
  } catch {
    throw new ApiError('Can’t reach the server. Check your connection and try again.');
  }
  const text = await res.text();
  let body: any = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* a proxy or outage page, not JSON */ }
  if (!res.ok) throw new ApiError(body?.message ?? 'The server didn’t answer properly. Try again in a minute.');
  return body as T;
}

// Private-mode browsers can refuse storage; the site should still work for one visit.
const memory = new Map<string, string>();
export const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return memory.get(k) ?? null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { memory.set(k, v); } },
  del(k: string) { try { localStorage.removeItem(k); } catch { memory.delete(k); } },
};

/* Every visitor gets a private copy of the sample data, reached through this key. */
let opening: Promise<string> | null = null;
export function sandboxKey(): Promise<string> {
  const k = store.get('lh_key');
  if (k) return Promise.resolve(k);
  opening ??= rpc<string>('lh_open_sandbox')
    .then((key) => { store.set('lh_key', key); return key; })
    .finally(() => { opening = null; });
  return opening;
}

/** Calls a customer-site function, starting a fresh sandbox once if the old one was cleared. */
export async function siteRpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  try {
    return await rpc<T>(fn, { p_key: await sandboxKey(), ...args });
  } catch (e) {
    if (!(e instanceof ApiError) || e.message !== 'sandbox_expired') throw e;
    store.del('lh_key');
    return rpc<T>(fn, { p_key: await sandboxKey(), ...args });
  }
}

/* Attribution: the last campaign link wins; a plain visit never overwrites one. */
export type Attribution = { source: string; medium: string; campaign: string };
export function attribution(): Attribution {
  try { return { source: 'direct', medium: '', campaign: '', ...JSON.parse(store.get('lh_attr') ?? '{}') }; }
  catch { return { source: 'direct', medium: '', campaign: '' }; }
}
export function captureAttribution() {
  const q = new URLSearchParams(location.search);
  if (q.get('utm_source')) {
    store.set('lh_attr', JSON.stringify({ source: q.get('utm_source'), medium: q.get('utm_medium') ?? '', campaign: q.get('utm_campaign') ?? '' }));
  }
}
export function visitorId() {
  let v = store.get('lh_visitor');
  if (!v) { v = crypto.randomUUID(); store.set('lh_visitor', v); }
  return v;
}
export const identity = () => ({ visitor_id: visitorId(), ...attribution() });

/* Page views wait in a queue until the visitor does something, so a bounce or a crawler
   never costs a database copy. */
type SiteEvent = { type: 'page_view' | 'product_view' | 'add_to_cart'; page: string; ref?: string };
const queue: object[] = [];
export function track(e: SiteEvent) {
  queue.push({ ...identity(), ...e });
  if (queue.length > 30) queue.shift();
  if (store.get('lh_key') || e.type !== 'page_view') void flush();
}
export async function flush() {
  if (!queue.length) return;
  const events = queue.splice(0, 30);
  try { await siteRpc('lh_track', { p_events: events }); } catch { /* tracking must never break the page */ }
}
