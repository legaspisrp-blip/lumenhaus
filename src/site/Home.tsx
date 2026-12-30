import { useState } from 'react';
import { Link } from 'react-router';
import { money } from '../lib/format';
import { FINISHES, product, type Finish } from './products';
import { Film } from './Film';
import { Lamp } from './Lamp';
import { Plan } from './Plan';
import { Room } from './Room';
import { Tiles } from './Shop';
import { Sketch } from './Sketch';

export function Home() {
  const [finish, setFinish] = useState<Finish>('Brass');
  return (
    <>
      <Room>
        <h1>Evenings begin at the switch</h1>
        <p>Lumenhaus designs how rooms feel after dark, fits the lighting, and makes six lights of its own.</p>
        <div className="row"><Link className="btn lit" to="/services/design">Plan my lighting</Link><Link className="btn ghost" to="/shop">See the lights</Link></div>
      </Room>

      <section className="halo-intro wrap">
        <div className="halo-stage" data-finish={finish}><Lamp finish={finish} lum={0.95} title={`Halo Lamp in ${finish.toLowerCase()}`} /></div>
        <div className="halo-copy">
          <h2>The Halo Lamp</h2>
          <p>A single ring of light on a slim stem. It dims from reading-bright to a last-one-awake glow, and gets warmer as it goes down.</p>
          <FinishPicker value={finish} onChange={setFinish} />
          <p className="price">{money(product('halo')!.price)}, delivered</p>
          <Link className="btn" to={`/halo?finish=${finish}`}>Choose this lamp</Link>
        </div>
      </section>

      <section className="wrap also">
        <div className="also-head"><h2>From a chandelier to a lamp you can carry</h2><Link to="/shop">See all six lights</Link></div>
        <Tiles skus={['corona', 'arc', 'pebble']} />
      </section>

      <section className="scenes-section">
        <div className="wrap">
          <div className="scenes-head">
            <h2>One home, lit three ways</h2>
            <p>We draw where every light belongs, then wire it so a whole evening changes with one press. Try the scenes on this plan.</p>
          </div>
          <Plan />
          <div className="offers">
            <Link to="/services/design"><h3>Lighting design</h3><p>A designer visits, listens, and draws a plan for your rooms with every fitting named and priced.</p><span>From $1,200</span></Link>
            <Link to="/services/installation"><h3>Installation and smart setup</h3><p>Our electricians fit it all, set the scenes, and show everyone at home how to use them.</p><span>From $2,800</span></Link>
          </div>
        </div>
      </section>

      <Film />

      <section className="wrap change">
        <h2>How one living room changed</h2>
        <ol>
          <li><Sketch mode="before" title="A living room with one bright ceiling light" /><h3>Before</h3><p>One bright light in the middle of the ceiling. You send us a few lines about it and we reply within a working day.</p></li>
          <li><Sketch mode="dusk" title="The same room at dusk with the lights off" /><h3>The visit, at dusk</h3><p>We come when the light is going, because that is when you can see what the room is missing.</p></li>
          <li><Sketch mode="plan" title="The same room with new fittings drawn in" /><h3>The drawing, a week later</h3><p>Every fitting in its place, with one fixed price for the lot.</p></li>
          <li><Sketch mode="after" title="The same room lit from the sides" /><h3>The first evening</h3><p>Most homes take two days to fit. Then you press one switch and sit down.</p></li>
        </ol>
        <Link className="btn" to="/services/design">Plan my lighting</Link>
      </section>
    </>
  );
}

export function FinishPicker({ value, onChange }: { value: Finish; onChange(f: Finish): void }) {
  return (
    <fieldset className="finishes">
      <legend>Finish</legend>
      {FINISHES.map((f) => (
        <label key={f}><input type="radio" name="finish" checked={f === value} onChange={() => onChange(f)} /><i data-finish={f} />{f}</label>
      ))}
    </fieldset>
  );
}
