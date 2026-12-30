import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ago, day, money, num, pct, sourceName } from '../lib/format';
import { edit, useCrm, type Order } from './data';
import { Bills, CashPanel } from './Money';
import { Requests } from './People';
import { Empty, Page, Segments } from './ui';

const DAY = 86400000;
const midnight = () => new Date().setHours(0, 0, 0, 0);

export function Overview() {
  const { data, ws, contact, role } = useCrm();
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const end = midnight() + DAY, start = end - range * DAY;
  const within = (iso: string | null, a = start, b = end) => !!iso && +new Date(iso) >= a && +new Date(iso) < b;
  const local = (d: string) => +new Date(`${d}T00:00`);

  function totals(a: number, b: number) {
    const paid = data.orders.filter((o) => o.status === 'paid' && within(o.paid_at, a, b));
    const t = data.traffic.filter((x) => local(x.day) >= a && local(x.day) < b);
    const sum = (k: 'visitors' | 'product_views' | 'carts' | 'checkouts') => t.reduce((n, x) => n + x[k], 0);
    const buyers = new Set(paid.map((o) => o.contact_id)).size;
    return { revenue: paid.reduce((n, o) => n + o.total_cents, 0), leads: data.contacts.filter((c) => within(c.created_at, a, b)).length, buyers,
      visitors: sum('visitors'), views: sum('product_views'), carts: sum('carts'), checkouts: sum('checkouts'),
      productBuyers: new Set(paid.filter((o) => o.kind === 'product').map((o) => o.contact_id)).size, paid };
  }
  const now = totals(start, end);
  const before = range < 90 ? totals(start - range * DAY, start) : null;
  const waiting = data.orders.filter((o) => o.status === 'pending');
  const open = data.deals.filter((d) => d.stage !== 'won' && d.stage !== 'lost');

  const funnel: [string, number][] = [['Visited', now.visitors], ['Viewed a product', now.views], ['Added to cart', now.carts], ['Started checkout', now.checkouts], ['Paid', now.productBuyers]];
  const sources = Object.values(data.contacts.filter((c) => within(c.created_at)).reduce<Record<string, { s: string; leads: number; revenue: number }>>((m, c) => {
    (m[c.source] ??= { s: c.source, leads: 0, revenue: 0 }).leads++; return m;
  }, {}));
  for (const o of now.paid) { const s = sources.find((x) => x.s === o.source); if (s) s.revenue += o.total_cents; }
  sources.sort((a, b) => b.leads - a.leads);
  const maxLeads = Math.max(1, ...sources.map((s) => s.leads));
  const tasks = data.tasks.filter((t) => !t.done);

  return (
    <Page title={ws.name} sub={`${ws.industry}. ${tasks.length ? `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} to do` : 'Nothing due'}, ${open.length} open deals worth ${money(open.reduce((n, d) => n + d.value_cents, 0))}.`}
      actions={<Segments<7 | 30 | 90> label="Date range" value={range} onChange={setRange} options={[[7, '7 days'], [30, '30 days'], [90, '90 days']]} />}>
      <section className="kpis">
        <div className="hero-kpi"><h2>Confirmed revenue</h2><p>{money(now.revenue)}</p><Delta now={now.revenue} was={before?.revenue} range={range} /></div>
        <div><h2>New leads</h2><p>{num(now.leads)}</p><Delta now={now.leads} was={before?.leads} range={range} /></div>
        <div><h2>Paying customers</h2><p>{num(now.buyers)}</p><Delta now={now.buyers} was={before?.buyers} range={range} /></div>
        <div><h2>Visitors who paid</h2><p>{now.visitors ? pct(now.buyers / now.visitors) : '0%'}</p><small>{num(now.visitors)} visitors</small></div>
        <div><h2>Awaiting payment</h2><p>{money(waiting.reduce((n, o) => n + o.total_cents, 0))}</p><small><Link to="/crm/invoices">{waiting.length} {waiting.length === 1 ? 'invoice' : 'invoices'}</Link>, not in revenue</small></div>
      </section>
      {role === 'owner' && <Decisions />}
      <div className="split wide">
        <section className="panel"><h2>Revenue by {range === 90 ? 'week' : 'day'}</h2><RevenueChart orders={now.paid} start={start} end={end} step={range === 90 ? 7 : 1} /></section>
        <section className="panel"><h2>From visit to purchase</h2>
          <ol className="funnel">{funnel.map(([label, n], i) => (
            <li key={label}><span>{label}</span><b>{num(n)}</b><i style={{ width: `${(100 * n) / Math.max(1, funnel[0][1])}%` }} /><small>{i ? `${pct(n / Math.max(1, funnel[i - 1][1]), 0)} went on` : ' '}</small></li>))}
          </ol>
        </section>
      </div>
      {role === 'owner' && <div className="split even"><CashPanel /><Sellers since={start} /></div>}
      <div className="split three">
        <section className="panel"><h2>Where leads came from</h2>
          {sources.length ? <table className="bars"><thead><tr><th>Source</th><th><span className="sr">Share</span></th><th>Leads</th><th>Revenue</th></tr></thead>
            <tbody>{sources.map((s) => <tr key={s.s}><td>{sourceName(s.s)}</td><td><i style={{ width: `${(100 * s.leads) / maxLeads}%` }} /></td><td>{s.leads}</td><td>{money(s.revenue)}</td></tr>)}</tbody></table> : <Empty>No leads in this period.</Empty>}
        </section>
        <Tasks />
        <section className="panel"><h2>Latest activity</h2>
          <ul className="feed">{data.recent.slice(0, 7).map((a) => <li key={a.id}><Link to={`/crm/contacts/${a.contact_id}`}><b>{contact(a.contact_id)?.name}</b><span>{a.title}</span></Link><small>{ago(a.created_at)}</small></li>)}</ul>
        </section>
      </div>
    </Page>
  );
}

