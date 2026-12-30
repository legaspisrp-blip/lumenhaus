import { useState, type FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { flush, identity, siteRpc } from '../lib/api';
import { Plan } from './Plan';

const SERVICES = {
  design: {
    title: 'Lighting design', from: 'From $1,200', lead: 'A plan for how each room should feel after dark, drawn by someone who has stood in it.',
    points: [['A visit at dusk', 'About ninety minutes, in every room you want to change.'], ['A drawn plan', 'Where each light goes, what it does, and how warm it is.'], ['A priced list', 'Every fitting named, with a cheaper alternative beside it.']],
    cta: 'Ask for a visit', done: 'Ines will write within one working day to arrange a visit.',
  },
  installation: {
    title: 'Installation and smart setup', from: 'From $2,800', lead: 'Certified electricians, tidy walls, and scenes that work from the switch as well as the phone.',
    points: [['Wiring and fitting', 'Our own team, two days for most homes.'], ['Scenes that suit you', 'Cook, dine, wind down, or names of your own.'], ['A return visit', 'We come back after a month to adjust the levels.']],
    cta: 'Ask for a quote', done: 'Daniel will write within one working day with questions for your quote.',
  },
} as const;

export function Service() {
  const { service } = useParams();
  if (service !== 'design' && service !== 'installation') return <Navigate to="/" replace />;
  return <Page key={service} id={service} />;
}

function Page({ id }: { id: keyof typeof SERVICES }) {
  const s = SERVICES[id];
  return (
    <>
      <section className="svc">
        <div className="svc-copy">
          <h1>{s.title}</h1>
          <p className="lead">{s.lead}</p>
          <p className="price">{s.from}</p>
          <dl>{s.points.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </div>
        <Enquiry id={id} />
      </section>
      <section className="scenes-section"><div className="wrap"><div className="scenes-head"><h2>See it on a plan</h2><p>Each dot is a fitting. Each button is a scene you could have on the wall.</p></div><Plan /></div></section>
    </>
  );
}

function Enquiry({ id }: { id: keyof typeof SERVICES }) {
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
