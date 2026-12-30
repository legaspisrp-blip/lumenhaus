import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Plus } from 'lucide-react';
import { dueDate, isOverdue } from '../lib/InvoiceDoc';
import { ago, day, money } from '../lib/format';
import { edit, useCrm, type Expense } from './data';
import { local } from './People';
import { Empty, Modal, Page, Segments, Status } from './ui';

const spent = (e: Expense) => e.status === 'paid' || e.status === 'approved';
/** Money in and out for the last three 30 day periods, newest last. */
export function useCash() {
  const { data } = useCrm();
  return [2, 1, 0].map((i) => {
    const b = Date.now() - i * 30 * 864e5, a = b - 30 * 864e5, inside = (t: number) => t > a && t <= b;
    return { from: a, to: b, in: data.orders.filter((o) => o.paid_at && inside(+new Date(o.paid_at))).reduce((n, o) => n + o.total_cents, 0), out: data.expenses.filter((e) => spent(e) && inside(local(e.day))).reduce((n, e) => n + e.amount_cents, 0) };
  });
}
export function CashPanel() {
  const cash = useCash(), max = Math.max(1, ...cash.flatMap((c) => [c.in, c.out]));
  return <section className="panel"><h2>Money in and out</h2><ul className="legend"><li><i className="service" />Paid by customers</li><li><i className="product" />Bills approved or paid</li></ul>
    <ul className="cash">{cash.map((c) => <li key={c.from}><span>{day(c.from)} to {day(c.to)}</span><div><i className="service" style={{ width: `${(100 * c.in) / max}%` }} /><b>{money(c.in)}</b></div><div><i className="product" style={{ width: `${(100 * c.out) / max}%` }} /><b>{money(c.out)}</b></div><small>{money(c.in - c.out)} left before pay</small></li>)}</ul></section>;
}

