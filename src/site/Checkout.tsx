import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { flush, identity, siteRpc } from '../lib/api';
import { money } from '../lib/format';
import { useCart } from './cart';
import { product } from './products';
import { Lamp } from './Lamp';

type Order = { id: string; number: number; total_cents: number };

export function Checkout() {
  const cart = useCart();
  const go = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  if (!cart.lines.length && !order) return <section className="wrap empty"><h1>Your cart is empty</h1><Link className="btn" to="/shop">See the lights</Link></section>;

  async function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError('');
    try {
      await flush();
      setOrder(await siteRpc<Order>('lh_checkout', { p: { ...identity(), ...f, page: '/checkout', items: cart.lines.map((l) => ({ sku: l.sku, option: l.option, qty: l.qty })) } }));
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  }
  async function pay(approve: boolean) {
    setBusy(true); setError('');
    try {
      const status = await siteRpc<string>('lh_simulate_payment', { p_order: order!.id, p_approve: approve });
      if (status === 'paid') { go(`/order/${order!.id}`, { replace: true }); cart.clear(); return; }
      setError('The payment was declined. Nothing was charged, and you can try again.');
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  }

  return (
    <section className="checkout wrap">
      <form onSubmit={start}>
        <h1>Checkout</h1>
        <div className="two">
          <label>Name<input name="name" required maxLength={80} autoComplete="name" /></label>
          <label>Email<input name="email" type="email" required maxLength={160} autoComplete="email" /></label>
        </div>
        <label>City<input name="city" required maxLength={80} autoComplete="address-level2" /></label>
        <p className="fine">A real store would ask for a full address here. This one ships nothing, so a made-up name and email are fine.</p>
        {error && !order && <p className="err" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy && !order ? 'Placing your order' : `Continue to payment, ${money(cart.total)}`}</button>
      </form>
      <aside>
        <h2>Your order</h2>
        <ul>{cart.lines.map((l) => <li key={l.sku + l.option}><div className="thumb"><Lamp sku={l.sku} finish={l.option} lum={0.7} /></div><div><b>{product(l.sku)!.name}</b><span>{l.option}, {l.qty}</span></div><p>{money(l.qty * product(l.sku)!.price)}</p></li>)}</ul>
        <p className="sum"><span>Total, delivery included</span><b>{money(cart.total)}</b></p>
      </aside>
      {order && <PaySheet order={order} busy={busy} error={error} onPay={pay} onClose={() => { setOrder(null); setError(''); }} />}
    </section>
  );
}

function PaySheet({ order, busy, error, onPay, onClose }: { order: Order; busy: boolean; error: string; onPay(ok: boolean): void; onClose(): void }) {
  const [approved, setApproved] = useState(true);
  const answer = (ok: boolean) => { setApproved(ok); onPay(ok); };
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current!.showModal(); }, []);
  return (
    <dialog ref={ref} className="pay" aria-labelledby="pay-t" onClose={onClose}>
      <p className="pay-tag">Simulated payment</p>
      <h2 id="pay-t">{money(order.total_cents)}</h2>
      <p>Order #{order.number} is waiting. In a live store, Stripe or PayMongo would open here. Choose what the bank says.</p>
      {error && <p className="err" role="alert">{error}</p>}
      <button className="btn" disabled={busy} onClick={() => answer(true)}>{busy && approved ? 'Confirming' : 'Approve payment'}</button>
      <button className="btn quiet" disabled={busy} onClick={() => answer(false)}>{busy && !approved ? 'Declining' : 'Decline payment'}</button>
      <button className="link" disabled={busy} onClick={() => ref.current!.close()}>Leave without paying</button>
    </dialog>
  );
}
