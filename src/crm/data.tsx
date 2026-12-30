import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { rpc, siteRpc, store } from '../lib/api';
import { money } from '../lib/format';

export const STAGES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'] as const;
export type Stage = (typeof STAGES)[number];
export const OWNERS = ['Ines Moreau', 'Daniel Okoro'];
export type Contact = { id: string; name: string; email: string; phone: string; city: string; status: 'lead' | 'customer'; owner: string; tags: string[]; source: string; medium: string; campaign: string; created_at: string };
export type Deal = { id: string; contact_id: string; title: string; service_sku: string; value_cents: number; stage: Stage; lost_reason: string; created_at: string; stage_changed_at: string };
export type Order = { id: string; contact_id: string; deal_id: string | null; number: number; kind: 'product' | 'service'; items: { sku?: string; name: string; option?: string; qty: number; price_cents: number }[]; total_cents: number; status: 'pending' | 'paid' | 'declined' | 'cancelled'; fulfilment: string; source: string; campaign: string; payment_ref?: string | null; created_at: string; paid_at: string | null };
export type Automation = { id: string; name: string; trigger: string; delay_minutes: number; subject: string; body: string; enabled: boolean };
export type Message = { id: string; contact_id: string; automation_id: string | null; subject: string; body?: string; status: 'queued' | 'cancelled'; send_at: string };
export type Task = { id: string; contact_id: string; title: string; due_at: string; done: boolean };
export type Activity = { id: string; contact_id: string; kind: string; title: string; body: string; created_at: string };
export type Traffic = { day: string; source: string; campaign: string; visitors: number; product_views: number; carts: number; checkouts: number };
export type Product = { id: string; sku: string; name: string; kind: 'product' | 'service'; price_cents: number; stock: number };
export type Person = { id: string; name: string; title: string; department: string; city: string; started: string; pay_cents?: number };
export type TimeOff = { id: string; person_id: string; kind: string; from_day: string; to_day: string; note: string; status: 'requested' | 'approved' | 'declined' };
export type Expense = { id: string; vendor: string; category: string; amount_cents: number; day: string; status: 'to_approve' | 'approved' | 'paid' | 'declined' };
export type Snapshot = { people: Person[]; time_off: TimeOff[]; expenses: Expense[]; version: number; products: Product[]; contacts: Contact[]; deals: Deal[]; orders: Order[]; automations: Automation[]; messages: Message[]; tasks: Task[]; recent: Activity[]; traffic: Traffic[] };
export type Workspace = { id: string; slug: string; name: string; industry: string; accent: string; plan: string; monthly_fee_cents: number | null; leads_30: number; open_deals: number; open_value_cents: number; overdue: number; revenue_30_cents: number };
export type Role = 'owner' | 'agency' | 'staff' | 'hr' | 'accounting' | 'fulfilment';
export const ROLES: { role: Role; label: string; who: string }[] = [
  { role: 'owner', label: 'Leadership', who: 'Elise Varga' }, { role: 'staff', label: 'Sales staff', who: 'Ines Moreau' }, { role: 'hr', label: 'HR', who: 'Marta Quill' },
  { role: 'accounting', label: 'Accounting', who: 'Jon Adeyemi' }, { role: 'fulfilment', label: 'Fulfilment', who: 'Sena Park' }, { role: 'agency', label: 'Agency', who: 'All clients' },
];
type Session = { token: string; role: Role };
type Patch = (d: Snapshot) => Partial<Snapshot>;
/** Changes one row of a list, for showing an edit before the server answers. */
export const edit = <T extends { id: string }>(list: T[], id: string, change: Partial<T>) => list.map((x) => (x.id === id ? { ...x, ...change } : x));
type Toast = { id: number; text: string; bad?: boolean };

type Crm = {
  role: Session['role']; workspaces: Workspace[]; ws: Workspace; data: Snapshot; contact(id: string): Contact | undefined;
  switchTo(id: string): void; switching: boolean; viewAs(role: Role): Promise<void>;
  act(fn: string, args: Record<string, unknown>, done?: string, now?: Patch): Promise<unknown>;
  read<T>(fn: string, args: Record<string, unknown>): Promise<T>; reset(): Promise<void>; toast(text: string, bad?: boolean): void; toasts: Toast[];
};
const Ctx = createContext<Crm>(null!);
export const useCrm = () => useContext(Ctx);

const saved = (): Session | null => { try { return JSON.parse(store.get('lh_session') ?? 'null'); } catch { return null; } };

