import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { siteRpc } from '../lib/api';
import { InvoiceDoc, type InvoiceData } from '../lib/InvoiceDoc';
import { day, money } from '../lib/format';

type Order = Omit<InvoiceData, 'kind'> & { fulfilment: string; name: string; email: string };
const STEPS = [['received', 'Order received'], ['preparing', 'Being prepared'], ['shipped', 'On its way'], ['delivered', 'Delivered']];

export function OrderPage() {
  const { id } = useParams();
  const [o, setO] = useState<Order | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    const load = () => siteRpc<Order>('lh_order_status', { p_order: id }).then((r) => live && (setO(r), setError('')), (e) => { if (live) { setError(e.message); if (e.message === 'Order not found.') { setO(null); clearInterval(t); } } });
    const t = setInterval(() => !document.hidden && load(), 5000);
    void load();
    return () => { live = false; clearInterval(t); };
  }, [id]);
  if (error && !o) return <section className="wrap empty"><h1>We can’t find that order</h1><p>Orders in this demo open only in the browser that placed them, and are cleared after three idle days.</p><Link className="btn" to="/shop">See the lights</Link></section>;
  if (!o) return <section className="wrap empty"><p role="status">Finding your order</p></section>;
  const at = STEPS.findIndex(([k]) => k === o.fulfilment);
  return (
    <section className="wrap order">
      <h1>{o.status !== 'paid' ? 'Payment not finished' : at === 3 ? 'Delivered. Enjoy the evening' : `Thank you, ${o.name.split(' ')[0]}`}</h1>
      <p>{o.status === 'paid' ? `Order #${o.number}, placed ${day(o.created_at)}. This page updates as the studio works on it.` : `Order #${o.number} hasn’t been paid.`}</p>
      {o.status === 'paid' && <ol className="track">{STEPS.map(([k, t], i) => <li key={k} data-on={i <= at || undefined} aria-current={i === at ? 'step' : undefined}>{t}</li>)}</ol>}
      <ul className="order-items">{o.items.map((i, n) => <li key={n}><span>{i.name}, {i.option}</span><span>{i.qty}</span></li>)}<li><b>Total</b><b>{money(o.total_cents)}</b></li></ul>
      <div className="row"><button className="btn quiet" onClick={() => sheet.current!.showModal()}>View invoice</button></div>
      <dialog ref={sheet} className="pay sheet" aria-label={`Invoice ${o.number}`} onClick={(e) => e.target === sheet.current && sheet.current.close()}>
        <InvoiceDoc o={{ ...o, kind: 'product' }} name={o.name} email={o.email} />
        <div className="row"><button className="btn" onClick={() => print()}>Print or save as PDF</button><button className="btn quiet" onClick={() => sheet.current!.close()}>Close</button></div>
      </dialog>
      <div className="behind"><p>In this demo, the order is now confirmed revenue in the studio’s CRM. Mark it shipped there and watch this page change.</p><Link className="btn" to="/demo">See it in the CRM</Link></div>
    </section>
  );
}
