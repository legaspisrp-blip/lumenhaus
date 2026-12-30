import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { money } from '../lib/format';
import { FINISHES, HALO_PRICE, useCart, type Finish } from './cart';
import { FinishPicker } from './Home';
import { Lamp } from './Lamp';
import { Qty } from './Layout';

export function Product() {
  const [params, setParams] = useSearchParams();
  const wanted = params.get('finish') as Finish;
  const finish = FINISHES.includes(wanted) ? wanted : 'Brass';
  const [qty, setQty] = useState(1);
  const [lum, setLum] = useState(80);
  const cart = useCart();
  return (
    <>
      <section className="pdp">
        <div className="pdp-stage" style={{ '--lum': lum / 100 } as React.CSSProperties}>
          <Lamp finish={finish} lum={lum / 100} title={`Halo Lamp in ${finish.toLowerCase()}`} />
          <label className="dimmer"><span>Try the dimmer</span><input type="range" min="0" max="100" value={lum} onChange={(e) => setLum(+e.target.value)} aria-label="Lamp brightness" /></label>
        </div>
        <div className="pdp-buy">
          <h1>Halo Lamp</h1>
          <p className="price">{money(HALO_PRICE)}, delivered</p>
          <p>A ring of light you can look straight at. The glow comes from behind a frosted channel, so there is no glare and no visible bulb, and it warms from daylight to candle as you turn it down.</p>
          <FinishPicker value={finish} onChange={(f) => setParams({ finish: f }, { replace: true, preventScrollReset: true })} />
          <div className="row"><Qty value={qty} onChange={setQty} /><button className="btn" onClick={() => { cart.add(finish, qty); setQty(1); }}>Add to cart</button></div>
          <dl className="specs">
            <div><dt>Size</dt><dd>62 cm tall, 30 cm ring</dd></div>
            <div><dt>Light</dt><dd>900 lumens, 1800 to 4000 K</dd></div>
            <div><dt>Control</dt><dd>Turn the base, or use your smart home app</dd></div>
            <div><dt>Repair</dt><dd>The light ring lifts out and can be replaced</dd></div>
          </dl>
        </div>
      </section>
      <section className="wrap cross"><h2>Want the rest of the room to match?</h2><p>A designer can visit and plan the lighting around it.</p><Link className="btn" to="/services/design">Plan my lighting</Link></section>
    </>
  );
}
