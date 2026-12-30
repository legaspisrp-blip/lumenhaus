import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router';
import { Building2, Contact as ContactIcon, KanbanSquare, LayoutDashboard, Link2, Mail, Menu, Package, RotateCcw, Store } from 'lucide-react';
import './crm.css';
import { CrmProvider, useCrm } from './data';
import { Automations } from './Automations';
import { Campaigns } from './Campaigns';
import { Clients } from './Clients';
import { Contacts } from './Contacts';
import { Orders } from './Orders';
import { Overview } from './Overview';
import { Pipeline } from './Pipeline';
import { Modal } from './ui';

export default function Crm() {
  return <CrmProvider><Shell /></CrmProvider>;
}

function Shell() {
  const { role, workspaces, ws, data, switchTo, toasts, reset, toast } = useCrm();
  const [menu, setMenu] = useState(false);
  const [asking, setAsking] = useState(false);
  const { pathname } = useLocation();
  // A popover, reopened for each message, so toasts stay above any open dialog.
  const tray = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = tray.current!;
    if (t.matches(':popover-open')) t.hidePopover();
    if (toasts.length) t.showPopover();
  }, [toasts]);
  const fresh = data.deals.filter((d) => d.stage === 'new').length;
  const nav = [
    ['', 'Overview', LayoutDashboard], ['contacts', 'Contacts', ContactIcon], ['pipeline', 'Pipeline', KanbanSquare], ['orders', 'Orders', Package],
    ['automations', 'Automations', Mail], ['campaigns', 'Campaigns', Link2],
  ] as const;
  document.title = `${ws.name}, Switchboard`;
  return (
    <div className="crm">
      <header className="bar"><button className="ib" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Menu size={20} /></button><b>{ws.name}</b></header>
      <aside className="rail" data-open={menu || undefined} onClick={(e) => (e.target as HTMLElement).closest('a') && setMenu(false)}>
        <p className="brand"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="1" y="4" width="20" height="14" rx="7" fill="#f6c46e" /><circle cx="14" cy="11" r="5" fill="#23282e" /></svg>Switchboard</p>
        {role === 'agency' ? (
          <label className="ws"><span>Client</span>
            <select value={ws.id} onChange={(e) => { switchTo(e.target.value); setMenu(false); }}>{workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
          </label>
        ) : <p className="ws"><span>Workspace</span><b>{ws.name}</b></p>}
        <nav aria-label="CRM">
          {role === 'agency' && <NavLink to="/crm/clients"><Building2 size={18} />All clients</NavLink>}
          {nav.map(([to, label, Icon]) => <NavLink key={to} to={to ? `/crm/${to}` : '/crm'} end={!to}><Icon size={18} />{label}{to === 'pipeline' && fresh > 0 && <b aria-label={`${fresh} new`}>{fresh}</b>}</NavLink>)}
        </nav>
        <div className="rail-foot">
          <Link to="/"><Store size={16} />Customer site</Link>
          <button onClick={() => setAsking(true)}><RotateCcw size={16} />Reset sample data</button>
          <Link to="/demo" className="who">{role === 'agency' ? 'Viewing as the agency' : 'Viewing as the owner'}<span>Change</span></Link>
        </div>
      </aside>
      {menu && <button className="scrim" aria-label="Close menu" onClick={() => setMenu(false)} />}
      <main className="work" key={ws.id + pathname.split('/')[2]}>
        <Routes>
          <Route index element={<Overview />} />
          <Route path="contacts/:id?" element={<Contacts />} />
          <Route path="pipeline" element={<Pipeline />} />
          <Route path="orders" element={<Orders />} />
          <Route path="automations" element={<Automations />} />
          <Route path="campaigns" element={<Campaigns />} />
          {role === 'agency' && <Route path="clients" element={<Clients />} />}
          <Route path="*" element={<Navigate to="/crm" replace />} />
        </Routes>
      </main>
      <div ref={tray} popover="manual" className="toasts" role="status">{toasts.map((t) => <p key={t.id} className={t.bad ? 'bad' : undefined}>{t.text}</p>)}</div>
      {asking && (
        <Modal title="Reset the sample data?" onClose={() => setAsking(false)}>
          <p>Everything you added or changed in this demo is replaced with fresh sample data.</p>
          <div className="end"><button className="b" onClick={() => setAsking(false)}>Keep my changes</button>
            <button className="b main" onClick={async () => { setAsking(false); try { await reset(); toast('Sample data reset'); } catch (e) { toast((e as Error).message, true); } }}>Reset sample data</button></div>
        </Modal>
      )}
    </div>
  );
}
