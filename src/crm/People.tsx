import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { day, money } from '../lib/format';
import { edit, useCrm, type Person, type TimeOff } from './data';
import { Empty, Modal, Page, Status, initials } from './ui';

export const local = (d: string) => +new Date(`${d}T00:00`);
export const today = () => new Date().setHours(0, 0, 0, 0);
export const span = (t: TimeOff) => (t.from_day === t.to_day ? day(local(t.from_day)) : `${day(local(t.from_day))} to ${day(local(t.to_day))}`);
export const isOff = (t: TimeOff) => t.status === 'approved' && local(t.from_day) <= today() && local(t.to_day) >= today();
const years = (iso: string) => { const y = (Date.now() - local(iso)) / 31557600000; return y < 1 ? `${Math.max(1, Math.round(y * 12))} months` : `${Math.floor(y)} ${y < 2 ? 'year' : 'years'}`; };
const DEPARTMENTS = ['Leadership', 'Studio and sales', 'Workshop', 'Office'];

export function Team() {
  const { data, role } = useCrm();
  const [open, setOpen] = useState<Person | 'new' | null>(null);
  const off = new Map(data.time_off.filter(isOff).map((t) => [t.person_id, t]));
  const waiting = data.time_off.filter((t) => t.status === 'requested');
  const pay = data.people.reduce((n, p) => n + (p.pay_cents ?? 0), 0);
  const groups = [...new Set([...DEPARTMENTS, ...data.people.map((p) => p.department)])].map((d) => [d, data.people.filter((p) => p.department === d)] as const).filter(([, l]) => l.length);
  return (
    <Page title="Team" sub={`${data.people.length} people, ${off.size ? `${off.size} away today` : 'everyone in today'}. Yearly pay comes to ${money(pay)}, visible only to HR and leadership.`}
      actions={<button className="b main" onClick={() => setOpen('new')}><Plus size={16} />Add person</button>}>
      {role === 'hr' && <section className="panel gap"><h2>Waiting for your answer</h2><Requests list={waiting} /></section>}
      {groups.map(([d, list]) => <section key={d} className="dept"><h2>{d}</h2><div className="table"><table className="people">
        <thead className="sr"><tr><th>Name</th><th>Today</th><th>Works from</th><th>Time here</th><th>Pay</th><th>Edit</th></tr></thead>
        <tbody>{list.map((p) => <tr key={p.id}><td><span className="person"><i aria-hidden="true">{initials(p.name)}</i><span><b>{p.name}</b><small>{p.title}</small></span></span></td>
          <td>{off.has(p.id) ? <Status kind="wait">{off.get(p.id)!.kind}, back {day(local(off.get(p.id)!.to_day) + 864e5)}</Status> : <Status kind="good">In</Status>}</td>
          <td>{p.city}</td><td>{years(p.started)}</td><td className="r">{money(p.pay_cents ?? 0)}</td><td className="r"><button className="b small" onClick={() => setOpen(p)}>Edit<span className="sr"> {p.name}</span></button></td></tr>)}</tbody></table></div></section>)}
      {open && <Modal title={open === 'new' ? 'Add person' : open.name} onClose={() => setOpen(null)}><PersonForm p={open === 'new' ? undefined : open} onDone={() => setOpen(null)} /></Modal>}
    </Page>
  );
}

function PersonForm({ p, onDone }: { p?: Person; onDone(): void }) {
  const { act } = useCrm();
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const ok = await act('lh_save_person', { p_person: p?.id ?? null, p: { name: p?.name, ...f, pay_cents: Math.round(Number(f.pay) * 100) } }, p ? `${p.name} saved` : `${f.name} added to the team`);
    setBusy(false); if (ok) onDone();
  }
  return (
    <form className="form" onSubmit={save}>
      {!p && <label>Name<input name="name" required maxLength={80} /></label>}
      <label>Job title<input name="title" required maxLength={80} defaultValue={p?.title} /></label>
      <div className="two"><label>Department<select name="department" defaultValue={p?.department}>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></label><label>Works from<input name="city" maxLength={80} defaultValue={p?.city} /></label></div>
      <div className="two"><label>Yearly pay in dollars<input name="pay" type="number" min="0" max="1000000" step="1" required defaultValue={p ? (p.pay_cents ?? 0) / 100 : undefined} /></label>
        {!p && <label>First day<input name="started" type="date" required defaultValue={new Date().toLocaleDateString('en-CA')} /></label>}</div>
      <div className="end"><button type="button" className="b" onClick={onDone}>Cancel</button><button className="b main" disabled={busy}>{p ? 'Save person' : 'Add person'}</button></div>
    </form>
  );
}

