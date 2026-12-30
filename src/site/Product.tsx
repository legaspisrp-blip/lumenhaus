import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { money } from '../lib/format';
import { useCart } from './cart';
import { FINISHES, product, type Finish } from './products';
import { FinishPicker } from './Home';
import { Tiles } from './Shop';
import { Lamp } from './Lamp';
import { Qty } from './Layout';

export function Product() {
  const [params, setParams] = useSearchParams();
  const wanted = params.get('finish') as Finish;
  const finish = FINISHES.includes(wanted) ? wanted : 'Brass';
  const [qty, setQty] = useState(1);
  const [lum, setLum] = useState(80);
  const cart = useCart();
  const { sku = 'halo' } = useParams();
  const p = product(sku);
  if (!p) return <Navigate to="/shop" replace />;
  return (
    <>
      <section className="pdp">
        <div className="pdp-stage" style={{ '--lum': lum / 100 } as React.CSSProperties}>
          <Lamp sku={p.sku} finish={finish} lum={lum / 100} title={`${p.name} in ${finish.toLowerCase()}`} />
          <label className="dimmer"><span>Try the dimmer</span><input type="range" min="0" max="100" value={lum} onChange={(e) => setLum(+e.target.value)} aria-label="Lamp brightness" /></label>
        </div>
        <div className="pdp-buy">
          <h1>{p.name}</h1>
          <p className="price">{money(p.price)}, delivered</p>
          <p>{p.about}</p>
          <FinishPicker value={finish} onChange={(f) => setParams({ finish: f }, { replace: true, preventScrollReset: true })} />
          <div className="row"><Qty value={qty} onChange={setQty} /><button className="btn" onClick={() => { cart.add(p.sku, finish, qty); setQty(1); }}>Add to cart</button></div>
          <dl className="specs">{p.specs.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </div>
      </section>
      <section className="wrap cross"><h2>{p.service === 'installation' ? 'Have it fitted' : 'Plan the room around it'}</h2><p>{p.next}</p><Link className="btn" to={`/services/${p.service}`}>{p.service === 'installation' ? 'Ask for a quote' : 'Plan my lighting'}</Link></section>
      <section className="wrap also"><h2>Goes well with</h2><Tiles skus={p.sku === 'corona' ? ['dune', 'halo', 'arc'] : p.sku === 'halo' ? ['pebble', 'dune', 'corona'] : p.sku === 'pebble' ? ['halo', 'arc', 'drop'] : ['corona', 'halo', 'pebble']} /></section>
    </>
  );
}
