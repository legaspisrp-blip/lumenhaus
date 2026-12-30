import { useState } from 'react';
import { Copy } from 'lucide-react';
import { campaignName, money, num, pct, sourceName } from '../lib/format';
import { useCrm } from './data';
import { Page } from './ui';

type Row = { source: string; campaign: string; visitors: number; leads: number; customers: Set<string>; revenue: number };

export function Campaigns() {
  const { data, ws, toast } = useCrm();
  const rows = new Map<string, Row>();
  const row = (source: string, campaign: string) => {
    const k = `${source}|${campaign}`;
    if (!rows.has(k)) rows.set(k, { source, campaign, visitors: 0, leads: 0, customers: new Set(), revenue: 0 });
    return rows.get(k)!;
  };
  for (const t of data.traffic) row(t.source, t.campaign).visitors += t.visitors;
  for (const c of data.contacts) row(c.source, c.campaign).leads++;
  for (const o of data.orders) if (o.status === 'paid') { const r = row(o.source, o.campaign); r.customers.add(o.contact_id); r.revenue += o.total_cents; }
  const list = [...rows.values()].sort((a, b) => b.revenue - a.revenue);
  const max = Math.max(1, ...list.map((r) => r.revenue));

  const [page, setPage] = useState('');
  const [source, setSource] = useState('instagram');
  const [name, setName] = useState('evening-rooms');
  const slug = name.trim().toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replaceAll(/^-|-$/g, '');
  const medium = source === 'newsletter' ? 'email' : source === 'google' ? 'cpc' : 'social';
  const link = `${location.origin}${import.meta.env.BASE_URL}${page}?utm_source=${source}&utm_medium=${medium}${slug ? `&utm_campaign=${slug}` : ''}`;
  return (
    <Page title="Campaigns" sub="Last 90 days. Each lead and sale is credited to the link that brought them in.">
      <div className="table"><table>
        <thead><tr><th>Campaign</th><th className="r">Visitors</th><th className="r">Leads</th><th className="r">Customers</th><th className="r">Visitors who paid</th><th className="r">Revenue</th><th><span className="sr">Share of best</span></th></tr></thead>
        <tbody>{list.map((r) => <tr key={r.source + r.campaign}><td><b>{campaignName(r.campaign)}</b><small>{sourceName(r.source)}</small></td><td className="r">{num(r.visitors)}</td><td className="r">{r.leads}</td><td className="r">{r.customers.size}</td><td className="r">{r.visitors ? pct(r.customers.size / r.visitors) : ''}</td><td className="r">{money(r.revenue)}</td><td className="meter"><i style={{ width: `${(100 * r.revenue) / max}%` }} /></td></tr>)}</tbody>
      </table></div>
      <p className="hint">Some visits can’t be traced. Private browsing, blocked cookies and switching devices all show up as Direct.</p>
      {ws.slug === 'lumenhaus' && <section className="panel builder">
        <h2>Make a campaign link</h2>
        <p>Share it in a post or ad. Anyone who arrives through it is counted here.</p>
        <div className="form three">
          <label>Page<select value={page} onChange={(e) => setPage(e.target.value)}><option value="">Homepage</option><option value="halo">Halo Lamp</option><option value="services/design">Lighting design</option><option value="services/installation">Installation</option></select></label>
          <label>Where you’ll share it<select value={source} onChange={(e) => setSource(e.target.value)}>{['instagram', 'facebook', 'tiktok', 'google', 'newsletter', 'linkedin'].map((s) => <option key={s} value={s}>{sourceName(s)}</option>)}</select></label>
          <label>Campaign name<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>
        </div>
        <div className="copy"><code>{link}</code><button className="b main" onClick={() => navigator.clipboard.writeText(link).then(() => toast('Link copied'), () => toast('Couldn’t copy. Select the link and copy it by hand.', true))}><Copy size={15} />Copy link</button><a className="b" href={link} target="_blank" rel="noopener">Try it</a></div>
      </section>}
    </Page>
  );
}