export function Requests({ list }: { list: TimeOff[] }) {
  const { data, act } = useCrm();
  if (!list.length) return <Empty>No requests waiting.</Empty>;
  return <ul className="asks">{list.map((t) => {
    const who = data.people.find((p) => p.id === t.person_id)?.name;
    const clash = data.time_off.filter((x) => x.id !== t.id && x.status === 'approved' && x.from_day <= t.to_day && x.to_day >= t.from_day).map((x) => data.people.find((p) => p.id === x.person_id)?.name);
    const answer = (status: 'approved' | 'declined') => act('lh_save_time_off', { p_request: t.id, p: { status } }, `${who}’s time off ${status}`, (d) => ({ time_off: edit(d.time_off, t.id, { status }) }));
    return <li key={t.id}><div><b>{who}</b><span>{t.kind}, {span(t)}{t.note && `. ${t.note}`}</span><small>{clash.length ? `Overlaps with ${clash.join(' and ')}` : 'No one else is away then'}</small></div>
      <div className="actions"><button className="b small" onClick={() => answer('declined')}>Decline</button><button className="b small main" onClick={() => answer('approved')}>Approve</button></div></li>;
  })}</ul>;
}

/** Six weeks on one line per person. */
function Calendar() {
  const { data } = useCrm();
  const start = today() - ((new Date().getDay() + 6) % 7) * 864e5, days = 42, end = start + days * 864e5;
  const x = (t: number) => `${(100 * Math.min(days, Math.max(0, Math.round((t - start) / 864e5)))) / days}%`;
  return (
    <div className="cal" role="img" aria-label="Six week calendar of time off. The same dates are listed below.">
      <div className="cal-head">{Array.from({ length: 6 }, (_, i) => <span key={i} style={{ left: x(start + i * 7 * 864e5) }}>{day(start + i * 7 * 864e5)}</span>)}</div>
      {data.people.map((p) => <div className="cal-row" key={p.id}><b>{p.name}</b><div>{Array.from({ length: 6 }, (_, i) => <u key={i} style={{ left: x(start + i * 7 * 864e5) }} />)}<s style={{ left: x(today()) }} />
        {data.time_off.filter((t) => t.person_id === p.id && t.status !== 'declined' && local(t.to_day) >= start && local(t.from_day) < end).map((t) => <i key={t.id} data-status={t.status} title={`${t.kind}, ${span(t)}`} style={{ left: x(local(t.from_day)), right: `calc(100% - ${x(local(t.to_day) + 864e5)})` }} />)}</div></div>)}
      <p className="legend"><span><i />Approved</span><span><i data-status="requested" />Requested</span></p>
    </div>
  );
}

export function TimeOffPage() {
  const { data, role, act } = useCrm();
  const [adding, setAdding] = useState(false);
  const mine = role === 'staff';
  const waiting = data.time_off.filter((t) => t.status === 'requested');
  const list = data.time_off.filter((t) => t.status !== 'requested' || mine);
  async function ask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (await act('lh_save_time_off', { p_request: null, p: f }, mine ? 'Request sent to HR' : 'Request added')) setAdding(false);
  }
  const tomorrow = new Date(Date.now() + 864e5).toLocaleDateString('en-CA');
  return (
    <Page title="Time off" sub={mine ? 'Ask for days away here. HR gets the request straight away.' : 'Six weeks ahead for the whole team, with requests to answer.'}
      actions={<button className="b main" onClick={() => setAdding(true)}><Plus size={16} />{mine ? 'Ask for time off' : 'Add time off'}</button>}>
      {!mine && <><section className="panel gap"><h2>Waiting for an answer</h2><Requests list={waiting} /></section><section className="panel gap"><h2>Who is away</h2><Calendar /></section></>}
      {list.length ? <div className="table"><table><thead><tr>{!mine && <th>Person</th>}<th>Kind</th><th>Dates</th><th>Note</th><th>Answer</th></tr></thead>
        <tbody>{list.map((t) => <tr key={t.id}>{!mine && <td>{data.people.find((p) => p.id === t.person_id)?.name}</td>}<td>{t.kind}</td><td>{span(t)}</td><td>{t.note}</td><td><Status kind={t.status === 'approved' ? 'good' : t.status === 'requested' ? 'wait' : 'bad'}>{t.status[0].toUpperCase() + t.status.slice(1)}</Status></td></tr>)}</tbody></table></div> : <Empty>No time off yet.</Empty>}
      {adding && <Modal title={mine ? 'Ask for time off' : 'Add time off'} onClose={() => setAdding(false)}><form className="form" onSubmit={ask}>
        {!mine && <label>Person<select name="person_id">{data.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
        <label>Kind<select name="kind">{['Holiday', 'Sick', 'Family', 'Training'].map((k) => <option key={k}>{k}</option>)}</select></label>
        <div className="two"><label>First day<input type="date" name="from_day" required defaultValue={tomorrow} /></label><label>Last day<input type="date" name="to_day" required defaultValue={tomorrow} /></label></div>
        <label>Note<input name="note" maxLength={200} placeholder="Optional" /></label>
        <div className="end"><button type="button" className="b" onClick={() => setAdding(false)}>Cancel</button><button className="b main">{mine ? 'Send request' : 'Add request'}</button></div>
      </form></Modal>}
    </Page>
  );
}
