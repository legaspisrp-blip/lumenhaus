import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router';
import { Boxes, Building2, CalendarDays, Contact as ContactIcon, FileText, KanbanSquare, LayoutDashboard, Link2, Mail, Menu, Package, Receipt, RotateCcw, Store, Sun, Truck, Users, type LucideIcon } from 'lucide-react';
import './crm.css';
import { CrmProvider, ROLES, useCrm, type Role } from './data';
import { Automations } from './Automations';
import { Campaigns } from './Campaigns';
import { Clients } from './Clients';
import { Contacts } from './Contacts';
import { Dispatch, Stock } from './Fulfilment';
import { Invoices } from './Invoices';
import { Money, Spending } from './Money';
import { MyDay } from './MyDay';
import { Orders } from './Orders';
import { Overview } from './Overview';
import { Team, TimeOffPage } from './People';
import { Pipeline } from './Pipeline';
import { Modal } from './ui';

export default function Crm() {
  return <CrmProvider><Shell /></CrmProvider>;
}

type Item = [path: string, label: string, icon: LucideIcon, page: () => React.ReactNode];
const P = {
  overview: ['', 'Overview', LayoutDashboard, Overview], contacts: ['contacts', 'Contacts', ContactIcon, Contacts], pipeline: ['pipeline', 'Pipeline', KanbanSquare, Pipeline],
  orders: ['orders', 'Orders', Package, Orders], invoices: ['invoices', 'Invoices', FileText, Invoices], automations: ['automations', 'Automations', Mail, Automations],
  campaigns: ['campaigns', 'Campaigns', Link2, Campaigns], clients: ['clients', 'All clients', Building2, Clients], team: ['team', 'Team', Users, Team],
  timeOff: ['time-off', 'Time off', CalendarDays, TimeOffPage], spending: ['spending', 'Spending', Receipt, Spending], stock: ['stock', 'Stock', Boxes, Stock],
} satisfies Record<string, Item>;
/** What each desk sees. The database enforces the same limits. */
const MENU: Record<Role, Item[]> = {
  owner: [P.overview, P.contacts, P.pipeline, P.orders, P.invoices, P.spending, P.team, P.timeOff, P.stock, P.automations, P.campaigns],
  agency: [P.clients, P.overview, P.contacts, P.pipeline, P.orders, P.invoices, P.automations, P.campaigns],
  staff: [['', 'My day', Sun, MyDay], ['contacts', 'My contacts', ContactIcon, Contacts], ['pipeline', 'My pipeline', KanbanSquare, Pipeline], P.timeOff],
  hr: [['', 'Team', Users, Team], P.timeOff],
  accounting: [['', 'Money', LayoutDashboard, Money], P.invoices, P.spending],
  fulfilment: [['', 'Dispatch', Truck, Dispatch], P.stock],
};

function Shell() {
  const { role, workspaces, ws, data, switchTo, switching, viewAs, toasts, reset, toast } = useCrm();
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
  const items = MENU[role], Home = items.find(([to]) => !to)![3];
  const counts: Record<string, number> = {
    pipeline: data.deals.filter((d) => d.stage === 'new').length,
    'time-off': role === 'staff' ? 0 : data.time_off.filter((t) => t.status === 'requested').length,
    spending: role === 'owner' ? data.expenses.filter((e) => e.status === 'to_approve').length : 0,
  };
  const me = ROLES.find((r) => r.role === role)!;
  useEffect(() => { document.title = `${ws.name}, Switchboard`; }, [ws.name]);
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
          {items.map(([to, label, Icon]) => <NavLink key={to} to={to ? `/crm/${to}` : '/crm'} end={!to}><Icon size={18} />{label}{counts[to] > 0 && <b aria-label={`${counts[to]} waiting`}>{counts[to]}</b>}</NavLink>)}
        </nav>
        <div className="rail-foot">
          <Link to="/"><Store size={16} />Customer site</Link>
          <button onClick={() => setAsking(true)}><RotateCcw size={16} />Reset sample data</button>
          <label className="ws who"><span>Viewing as {role === 'agency' ? 'the agency' : me.who}</span>
            <select value={role} onChange={async (e) => { setMenu(false); try { await viewAs(e.target.value as Role); } catch (x) { toast((x as Error).message, true); } }}>{ROLES.map((r) => <option key={r.role} value={r.role}>{r.label}</option>)}</select>
          </label>
        </div>
      </aside>
      {menu && <button className="scrim" aria-label="Close menu" onClick={() => setMenu(false)} />}
      <main className="work" key={role + ws.id + pathname.split('/')[2]} aria-busy={switching}>
        <div className="work-in">
          <Routes>
            {items.map(([to, , , Page]) => <Route key={to} path={to === 'contacts' || to === 'invoices' ? `${to}/:id?` : to || undefined} index={!to || undefined} element={<Page />} />)}
            {/* The home page shows during the redirect, so switching desk never leaves an empty frame. */}
            <Route path="*" element={<><Home /><Navigate to="/crm" replace /></>} />
          </Routes>
        </div>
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
