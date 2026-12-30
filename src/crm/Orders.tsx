import { useState } from 'react';
import { Link } from 'react-router';
import { day, money, sourceName } from '../lib/format';
import { edit, useCrm, type Order } from './data';
import { InvoiceModal, PayStatus, confirmPayment } from './Invoices';
import { Empty, Page, Segments } from './ui';

/** Lamps are packed and shipped. Services are booked and carried out. Same four steps, different words. */
export const STEPS: Record<Order['kind'], [string, string][]> = {
  product: [['received', 'Received'], ['preparing', 'Preparing'], ['shipped', 'Shipped'], ['delivered', 'Delivered']],
  service: [['received', 'To schedule'], ['preparing', 'Scheduled'], ['shipped', 'In progress'], ['delivered', 'Completed']],
};
export function ProgressSelect({ o }: { o: Order }) {
  const { act } = useCrm();
  const steps = STEPS[o.kind];
  return <select aria-label={`Progress of ${o.kind === 'service' ? 'job' : 'order'} ${o.number}`} value={o.fulfilment} onChange={(e) => {
    const to = e.target.value;
    void act('lh_update_order', { p_order: o.id, p: { fulfilment: to } }, `#${o.number} marked ${steps.find(([k]) => k === to)![1].toLowerCase()}`, (d) => ({ orders: edit(d.orders, o.id, { fulfilment: to }) }));
  }}>{steps.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>;
}

type Filter = 'all' | 'pending' | 'paid' | 'other';
export function Orders() {
  const { data, contact, act } = useCrm();
  const [f, setF] = useState<Filter>('all');
  const [limit, setLimit] = useState(50);
  const [open, setOpen] = useState('');
  const paid = data.orders.filter((o) => o.status === 'paid'), pending = data.orders.filter((o) => o.status === 'pending');
  const list = data.orders.filter((o) => f === 'all' || (f === 'other' ? o.status === 'declined' || o.status === 'cancelled' : o.status === f));
  const sum = (l: Order[]) => money(l.reduce((n, o) => n + o.total_cents, 0));
  const shown = data.orders.find((o) => o.id === open);
  return (
    <Page title="Orders" sub={`${sum(paid)} confirmed, ${sum(pending)} awaiting payment. Progress can be set once an order is paid.`}
      actions={<Segments<Filter> label="Filter orders" value={f} onChange={setF} options={[['all', 'All'], ['pending', 'Awaiting'], ['paid', 'Paid'], ['other', 'Declined']]} />}>
      {list.length ? <div className="table"><table>
        <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th className="r">Total</th><th>Payment</th><th>Progress</th><th><span className="sr">Invoice</span></th></tr></thead>
        <tbody>{list.slice(0, limit).map((o) => (
          <tr key={o.id}>
            <td><b>#{o.number}</b><small>{day(o.created_at)}</small></td>
            <td><Link to={`/crm/contacts/${o.contact_id}`}>{contact(o.contact_id)?.name}</Link><small>{sourceName(o.source)}</small></td>
            <td>{o.items.map((i) => `${i.name}${i.option ? `, ${i.option}` : ''}${i.qty > 1 ? ` × ${i.qty}` : ''}`).join('; ')}</td>
            <td className="r">{money(o.total_cents)}</td>
            <td><PayStatus o={o} /></td>
            <td>{o.status === 'paid' ? <ProgressSelect o={o} /> : o.status === 'pending' ? <button className="b small" onClick={() => confirmPayment(act, o)}>Simulate payment</button> : <small>{o.status === 'declined' ? 'Payment declined' : 'Order cancelled'}</small>}</td>
            <td className="r">{(o.status === 'paid' || o.status === 'pending') && <button className="b small" onClick={() => setOpen(o.id)}>Invoice<span className="sr"> {o.number}</span></button>}</td>
          </tr>))}</tbody>
      </table>{list.length > limit && <button className="b more" onClick={() => setLimit(limit + 50)}>Show 50 more of {list.length - limit}</button>}</div> : <Empty>No orders here.</Empty>}
      {shown && <InvoiceModal o={shown} onClose={() => setOpen('')} />}
    </Page>
  );
}
