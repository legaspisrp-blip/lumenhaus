import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Plus, Search } from 'lucide-react';
import { ago, campaignName, cap, day, dayTime, money, sourceName } from '../lib/format';
import { OWNERS, edit, useCrm, type Activity, type Contact, type Message } from './data';
import { DealForm, StageSelect } from './Pipeline';
import { Empty, Modal, Page, Status, initials } from './ui';

export function Contacts() {
  const { data, role } = useCrm();
  const { id } = useParams();
  const go = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [limit, setLimit] = useState(50);
  const [adding, setAdding] = useState(false);
  const needle = q.trim().toLowerCase();
  const list = data.contacts.filter((c) => (!status || c.status === status) && (!source || c.source === source)
    && (!needle || [c.name, c.email, c.city, ...c.tags].some((s) => s.toLowerCase().includes(needle))));
  const spent = new Map<string, number>();
  for (const o of data.orders) if (o.status === 'paid') spent.set(o.contact_id, (spent.get(o.contact_id) ?? 0) + o.total_cents);
  const open = data.contacts.find((c) => c.id === id);

  return (
    <Page title={role === 'staff' ? 'My contacts' : 'Contacts'} sub={`${data.contacts.length} people, ${data.contacts.filter((c) => c.status === 'customer').length} of them customers.`} actions={<button className="b main" onClick={() => setAdding(true)}><Plus size={16} />Add contact</button>}>
      <div className="filters">
        <label className="search"><Search size={16} /><input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(50); }} placeholder="Name, email, city or tag" aria-label="Search contacts" /></label>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Leads and customers</option><option value="lead">Leads</option><option value="customer">Customers</option></select>
        <select aria-label="Source" value={source} onChange={(e) => setSource(e.target.value)}><option value="">All sources</option>{[...new Set(data.contacts.map((c) => c.source))].sort().map((s) => <option key={s} value={s}>{sourceName(s)}</option>)}</select>
      </div>
      {list.length ? (
        <div className="table"><table>
          <thead><tr><th>Name</th><th>Status</th><th>Source</th><th>Owner</th><th className="r">Spent</th><th className="r">Added</th></tr></thead>
          <tbody>{list.slice(0, limit).map((c) => (
            <tr key={c.id} onClick={() => go(`/crm/contacts/${c.id}`)}>
              <td><button className="person"><i aria-hidden="true">{initials(c.name)}</i><span><b>{c.name}</b><small>{c.email}</small></span></button></td>
              <td><Status kind={c.status === 'customer' ? 'good' : 'wait'}>{cap(c.status)}</Status></td>
              <td>{sourceName(c.source)}{c.campaign && <small>{campaignName(c.campaign)}</small>}</td><td>{c.owner}</td>
              <td className="r">{spent.has(c.id) ? money(spent.get(c.id)!) : ''}</td><td className="r">{ago(c.created_at)}</td>
            </tr>))}</tbody>
        </table>{list.length > limit && <button className="b more" onClick={() => setLimit(limit + 50)}>Show 50 more of {list.length - limit}</button>}</div>
      ) : <Empty>No contacts match. Clear the search or choose another filter.</Empty>}
      {adding && <Modal title="Add contact" onClose={() => setAdding(false)}><ContactForm onDone={(cid) => { setAdding(false); if (cid) go(`/crm/contacts/${cid}`); }} /></Modal>}
      {open && <Modal side key={open.id} title={open.name} onClose={() => go('/crm/contacts')}><Detail c={open} /></Modal>}
    </Page>
  );
}

function ContactForm({ c, onDone }: { c?: Contact; onDone(id?: string): void }) {
  const { act } = useCrm();
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    const id = await act('lh_save_contact', { p_contact: c?.id ?? null, p: { ...f, tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean) } }, c ? 'Contact saved' : 'Contact added');
    setBusy(false);
    if (id) onDone(id as string);
  }
  return (
    <form className="form" onSubmit={save}>
      <label>Name<input name="name" required maxLength={80} defaultValue={c?.name} /></label>
      <label>Email<input name="email" type="email" required maxLength={160} defaultValue={c?.email} /></label>
      <div className="two"><label>Phone<input name="phone" maxLength={40} defaultValue={c?.phone} /></label><label>City<input name="city" maxLength={80} defaultValue={c?.city} /></label></div>
      {c && <label>Owner<select name="owner" defaultValue={c.owner}>{[...new Set([...OWNERS, c.owner])].map((o) => <option key={o}>{o}</option>)}</select></label>}
      <label>Tags, separated by commas<input name="tags" defaultValue={c?.tags.join(', ')} placeholder="trade, repeat" /></label>
      <div className="end"><button type="button" className="b" onClick={() => onDone()}>Cancel</button><button className="b main" disabled={busy}>{c ? 'Save contact' : 'Add contact'}</button></div>
    </form>
  );
}

type Ev = { id: number; type: string; page: string; source: string; campaign: string; created_at: string };
type DetailData = { activities: Activity[]; messages: Message[]; events: Ev[] };
const EVENTS: Record<string, string> = { page_view: 'Viewed', product_view: 'Looked at the product on', add_to_cart: 'Added to cart on' };