export function Tasks() {
  const { data, act } = useCrm();
  const tasks = data.tasks.filter((t) => !t.done);
  return <section className="panel"><h2>To do</h2>
    {tasks.length ? <ul className="todo">{tasks.slice(0, 7).map((t) => {
      const late = +new Date(t.due_at) < Date.now();
      return <li key={t.id}><input type="checkbox" checked={false} aria-label={`Mark done: ${t.title}`} onChange={() => act('lh_save_task', { p_task: t.id, p: { done: true } }, 'Task done', (d) => ({ tasks: edit(d.tasks, t.id, { done: true }) }))} />
        <Link to={`/crm/contacts/${t.contact_id}`}>{t.title}</Link><small className={late ? 'late' : undefined}>{late ? 'Overdue' : `Due ${ago(t.due_at)}`}</small></li>;
    })}</ul> : <Empty>All done. New enquiries add a task here.</Empty>}
  </section>;
}

/** Leadership only: what is stuck until someone says yes or no. */
function Decisions() {
  const { data } = useCrm();
  const bills = data.expenses.filter((e) => e.status === 'to_approve'), off = data.time_off.filter((t) => t.status === 'requested');
  if (!bills.length && !off.length) return null;
  return <section className="panel gap decide"><h2>Waiting for your decision</h2><div>{bills.length > 0 && <div><h3>Bills</h3><Bills list={bills} none="" /></div>}{off.length > 0 && <div><h3>Time off</h3><Requests list={off} /></div>}</div></section>;
}

function Sellers({ since }: { since: number }) {
  const { data } = useCrm();
  const rows = [...new Set(data.contacts.map((c) => c.owner).filter(Boolean))].map((o) => {
    const mine = new Set(data.contacts.filter((c) => c.owner === o).map((c) => c.id)), deals = data.deals.filter((d) => mine.has(d.contact_id));
    const done = deals.filter((d) => (d.stage === 'won' || d.stage === 'lost') && +new Date(d.stage_changed_at) >= since), won = done.filter((d) => d.stage === 'won');
    return { o, open: deals.filter((d) => d.stage !== 'won' && d.stage !== 'lost').length, won: won.length, rate: done.length ? won.length / done.length : null, value: won.reduce((n, d) => n + d.value_cents, 0) };
  }).sort((a, b) => b.value - a.value);
  return <section className="panel"><h2>Sales by person</h2><table className="bars plain"><thead><tr><th>Person</th><th>Open</th><th>Won</th><th>Win rate</th><th>Won value</th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.o}><td>{r.o}</td><td>{r.open}</td><td>{r.won}</td><td>{r.rate === null ? 'None closed' : pct(r.rate, 0)}</td><td>{money(r.value)}</td></tr>)}</tbody></table></section>;
}

