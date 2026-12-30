import { useState } from 'react';
import { Link } from 'react-router';
import { money } from '../lib/format';
import { FINISHES, HALO_PRICE, type Finish } from './cart';
import { Film } from './Film';
import { Lamp } from './Lamp';
import { Plan } from './Plan';
import { Room } from './Room';

export function Home() {
  const [finish, setFinish] = useState<Finish>('Brass');
  return (
    <>
      <Room>
        <h1>Evenings begin at the switch</h1>
        <p>Lumenhaus designs how rooms feel after dark, fits the lighting, and makes one very good lamp.</p>
        <div className="row"><Link className="btn lit" to="/services/design">Plan my lighting</Link><Link className="btn ghost" to="/halo">See the Halo Lamp</Link></div>
      </Room>

      <section className="halo-intro wrap">
        <div className="halo-stage" data-finish={finish}><Lamp finish={finish} lum={0.95} title={`Halo Lamp in ${finish.toLowerCase()}`} /></div>
        <div className="halo-copy">
          <h2>The Halo Lamp</h2>
          <p>A single ring of light on a slim stem. It dims from reading-bright to a last-one-awake glow, and gets warmer as it goes down.</p>
          <FinishPicker value={finish} onChange={setFinish} />
          <p className="price">{money(HALO_PRICE)}, delivered</p>
          <Link className="btn" to={`/halo?finish=${finish}`}>Choose this lamp</Link>
        </div>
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

      <section className="wrap steps">
        <h2>From first note to first evening</h2>
        <ol>
          <li><h3>Tell us about the room</h3><p>A few lines is plenty. We reply within one working day.</p></li>
          <li><h3>We visit at dusk</h3><p>That is when you see what a room is missing.</p></li>
          <li><h3>You get a plan</h3><p>Drawings, fittings and one fixed price.</p></li>
          <li><h3>We fit it</h3><p>Most homes take two days, dust sheets included.</p></li>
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
