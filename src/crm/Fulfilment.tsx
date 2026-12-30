import { useState } from 'react';
import { ago } from '../lib/format';
import { edit, useCrm, type Order, type Product } from './data';
import { STEPS } from './Orders';
import { Empty, Page, Segments, Status } from './ui';
import { useFlip } from './flip';

export function Dispatch() {
  const { data, contact, act } = useCrm();
  const [kind, setKind] = useState<Order['kind']>('product');
  const list = data.orders.filter((o) => o.kind === kind), steps = STEPS[kind];
  const recent = (o: Order) => Date.now() - +new Date(o.paid_at!) < 30 * 864e5;
  const ref = useFlip(data);
  const move = (o: Order, i: number) => act('lh_update_order', { p_order: o.id, p: { fulfilment: steps[i][0] } }, `#${o.number} is now ${steps[i][1].toLowerCase()}`, (d) => ({ orders: edit(d.orders, o.id, { fulfilment: steps[i][0] }) }));
  const next = kind === 'product' ? ['Start packing', 'Hand to courier', 'Mark delivered'] : ['Schedule', 'Start job', 'Mark completed'];
  const waiting = list.filter((o) => o.fulfilment !== 'delivered').length;
  return (
    <Page title="Dispatch" sub={`${waiting} ${kind === 'product' ? 'orders' : 'jobs'} on the go. Only paid work appears here, and prices stay with accounting.`}
      actions={<Segments<Order['kind']> label="Kind of work" value={kind} onChange={setKind} options={[['product', 'Orders'], ['service', 'Jobs']]} />}>
      <div className="board four" ref={ref}>{steps.map(([k, title], i) => {
        const col = list.filter((o) => o.fulfilment === k && (k !== 'delivered' || recent(o))).sort((a, b) => a.number - b.number);
        return <section className="col" key={k} aria-label={title}><header><h2>{title}</h2><b>{col.length}</b>{k === 'delivered' && <p>Last 30 days</p>}</header>
          <div className="cards">{col.map((o) => <article className="deal still" key={o.id} data-flip={o.id}><div className="deal-top"><b>#{o.number}</b><small>{ago(o.paid_at!)}</small></div>
            <ul>{o.items.map((x, n) => <li key={n}>{x.qty > 1 && `${x.qty} × `}{x.name}{x.option && `, ${x.option}`}</li>)}</ul><small>{contact(o.contact_id)?.name}, {contact(o.contact_id)?.city}</small>
            <div className="actions">{i < 3 && <button className="b small main" onClick={() => move(o, i + 1)}>{next[i]}</button>}{i > 0 && <button className="b small" onClick={() => move(o, i - 1)}>Move back</button>}</div></article>)}
            {!col.length && <Empty>Nothing here.</Empty>}</div></section>;
      })}</div>
    </Page>
  );
}

export function Stock() {
  const { data } = useCrm();
  const list = data.products.filter((p) => p.kind === 'product');
  const promised = (p: Product) => data.orders.filter((o) => o.status === 'paid' && (o.fulfilment === 'received' || o.fulfilment === 'preparing')).flatMap((o) => o.items).filter((i) => i.sku === p.sku).reduce((n, i) => n + i.qty, 0);
  return (
    <Page title="Stock" sub="Counts drop when a customer’s payment is confirmed. At zero, the shop stops selling that item.">
      <div className="table"><table><thead><tr><th>Product</th><th>Level</th><th className="r">Still to ship</th><th className="r">On the shelf</th></tr></thead>
        <tbody>{list.map((p) => <tr key={p.id}><td><b>{p.name}</b></td><td><Status kind={p.stock === 0 ? 'bad' : p.stock < 10 ? 'wait' : 'good'}>{p.stock === 0 ? 'Sold out' : p.stock < 10 ? 'Running low' : 'Good'}</Status></td><td className="r">{promised(p) || 'None'}</td><td className="r"><Count key={p.stock} p={p} /></td></tr>)}</tbody></table></div>
    </Page>
  );
}
function Count({ p }: { p: Product }) {
  const { act } = useCrm();
  const [v, setV] = useState(String(p.stock));
  const n = Number(v), ok = v.trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 9999;
  return <form className="count" onSubmit={(e) => { e.preventDefault(); if (ok) void act('lh_save_stock', { p_product: p.id, p_stock: n }, `${p.name}: ${n} on the shelf`, (d) => ({ products: edit(d.products, p.id, { stock: n }) })); }}>
    <input aria-label={`${p.name} on the shelf`} inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} /><button className="b small" disabled={!ok || n === p.stock}>Save</button></form>;
}
