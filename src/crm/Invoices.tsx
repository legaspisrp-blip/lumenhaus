import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Printer } from 'lucide-react';
import { InvoiceDoc, dueDate, isOverdue } from '../lib/InvoiceDoc';
import { ago, day, money } from '../lib/format';
import { edit, useCrm, type Order } from './data';
import { Empty, Modal, Page, Segments, Status } from './ui';

type Filter = 'all' | 'due' | 'late' | 'paid';
const TITLE: Record<Filter, string> = { all: 'All', due: 'Unpaid', late: 'Overdue', paid: 'Paid' };

export function Invoices() {
  const { data, contact } = useCrm();
  const { id } = useParams();
  const go = useNavigate();
  const [f, setF] = useState<Filter>('all');
  const [limit, setLimit] = useState(40);
  const all = data.orders.filter((o) => o.status === 'paid' || o.status === 'pending');
  const pick: Record<Filter, Order[]> = { all, due: all.filter((o) => o.status === 'pending'), late: all.filter(isOverdue), paid: all.filter((o) => o.status === 'paid') };
  const list = pick[f], sum = (l: Order[]) => money(l.reduce((n, o) => n + o.total_cents, 0));
  const open = data.orders.find((o) => o.id === id);
  return (
    <Page title="Invoices" sub={`${sum(pick.due)} unpaid across ${pick.due.length}, of which ${sum(pick.late)} is overdue. Invoices are due after 14 days.`}
      actions={<Segments<Filter> label="Filter invoices" value={f} onChange={setF} options={(Object.keys(TITLE) as Filter[]).map((k) => [k, TITLE[k]])} />}>
      {list.length ? <div className="table"><table>
        <thead><tr><th>Invoice</th><th>Customer</th><th>For</th><th className="r">Amount</th><th>Payment</th><th>Due</th><th><span className="sr">Open</span></th></tr></thead>
        <tbody>{list.slice(0, limit).map((o) => <tr key={o.id} className="click" onClick={() => go(`/crm/invoices/${o.id}`)}>
          <td><b>#{o.number}</b><small>{day(o.created_at)}</small></td><td>{contact(o.contact_id)?.name}</td><td>{o.items.map((i) => i.name).join(', ')}</td><td className="r">{money(o.total_cents)}</td>
          <td><PayStatus o={o} /></td><td>{o.status === 'paid' ? '' : isOverdue(o) ? <span className="late">{Math.max(1, Math.floor((Date.now() - dueDate(o)) / 864e5))}d late</span> : ago(new Date(dueDate(o)).toISOString())}</td>
          <td className="r"><button className="b small">View<span className="sr"> invoice {o.number}</span></button></td></tr>)}</tbody>
      </table>{list.length > limit && <button className="b more" onClick={() => setLimit(limit + 40)}>Show 40 more of {list.length - limit}</button>}</div> : <Empty>No invoices here.</Empty>}
      {open && <InvoiceModal key={open.id} o={open} onClose={() => go('/crm/invoices')} />}
    </Page>
  );
}

export const PayStatus = ({ o }: { o: Order }) => isOverdue(o) ? <Status kind="bad">Overdue</Status>
  : <Status kind={o.status === 'paid' ? 'good' : o.status === 'pending' ? 'wait' : o.status === 'declined' ? 'bad' : 'off'}>{o.status === 'pending' ? 'Awaiting' : o.status[0].toUpperCase() + o.status.slice(1)}</Status>;

export function InvoiceModal({ o, onClose }: { o: Order; onClose(): void }) {
  const { contact, act, ws } = useCrm();
  const c = contact(o.contact_id);
  return (
    <Modal wide title={`Invoice #${o.number}`} onClose={onClose}>
      <InvoiceDoc o={o} name={c?.name ?? ''} email={c?.email ?? ''} city={c?.city} from={ws.name} />
      <div className="end">
        {o.status === 'pending' && <><button className="b" onClick={() => act('lh_send_reminder', { p_order: o.id }, `Reminder for #${o.number} added to the outbox`)}>Send reminder</button>
          <button className="b" onClick={() => confirmPayment(act, o)}>Simulate payment</button></>}
        <button className="b main" onClick={() => print()}><Printer size={16} />Print or save as PDF</button>
      </div>
    </Modal>
  );
}
export const confirmPayment = (act: ReturnType<typeof useCrm>['act'], o: Order) => act('lh_update_order', { p_order: o.id, p: { simulate_payment: true } }, `Payment confirmed for #${o.number}`,
  (d) => ({ orders: edit(d.orders, o.id, { status: 'paid', paid_at: new Date().toISOString() }) }));