function Delta({ now, was, range }: { now: number; was?: number; range: number }) {
  if (!was) return <small>{was === undefined ? 'All sample history' : `None in the ${range} days before`}</small>;
  const d = (now - was) / was;
  return <small className={d >= 0 ? 'up' : 'down'}>{d >= 0 ? 'Up' : 'Down'} {pct(Math.abs(d), 0)} on the {range} days before</small>;
}

function RevenueChart({ orders, start, end, step }: { orders: Order[]; start: number; end: number; step: number }) {
  const [at, setAt] = useState<number | null>(null);
  // Drawn at its real width, so labels stay the same size on a large screen.
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useLayoutEffect(() => {
    const fit = () => setWidth(Math.max(320, Math.round(box.current!.clientWidth)));
    const seen = new ResizeObserver(fit);
    fit(); seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);
  const n = Math.ceil((end - start) / (step * DAY));
  const bins = Array.from({ length: n }, (_, i) => ({ from: start + i * step * DAY, product: 0, service: 0 }));
  for (const o of orders) bins[Math.min(n - 1, Math.max(0, Math.floor((+new Date(o.paid_at!) - start) / (step * DAY))))][o.kind] += o.total_cents;
  const top = Math.max(1, ...bins.map((b) => b.product + b.service));
  const unit = [50000, 100000, 200000, 250000, 500000, 1000000, 2000000, 5000000].find((u) => top / u <= 4) ?? 10000000;
  const max = Math.ceil(top / unit) * unit;
  const W = width, H = 250, L = 46, B = 24, T = 8, ph = H - B - T, bw = (W - L) / n;
  const y = (v: number) => T + ph - (v / max) * ph;
  const w = Math.min(26, bw * 0.7);
  const hit = at !== null ? bins[at] : null;
  const label = (b: { from: number }) => (step === 1 ? day(b.from) : `${day(b.from)} to ${day(Math.min(end - 1, b.from + 6 * DAY))}`);
  const bar = (x: number, y0: number, h: number, cls: string, round: boolean) => {
    if (h <= 0.5) return null;
    const r = round ? Math.min(4, h, w / 2) : 0;
    return <path className={cls} d={`M${x} ${y0 + h}V${y0 + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y0 + h}z`} />;
  };
  return (
    <div className="chart" onMouseLeave={() => setAt(null)}>
      <ul className="legend"><li><i className="service" />Services</li><li><i className="product" />Products</li></ul>
      <div className="plot" ref={box}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Confirmed revenue over time. The same figures follow in a table.">
          {Array.from({ length: Math.round(max / unit) + 1 }, (_, i) => i * unit).map((v) => <g key={v}><line x1={L} x2={W} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v >= 100000 ? `$${v / 100000}k` : money(v)}</text></g>)}
          {bins.map((b, i) => {
            const x = L + i * bw + (bw - w) / 2, hp = (b.product / max) * ph, hs = (b.service / max) * ph, gap = hp && hs ? 2 : 0;
            return <g key={i} opacity={at === null || at === i ? 1 : 0.45}>{bar(x, y(b.product), hp, 'product', !hs)}{bar(x, y(b.product) - hs, Math.max(0, hs - gap), 'service', true)}
              {(i % Math.ceil(n / 6) === 0) && <text x={x + w / 2} y={H - 6} textAnchor="middle">{day(b.from)}</text>}
              <rect x={L + i * bw} y={T} width={bw} height={ph} fill="transparent" onMouseEnter={() => setAt(i)} onClick={() => setAt(i)} /></g>;
          })}
        </svg>
        {hit && <div className="tip" style={{ left: `${((L + (at! + 0.5) * bw) / W) * 100}%`, transform: `translateX(${at! > n * 0.7 ? '-100%' : at! < n * 0.2 ? '0' : '-50%'})` }}><b>{label(hit)}</b><span>Services {money(hit.service)}</span><span>Products {money(hit.product)}</span></div>}
      </div>
      <div className="sr"><table><caption>Confirmed revenue</caption><thead><tr><th>Period</th><th>Services</th><th>Products</th></tr></thead><tbody>{bins.map((b) => <tr key={b.from}><td>{label(b)}</td><td>{money(b.service)}</td><td>{money(b.product)}</td></tr>)}</tbody></table></div>
    </div>
  );
}
