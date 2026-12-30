import { useState, type FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { flush, identity, siteRpc } from '../lib/api';
import { money } from '../lib/format';
import { Plan } from './Plan';
import { product, type Sku } from './products';
import { Sketch } from './Sketch';

const SERVICES = {
  design: {
    title: 'Lighting design', lead: 'A plan for how each room should feel after dark, drawn by someone who has stood in it.', cta: 'Ask for a visit', done: 'Ines will write within one working day to arrange a visit.',
    packsTitle: 'Three ways to start', packs: [
      ['One room', '$1,200', 'For a living room, kitchen or bedroom that never feels right.', ['One visit at dusk', 'A drawn plan and fitting list', 'One round of changes']],
      ['Whole home', '$3,400', 'For a renovation, or a home where every room has the same bright light.', ['Two visits, day and dusk', 'Plans for up to eight rooms', 'Scenes written for your switches', 'Drawings your builder can price']],
      ['Restaurant or café', 'From $4,800', 'For places where the light decides how long people stay.', ['A visit during service', 'Plans for tables, bar and kitchen pass', 'Levels set for lunch, dinner and closing']]],
    faq: [['Do I have to buy your lights?', 'No. The list names whatever suits the room, from any maker, and gives a cheaper choice beside each one.'], ['Do I need to be renovating?', 'No. Many plans use only lamps and dimmers, with no new wiring.'], ['What if I don’t like it?', 'You get a round of changes. If it still isn’t right, you pay for the visit and nothing else.'], ['How long does it take?', 'About a week from the visit to the drawing for one room, and three weeks for a whole home.']],
  },
  installation: {
    title: 'Installation and smart setup', lead: 'Certified electricians, tidy walls, and scenes that work from the switch as well as the phone.', cta: 'Ask for a quote', done: 'Daniel will write within one working day with questions for your quote.',
    packsTitle: 'What it costs', packs: [
      ['Fit what I have', 'From $2,800', 'You bring the lights and the plan. We wire, fit and make good.', ['Up to twelve fittings', 'New dimmers where needed', 'Safety certificate']],
      ['Fit and set scenes', 'From $4,200', 'Everything above, with scenes on the wall and in your smart home app.', ['Up to twenty fittings', 'Scene switches in three rooms', 'A return visit after a month']],
      ['Design and fit', 'From $7,500', 'One team from the first sketch to the last switch, at one fixed price.', ['The whole home design', 'Fitting and scenes', 'One person to call']]],
    faq: [['Will the walls need repainting?', 'We cut as little as we can and fill what we cut. You may want to paint over the filled lines.'], ['Does it work if the internet is down?', 'Yes. The switches talk to the lights directly. Only the phone needs a connection.'], ['Which smart systems do you use?', 'Whatever you have, where possible. If you are starting fresh we suggest one that does not need an account.'], ['Is the work guaranteed?', 'Our wiring is covered for five years, and the lights by their makers.']],
  },
} as const;
type Id = keyof typeof SERVICES;

export function Service() {
  const { service } = useParams();
  if (service !== 'design' && service !== 'installation') return <Navigate to="/" replace />;
  const s = SERVICES[service];
  return (
    <div className="brochure" key={service}>
      <header className="wrap cover"><h1>{s.title}</h1><p className="lead">{s.lead}</p><div className="row"><a className="btn" href="#ask">{s.cta}</a><a className="more-link" href="#prices">See prices</a></div></header>
      {service === 'design' ? <DesignPages /> : <InstallPages />}
      <section className="wrap packs" id="prices"><h2>{s.packsTitle}</h2><div>{s.packs.map(([n, p, d, l]) => <div key={n}><h3>{n}</h3><p className="pack-price">{p}</p><p>{d}</p><ul>{l.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div></section>
      <section className="ask" id="ask"><div className="wrap">
        <div className="faq"><h2>Questions people ask</h2>{s.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        <Enquiry id={service} />
      </div></section>
    </div>
  );
}

function Compare() {
  const [at, setAt] = useState(52);
  return (
    <figure className="compare" style={{ '--at': `${at}%` } as React.CSSProperties}>
      <Sketch wide mode="after" title="A living room before and after. Before: one harsh ceiling light. After: a wall light and a table lamp." /><div><Sketch wide mode="before" /></div><i />
      <input type="range" min="0" max="100" value={at} onChange={(e) => setAt(+e.target.value)} aria-label="Slide between before and after" />
      <figcaption><span>Before</span><span>Drag to compare</span><span>After</span></figcaption>
    </figure>
  );
}

const LIST: [Sku, string, number, string][] = [['dune', 'Left of the window, 1.6 m up', 2, 'A plain opal wall light, $90'], ['halo', 'Side table by the sofa', 1, 'Any shaded table lamp with a warm bulb, $60'], ['pebble', 'Windowsill, moves around', 1, 'A candle lantern, $25']];
function DesignPages() {
  return <>
    <Compare />
    <section className="wrap spread">
      <div><h2>First, we come and look</h2><p>The visit takes about ninety minutes and starts half an hour before sunset. We walk through each room as it gets dark and ask how you use it: where you read, who cooks, what you avoid.</p><p>We measure, take pictures and note every switch and socket. You don’t need to tidy up.</p></div>
      <Sketch mode="dusk" title="A living room at dusk before the lights are on" />
    </section>
    <section className="paper"><div className="wrap">
      <div className="paper-head"><h2>Then you get this</h2><p>Two pages for every room. One shows where each light goes and how far it reaches. The other lists what to buy, with a cheaper choice beside it. This is a sample for the living room above.</p></div>
      <div className="sheets"><div className="sheet-page"><Sketch mode="plan" title="Sample drawing with a wall light at 1.6 metres and a table lamp marked in" /><p>Living room, looking north</p></div>
        <div className="sheet-page"><table><caption>Living room, fitting list</caption><thead><tr><th>Light</th><th>Where</th><th>Price</th></tr></thead><tbody>{LIST.map(([s, w, n, alt]) => <tr key={s}><td>{n > 1 && `${n} × `}{product(s)!.name}<small>Or: {alt}</small></td><td>{w}</td><td>{money(product(s)!.price * n)}</td></tr>)}</tbody><tfoot><tr><td colSpan={2}>Everything on this page</td><td>{money(LIST.reduce((t, [s, , n]) => t + product(s)!.price * n, 0))}</td></tr></tfoot></table></div></div>
    </div></section>
    <section className="scenes-section"><div className="wrap"><div className="scenes-head"><h2>Try the scenes</h2><p>For whole homes we also write the scenes. Each dot is a fitting, and each button is one you could have on the wall.</p></div><Plan /></div></section>
  </>;
}

const DAYS: [string, [string, string][]][] = [
  ['The first day', [['8:30', 'Dust sheets down, furniture moved, power off room by room'], ['10:00', 'Cables run through the walls and floors, with as few cuts as we can'], ['16:30', 'Cuts filled, floors swept, and the power back on for your evening']]],
  ['The second day', [['8:30', 'Lights hung and dimmers wired'], ['13:00', 'Every circuit tested and the certificate signed'], ['16:00', 'We wait for dusk, then set each scene with you in the room']]],
];
function InstallPages() {
  const [scene, setScene] = useState<'All on' | 'Dine' | 'Wind down' | 'Off'>('Wind down');
  const mode = scene === 'All on' ? 'before' : scene === 'Off' ? 'dusk' : 'after';
  return <>
    <section className="keypad" data-scene={scene}>
      <Sketch wide mode={mode} dine={scene === 'Dine'} title={`A living room with the ${scene} scene on`} />
      <div className="plate" role="group" aria-label="Wall switch">{(['All on', 'Dine', 'Wind down', 'Off'] as const).map((k) => <button key={k} aria-pressed={k === scene} onClick={() => setScene(k)}>{k}<i /></button>)}</div>
      <p>This is the switch we fit. Press it.</p>
    </section>
    <section className="wrap two-days"><h2>Two days in your home</h2><div>{DAYS.map(([d, l]) => <div key={d}><h3>{d}</h3><dl>{l.map(([t, x]) => <div key={t}><dt>{t}</dt><dd>{x}</dd></div>)}</dl></div>)}</div><p>A month later Daniel comes back to adjust the levels, once you know how you really use them.</p></section>
    <section className="paper"><div className="wrap">
      <div className="paper-head"><h2>What’s in the price, and what isn’t</h2><p>One fixed price, agreed before we start. If we get it wrong, that is our problem.</p></div>
      <div className="in-out"><div><h3>Included</h3><ul><li>All wiring, dimmers and switches</li><li>Filling and sanding every cut</li><li>Taking away old fittings</li><li>Safety certificate</li><li>Showing everyone at home how it works</li></ul></div><div><h3>Not included</h3><ul><li>The lights themselves, unless you choose design and fit</li><li>Repainting</li><li>A new fuse board, if yours turns out to need one</li></ul></div></div>
    </div></section>
  </>;
}

function Enquiry({ id }: { id: Id }) {
  const s = SERVICES[id];
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const [name, setName] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setState('busy'); setError('');
    try {
      await flush();
      await siteRpc('lh_submit_enquiry', { p: { ...identity(), ...f, service: id, page: `/services/${id}` } });
      setName(f.name.split(' ')[0]); setState('done');
    } catch (err) { setError((err as Error).message); setState('idle'); }
  }

  if (state === 'done') return (
    <div className="enquiry done" role="status">
      <h2>Thank you, {name}</h2>
      <p>{s.done}</p>
      <div className="behind"><p>In this demo, your enquiry is already in the studio’s CRM as a new lead, with a deal, a task and a welcome email in the outbox.</p><Link className="btn" to="/demo">See it arrive</Link></div>
    </div>
  );
  return (
    <form className="enquiry" onSubmit={submit}>
      <h2>Tell us about the room</h2>
      <div className="two">
        <label>Name<input name="name" required maxLength={80} autoComplete="name" /></label>
        <label>Email<input name="email" type="email" required maxLength={160} autoComplete="email" /></label>
      </div>
      <div className="two">
        <label><span>Phone <i>optional</i></span><input name="phone" type="tel" maxLength={40} autoComplete="tel" /></label>
        <label>Space
          <select name="space" defaultValue="a living room"><option value="a living room">Living room</option><option value="a kitchen">Kitchen</option><option value="a whole home">Whole home</option><option value="a restaurant">Restaurant or café</option><option value="an office">Office</option></select>
        </label>
      </div>
      <label><span>What would you change? <i>optional</i></span><textarea name="message" rows={4} maxLength={1500} placeholder="It’s one bright ceiling light, and we never use it." /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <button className="btn" disabled={state === 'busy'}>{state === 'busy' ? 'Sending' : s.cta}</button>
      <p className="fine">This is a sample business. A made-up name and email work fine.</p>
    </form>
  );
}
