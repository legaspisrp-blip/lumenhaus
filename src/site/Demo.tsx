import { useState } from 'react';
import { useNavigate } from 'react-router';
import { siteRpc, store } from '../lib/api';
import { Tutorial } from './Tutorial';

const LINKS = [
  ['Instagram ad', '?utm_source=instagram&utm_medium=social&utm_campaign=evening-rooms'],
  ['Google search', 'halo?utm_source=google&utm_medium=cpc&utm_campaign=halo-search'],
  ['Studio letter', 'services/design?utm_source=newsletter&utm_medium=email&utm_campaign=studio-letter'],
];

type Role = 'owner' | 'staff' | 'hr' | 'accounting' | 'fulfilment' | 'agency';
const DESKS: [Role, string, string][] = [
  ['staff', 'Sales staff', 'One designer’s own customers, deals and tasks.'], ['hr', 'HR', 'The team, pay and time off. No customer data.'],
  ['accounting', 'Accounting', 'Invoices, overdue payments and bills to pay.'], ['fulfilment', 'Fulfilment', 'What to pack, ship and schedule. No prices.'],
];

export function Demo() {
  const go = useNavigate();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  async function enter(role: Role) {
    setBusy(role); setError('');
    try {
      const s = await siteRpc<{ token: string }>('lh_demo_login', { p_role: role });
      store.set('lh_session', JSON.stringify({ token: s.token, role }));
      go('/crm');
    } catch (e) { setError((e as Error).message); setBusy(''); }
  }
  return (
    <section className="wrap demo">
      <h1>Step behind the counter</h1>
      <p className="lead">Switchboard is the CRM that runs this store. You get your own copy with sample customers, and anything you did on the site is already in it.</p>
      <div className="doors">
        <button onClick={() => enter('owner')} disabled={!!busy}><h2>Leadership</h2><p>The whole company: revenue, sales by person, spending, and the decisions waiting for a yes or no.</p><span>{busy === 'owner' ? 'Opening' : 'Open Lumenhaus'}</span></button>
        <button onClick={() => enter('agency')} disabled={!!busy}><h2>Agency</h2><p>Look after several clients from one place, each with separate data.</p><span>{busy === 'agency' ? 'Opening' : 'Open all clients'}</span></button>
      </div>
      <h2>Or sit at one desk</h2>
      <ul className="desks">{DESKS.map(([r, t, d]) => <li key={r}><button onClick={() => enter(r)} disabled={!!busy}><b>{busy === r ? 'Opening' : t}</b><span>{d}</span></button></li>)}</ul>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="learn">
        <div><h2>First time here?</h2><p>This two-minute tour explains each part of the CRM out loud. Captions are included.</p></div>
        <Tutorial />
      </div>
      <div className="arrive">
        <h2>Or arrive as a customer</h2>
        <p>Open a campaign link in a new tab, then enquire or buy. The CRM records where you came from.</p>
        <ul>{LINKS.map(([t, h]) => <li key={t}><a href={import.meta.env.BASE_URL + h} target="_blank" rel="noopener">{t}</a></li>)}</ul>
      </div>
    </section>
  );
}