function Detail({ c }: { c: Contact }) {
  const { data, read, act, toast, role } = useCrm();
  const go = useNavigate();
  const [d, setD] = useState<DetailData | null>(null);
  const [mode, setMode] = useState<'' | 'edit' | 'deal' | 'task' | 'delete'>('');
  const [note, setNote] = useState('');
  useEffect(() => {
    let live = true;
    read<DetailData>('lh_contact_detail', { p_contact: c.id }).then((r) => live && setD(r), (e) => live && toast(e.message, true));
    return () => { live = false; };
  }, [c.id, data.version]);

  const deals = data.deals.filter((x) => x.contact_id === c.id);
  const orders = data.orders.filter((x) => x.contact_id === c.id);
  const tasks = data.tasks.filter((x) => x.contact_id === c.id && !x.done);
  const line = d && [
    ...d.activities.map((a) => ({ at: a.created_at, key: a.id, kind: a.kind, title: a.title, body: a.body })),
    ...d.messages.map((m) => ({ at: m.send_at, key: m.id, kind: 'email', body: m.body ?? '',
      title: m.status === 'cancelled' ? `Email cancelled: ${m.subject}` : +new Date(m.send_at) > Date.now() ? `Email scheduled: ${m.subject}` : `Email sent (simulated): ${m.subject}` })),
    ...d.events.filter((e) => EVENTS[e.type]).map((e) => ({ at: e.created_at, key: `e${e.id}`, kind: 'visit', title: `${EVENTS[e.type]} ${e.page === '/' ? 'the homepage' : e.page.startsWith('/order/') ? 'their order' : e.page}`, body: '' })),
  ].filter((x) => !x.title.startsWith('Automation:')).sort((a, b) => +new Date(b.at) - +new Date(a.at));

  if (mode === 'edit') return <ContactForm c={c} onDone={() => setMode('')} />;
  return (
    <div className="detail">
      <dl className="facts">
        <div><dt>Status</dt><dd><Status kind={c.status === 'customer' ? 'good' : 'wait'}>{cap(c.status)}</Status></dd></div>
        <div><dt>Email</dt><dd>{c.email}</dd></div>
        {c.phone && <div><dt>Phone</dt><dd>{c.phone}</dd></div>}
        {c.city && <div><dt>City</dt><dd>{c.city}</dd></div>}
        <div><dt>Came from</dt><dd>{sourceName(c.source)}{c.campaign && `, ${campaignName(c.campaign)}`}</dd></div>
        <div><dt>Owner</dt><dd>{c.owner}</dd></div>
        {c.tags.length > 0 && <div><dt>Tags</dt><dd>{c.tags.join(', ')}</dd></div>}
      </dl>
      <div className="actions"><button className="b" onClick={() => setMode('edit')}>Edit</button><button className="b" onClick={() => setMode('deal')}>Add deal</button><button className="b" onClick={() => setMode('task')}>Add task</button>{role !== 'staff' && <button className="b plain" onClick={() => setMode('delete')}>Delete</button>}</div>
      {mode === 'deal' && <DealForm contactId={c.id} onDone={() => setMode('')} />}
      {mode === 'task' && <form className="form box" onSubmit={async (e) => {
        e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        if (await act('lh_save_task', { p_task: null, p: { contact_id: c.id, title: f.title, due_at: new Date(`${f.due}T17:00`).toISOString() } }, 'Task added')) setMode('');
      }}><label>Task<input name="title" required maxLength={140} defaultValue={`Call ${c.name.split(' ')[0]}`} /></label><label>Due<input type="date" name="due" required defaultValue={new Date(Date.now() + 864e5).toLocaleDateString('en-CA')} /></label>
        <div className="end"><button type="button" className="b" onClick={() => setMode('')}>Cancel</button><button className="b main">Add task</button></div></form>}
      {mode === 'delete' && <div className="box"><p>Delete {c.name} and their history? This can’t be undone.</p><div className="end"><button className="b" onClick={() => setMode('')}>Keep contact</button><button className="b danger" onClick={async () => { if (await act('lh_delete_contact', { p_contact: c.id }, 'Contact deleted')) go('/crm/contacts'); else setMode(''); }}>Delete contact</button></div></div>}

      {tasks.map((t) => <label key={t.id} className="task-line"><input type="checkbox" checked={false} onChange={() => act('lh_save_task', { p_task: t.id, p: { done: true } }, 'Task done', (x) => ({ tasks: edit(x.tasks, t.id, { done: true }) }))} />{t.title}<small>{ago(t.due_at)}</small></label>)}
      {(deals.length > 0 || orders.length > 0) && <ul className="linked">
        {deals.map((x) => <li key={x.id}><span><b>{x.title}</b><small>{money(x.value_cents)}</small></span><StageSelect deal={x} /></li>)}
        {orders.map((o) => <li key={o.id}><span><b>{role === 'staff' ? <>{o.kind === 'service' ? 'Invoice' : 'Order'} #{o.number}</> : <Link to={`/crm/invoices/${o.id}`}>{o.kind === 'service' ? 'Invoice' : 'Order'} #{o.number}</Link>}</b><small>{money(o.total_cents)}, {day(o.created_at)}</small></span><Status kind={o.status === 'paid' ? 'good' : o.status === 'pending' ? 'wait' : 'off'}>{o.status === 'pending' ? 'Awaiting payment' : cap(o.status)}</Status></li>)}
      </ul>}

      <h3>Timeline</h3>
      <form className="note" onSubmit={async (e) => { e.preventDefault(); if (await act('lh_add_note', { p_contact: c.id, p_body: note }, 'Note saved')) setNote(''); }}>
        <textarea rows={2} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} aria-label="Note" placeholder="Write a note" /><button className="b" disabled={!note.trim()}>Save note</button>
      </form>
      {line ? <ol className="timeline">{line.map((x) => <li key={x.key} data-kind={x.kind}><b>{x.title}</b>{x.body && (x.kind === 'email' ? <details><summary>Read email</summary><p>{x.body}</p></details> : <p>{x.body}</p>)}<small>{dayTime(x.at)}</small></li>)}</ol> : <p className="none">Loading the timeline</p>}
    </div>
  );
}