export function Money() {
  const { data, contact } = useCrm();
  const cash = useCash()[2];
  const unpaid = data.orders.filter((o) => o.status === 'pending').sort((a, b) => dueDate(a) - dueDate(b)), late = unpaid.filter(isOverdue);
  const toPay = data.expenses.filter((e) => e.status === 'approved'), sum = (l: { total_cents?: number; amount_cents?: number }[]) => money(l.reduce((n, x) => n + (x.total_cents ?? x.amount_cents ?? 0), 0));
  return (
    <Page title="Money" sub="What came in, what is owed, and what needs paying. Last 30 days unless it says otherwise.">
      <section className="kpis four">
        <div className="hero-kpi"><h2>Collected</h2><p>{money(cash.in)}</p><small>{money(cash.out)} spent</small></div>
        <div><h2>Owed to us</h2><p>{sum(unpaid)}</p><small>{unpaid.length} unpaid invoices</small></div>
        <div><h2>Overdue</h2><p>{sum(late)}</p><small className={late.length ? 'late' : undefined}>{late.length ? `${late.length} past 14 days` : 'Nothing late'}</small></div>
        <div><h2>Bills to pay</h2><p>{sum(toPay)}</p><small>{toPay.length} approved</small></div>
      </section>
      <div className="split even"><CashPanel />
        <section className="panel"><h2>Chase these first</h2>{unpaid.length ? <ul className="todo">{unpaid.slice(0, 7).map((o) => <li key={o.id}><Link to={`/crm/invoices/${o.id}`}>#{o.number}, {contact(o.contact_id)?.name}</Link><b>{money(o.total_cents)}</b><small className={isOverdue(o) ? 'late' : undefined}>{isOverdue(o) ? 'Overdue' : `Due ${ago(new Date(dueDate(o)).toISOString())}`}</small></li>)}</ul> : <Empty>Every invoice is paid.</Empty>}</section>
      </div>
      <section className="panel"><h2>Bills to pay</h2><Bills list={toPay} none="No approved bills are waiting." /></section>
    </Page>
  );
}

export function Bills({ list, none }: { list: Expense[]; none: string }) {
  const { act, role } = useCrm();
  const set = (e: Expense, status: Expense['status'], say: string) => act('lh_save_expense', { p_expense: e.id, p: { status } }, say, (d) => ({ expenses: edit(d.expenses, e.id, { status }) }));
  if (!list.length) return <Empty>{none}</Empty>;
  return <ul className="asks">{list.map((e) => <li key={e.id}><div><b>{e.vendor}</b><span>{e.category}, {day(local(e.day))}</span></div><b className="amt">{money(e.amount_cents)}</b><div className="actions">
    {e.status === 'to_approve' && role === 'owner' && <><button className="b small" onClick={() => set(e, 'declined', `${e.vendor} declined`)}>Decline</button><button className="b small main" onClick={() => set(e, 'approved', `${e.vendor} approved`)}>Approve</button></>}
    {e.status === 'to_approve' && role !== 'owner' && <Status kind="wait">With leadership</Status>}
    {e.status === 'approved' && <button className="b small main" onClick={() => set(e, 'paid', `${e.vendor} marked as paid`)}>Mark as paid</button>}
    {e.status === 'paid' && <Status kind="good">Paid</Status>}{e.status === 'declined' && <Status kind="bad">Declined</Status>}</div></li>)}</ul>;
}

export function Spending() {
  const { data, act } = useCrm();
  const [f, setF] = useState<'open' | 'all'>('open');
  const [adding, setAdding] = useState(false);
  const open = data.expenses.filter((e) => e.status === 'to_approve' || e.status === 'approved');
  const cats = Object.entries(data.expenses.filter((e) => spent(e) && Date.now() - local(e.day) < 90 * 864e5).reduce<Record<string, number>>((m, e) => ({ ...m, [e.category]: (m[e.category] ?? 0) + e.amount_cents }), {})).sort((a, b) => b[1] - a[1]);
  async function add(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const x = Object.fromEntries(new FormData(ev.currentTarget)) as Record<string, string>;
    if (await act('lh_save_expense', { p_expense: null, p: { ...x, amount_cents: Math.round(Number(x.amount) * 100) } }, 'Bill sent to leadership')) setAdding(false);
  }
  return (
    <Page title="Spending" sub="Accounting enters a bill, leadership approves it, then accounting pays it." actions={<><Segments<'open' | 'all'> label="Filter bills" value={f} onChange={setF} options={[['open', 'Open'], ['all', 'All']]} /><button className="b main" onClick={() => setAdding(true)}><Plus size={16} />Add bill</button></>}>
      <div className="split wide"><section className="panel"><h2>{f === 'open' ? 'Open bills' : 'All bills'}</h2><Bills list={f === 'open' ? open : data.expenses} none="No open bills." /></section>
        <section className="panel start"><h2>Where it goes, 90 days</h2><table className="bars"><thead><tr><th>Category</th><th><span className="sr">Share</span></th><th>Spent</th></tr></thead><tbody>{cats.map(([c, n]) => <tr key={c}><td>{c}</td><td><i style={{ width: `${(100 * n) / cats[0][1]}%` }} /></td><td>{money(n)}</td></tr>)}</tbody></table></section></div>
      {adding && <Modal title="Add bill" onClose={() => setAdding(false)}><form className="form" onSubmit={add}><label>Who it is for<input name="vendor" required maxLength={80} /></label>
        <div className="two"><label>Category<select name="category">{['Materials', 'Rent', 'Marketing', 'Delivery', 'Contractors', 'Other'].map((c) => <option key={c}>{c}</option>)}</select></label><label>Amount in dollars<input name="amount" type="number" min="0.01" max="1000000" step="0.01" required /></label></div>
        <div className="end"><button type="button" className="b" onClick={() => setAdding(false)}>Cancel</button><button className="b main">Send for approval</button></div></form></Modal>}
    </Page>
  );
}
