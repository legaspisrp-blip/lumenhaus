import { Link } from 'react-router';
import { ago, cap, money } from '../lib/format';
import { ROLES, STAGES, useCrm } from './data';
import { Tasks } from './Overview';
import { isOff, span } from './People';
import { Empty, Page } from './ui';

export function MyDay() {
  const { data, contact } = useCrm();
  const me = ROLES.find((r) => r.role === 'staff')!.who;
  const open = data.deals.filter((d) => d.stage !== 'won' && d.stage !== 'lost'), fresh = open.filter((d) => d.stage === 'new').sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  const tasks = data.tasks.filter((t) => !t.done), late = tasks.filter((t) => +new Date(t.due_at) < Date.now()).length;
  const won = data.deals.filter((d) => d.stage === 'won' && Date.now() - +new Date(d.stage_changed_at) < 30 * 864e5);
  const sum = (l: { value_cents: number }[]) => money(l.reduce((n, d) => n + d.value_cents, 0));
  const h = new Date().getHours(), away = data.time_off.filter((t) => t.status !== 'declined');
  const max = Math.max(1, ...STAGES.slice(0, 4).map((s) => open.filter((d) => d.stage === s).length));
  return (
    <Page title={`Good ${h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}, ${me.split(' ')[0]}`} sub="Your customers, your deals and what needs doing. Colleagues’ work stays in their own view.">
      <section className="kpis four">
        <div className="hero-kpi"><h2>My open deals</h2><p>{sum(open)}</p><small>{open.length} deals</small></div>
        <div><h2>Won in 30 days</h2><p>{sum(won)}</p><small>{won.length} deals</small></div>
        <div><h2>New enquiries</h2><p>{fresh.length}</p><small>Waiting for a first reply</small></div>
        <div><h2>Tasks</h2><p>{tasks.length}</p><small className={late ? 'late' : undefined}>{late ? `${late} overdue` : 'None overdue'}</small></div>
      </section>
      <div className="split three">
        <Tasks />
        <section className="panel"><h2>Reply to these</h2>{fresh.length ? <ul className="feed">{fresh.slice(0, 7).map((d) => <li key={d.id}><Link to={`/crm/contacts/${d.contact_id}`}><b>{contact(d.contact_id)?.name}</b><span>{d.title}</span></Link><small>{ago(d.created_at)}</small></li>)}</ul> : <Empty>No new enquiries.</Empty>}</section>
        <div className="stack"><section className="panel"><h2>My pipeline</h2><table className="bars"><tbody>{STAGES.slice(0, 4).map((s) => { const l = open.filter((d) => d.stage === s); return <tr key={s}><td>{cap(s)}</td><td><i style={{ width: `${(100 * l.length) / max}%` }} /></td><td>{l.length}</td><td>{sum(l)}</td></tr>; })}</tbody></table></section>
          <section className="panel"><h2>My time off</h2>{away.length ? <ul className="feed">{away.map((t) => <li key={t.id}><Link to="/crm/time-off"><b>{span(t)}</b><span>{t.kind}, {isOff(t) ? 'today' : t.status}</span></Link></li>)}</ul> : <Empty>Nothing booked.</Empty>}</section></div>
      </div>
    </Page>
  );
}