export function CrmProvider({ children }: { children: ReactNode }) {
  // useNavigate returns a new function on every page change. Reading it through a ref keeps
  // the loading effects below from starting again each time.
  const latest = useNavigate();
  const navigate = useRef(latest);
  navigate.current = latest;
  const go = useCallback((to: string, o?: { replace?: boolean }) => { void navigate.current(to, o); }, []);
  const [session, setSession] = useState(saved);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [wsId, setWsId] = useState(() => store.get('lh_ws') ?? '');
  const [data, setData] = useState<Snapshot | null>(null);
  const [shown, setShown] = useState('');
  const [error, setError] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const current = useRef<{ ws: string; data: Snapshot | null }>({ ws: '', data: null });

  const toast = useCallback((text: string, bad?: boolean) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, bad }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  const expired = useCallback((e: unknown) => {
    if ((e as Error).message !== 'session_expired') return false;
    store.del('lh_session'); go('/demo', { replace: true }); return true;
  }, [go]);

  const load = useCallback(async (s: Session, id: string, quiet = false) => {
    const next = await rpc<Snapshot>('lh_snapshot', { p_token: s.token, p_ws: id });
    if (current.current.ws !== id) return; // switched away while loading
    const prev = current.current.data;
    if (prev && !quiet) {
      // Say what arrived from the customer site since the last look.
      const known = new Map(prev.orders.map((o) => [o.id, o.status]));
      for (const o of next.orders) if (o.kind === 'product' && o.status === 'paid' && known.get(o.id) !== 'paid') toast(`Payment confirmed: order #${o.number}, ${money(o.total_cents)}`);
      const deals = new Set(prev.deals.map((d) => d.id));
      for (const d of next.deals) if (!deals.has(d.id)) toast(`New enquiry from ${next.contacts.find((c) => c.id === d.contact_id)?.name}`);
    }
    current.current.data = next;
    setData(next); setShown(id); setError('');
  }, [toast]);

  useEffect(() => {
    if (!session) { go('/demo', { replace: true }); return; }
    let live = true;
    rpc<Workspace[]>('lh_list_workspaces', { p_token: session.token }).then((list) => {
      if (!live) return;
      setWorkspaces(list);
      setWsId((id) => (list.some((w) => w.id === id) ? id : list.find((w) => w.slug === 'lumenhaus')!.id));
    }).catch((e) => { if (live && !expired(e)) setError(e.message); });
    return () => { live = false; };
  }, [session, go, expired, data?.version]);

  const ready = workspaces.some((w) => w.id === wsId);
  useEffect(() => {
    if (!session || !ready) return;
    store.set('lh_ws', wsId);
    // The last client stays on screen until the next one is ready, so nothing flashes.
    current.current = { ws: wsId, data: null };
    load(session, wsId).catch((e) => { if (!expired(e)) setError(e.message); });
    // Cheap check for changes; the full data is fetched only when something moved.
    let busy = false;
    const check = async () => {
      if (busy || document.hidden || !current.current.data) return;
      busy = true;
      try {
        const v = await rpc<number>('lh_version', { p_token: session.token, p_ws: wsId });
        if (current.current.data && Number(v) !== current.current.data.version) await load(session, wsId);
      } catch (e) { expired(e); }
      busy = false;
    };
    const t = setInterval(check, 4000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); };
  }, [session, wsId, ready, load, expired]);

  const ws = workspaces.find((w) => w.id === shown);
  if (!session) return null;
  if (error && !data) return <div className="boot"><div><p>{error}</p><button className="b" onClick={() => location.reload()}>Try again</button></div></div>;
  if (!ws || !data) return <div className="boot crm-boot" role="status">Opening Switchboard</div>;

  const byId = new Map(data.contacts.map((c) => [c.id, c]));
  const read = <T,>(fn: string, args: Record<string, unknown>) => rpc<T>(fn, { p_token: session.token, p_ws: wsId, ...args });
  // Fetch the next view first, then swap, so the screen never goes blank in between.
  async function enter(s: Session) {
    const list = await rpc<Workspace[]>('lh_list_workspaces', { p_token: s.token });
    const id = list.find((w) => w.slug === 'lumenhaus')!.id;
    const next = await rpc<Snapshot>('lh_snapshot', { p_token: s.token, p_ws: id });
    store.set('lh_session', JSON.stringify(s)); store.set('lh_ws', id);
    current.current = { ws: id, data: next };
    setSession(s); setWorkspaces(list); setWsId(id); setData(next); setShown(id); setError('');
    go('/crm');
  }
  return (
    <Ctx value={{
      role: session.role, workspaces, ws, data, toasts, toast, read,
      contact: (id) => byId.get(id),
      switchTo: setWsId, switching: shown !== wsId,
      async viewAs(role) {
        const s = await siteRpc<{ token: string }>('lh_demo_login', { p_role: role });
        await enter({ token: s.token, role });
      },
      async act(fn, args, done, now) {
        const before = current.current.data;
        if (now && before) { const next = { ...before, ...now(before) }; current.current.data = next; setData(next); }
        try {
          const r = await read(fn, args);
          if (done) toast(done);
          await load(session, wsId, true);
          return r ?? true;
        } catch (e) {
          if (now && before) { current.current.data = before; setData(before); }
          if (!expired(e)) { toast((e as Error).message, true); }
          return null;
        }
      },
      async reset() {
        const s = await rpc<Session>('lh_reset', { p_token: session.token });
        await enter(s);
      },
    }}>{children}</Ctx>
  );
}
