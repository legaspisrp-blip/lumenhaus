import { useState } from 'react';
import { useNavigate } from 'react-router';
import { siteRpc, store } from '../lib/api';

const LINKS = [
  ['Instagram ad', '?utm_source=instagram&utm_medium=social&utm_campaign=evening-rooms'],
  ['Google search', 'halo?utm_source=google&utm_medium=cpc&utm_campaign=halo-search'],
  ['Studio letter', 'services/design?utm_source=newsletter&utm_medium=email&utm_campaign=studio-letter'],
];

export function Demo() {
  const go = useNavigate();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  async function enter(role: 'owner' | 'agency') {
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
        <button onClick={() => enter('owner')} disabled={!!busy}><h2>View as the owner</h2><p>Run Lumenhaus: leads, pipeline, orders and what each campaign earned.</p><span>{busy === 'owner' ? 'Opening' : 'Open Lumenhaus'}</span></button>
        <button onClick={() => enter('agency')} disabled={!!busy}><h2>View as the agency</h2><p>Look after several clients from one place, each with separate data.</p><span>{busy === 'agency' ? 'Opening' : 'Open all clients'}</span></button>
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="arrive">
        <h2>Or arrive as a customer</h2>
        <p>Open a campaign link in a new tab, then enquire or buy. The CRM records where you came from.</p>
        <ul>{LINKS.map(([t, h]) => <li key={t}><a href={import.meta.env.BASE_URL + h} target="_blank" rel="noopener">{t}</a></li>)}</ul>
      </div>
    </section>
  );
}
