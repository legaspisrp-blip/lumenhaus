import { useState } from 'react';
import { Link } from 'react-router';
import { cap, day, money, sourceName } from '../lib/format';
import { useCrm, type Order } from './data';
import { Empty, Page, Segments, Status } from './ui';

const STEPS: [string, string][] = [['received', 'Received'], ['preparing', 'Preparing'], ['shipped', 'Shipped'], ['delivered', 'Delivered']];
type Filter = 'all' | 'pending' | 'paid' | 'other';

export function Orders() {
  const { data, contact, act } = useCrm();
  const [f, setF] = useState<Filter>('all');
  const [limit, setLimit] = useState(50);
  const paid = data.orders.filter((o) => o.status === 'paid'), pending = data.orders.filter((o) => o.status === 'pending');
  const list = data.orders.filter((o) => f === 'all' || (f === 'other' ? o.status === 'declined' || o.status === 'cancelled' : o.status === f));
  const sum = (l: Order[]) => money(l.reduce((n, o) => n + o.total_cents, 0));
  return (
    <Page title="Orders" sub={`${sum(paid)} confirmed, ${sum(pending)} awaiting payment. An order counts as revenue only once its payment is confirmed.`}
      actions={<Segments<Filter> label="Filter orders" value={f} onChange={setF} options={[['all', 'All'], ['pending', 'Awaiting'], ['paid', 'Paid'], ['other', 'Declined']]} />}>
      {list.length ? <div className="table"><table>
        <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th className="r">Total</th><th>Payment</th><th>Progress</th></tr></thead>
        <tbody>{list.slice(0, limit).map((o) => (
          <tr key={o.id}>
            <td><b>#{o.number}</b><small>{day(o.created_at)}</small></td>
            <td><Link to={`/crm/contacts/${o.contact_id}`}>{contact(o.contact_id)?.name}</Link><small>{sourceName(o.source)}</small></td>
            <td>{o.items.map((i) => `${i.name}${i.option ? `, ${i.option}` : ''}${i.qty > 1 ? ` × ${i.qty}` : ''}`).join('; ')}</td>
            <td className="r">{money(o.total_cents)}</td>
            <td><Status kind={o.status === 'paid' ? 'good' : o.status === 'pending' ? 'wait' : o.status === 'declined' ? 'bad' : 'off'}>{o.status === 'pending' ? 'Awaiting' : cap(o.status)}</Status></td>
            <td>{o.status === 'paid' && o.kind === 'product' ? (
              <select aria-label={`Progress of order ${o.number}`} value={o.fulfilment} onChange={(e) => act('lh_update_order', { p_order: o.id, p: { fulfilment: e.target.value } }, `Order #${o.number} marked ${e.target.value}`)}>{STEPS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
            ) : o.status === 'pending' ? <button className="b small" onClick={() => act('lh_update_order', { p_order: o.id, p: { simulate_payment: true } }, `Payment confirmed for #${o.number}`)}>Simulate payment</button> : ''}</td>
          </tr>))}</tbody>
      </table>{list.length > limit && <button className="b more" onClick={() => setLimit(limit + 50)}>Show 50 more of {list.length - limit}</button>}</div> : <Empty>No orders here.</Empty>}
    </Page>
  );
}
