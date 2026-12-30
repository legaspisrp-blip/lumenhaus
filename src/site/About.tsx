import { Link } from 'react-router';
import { Sketch } from './Sketch';

const PEOPLE = [
  ['Elise Varga', 'Founder and design director', 'Started out lighting theatre stages. Draws the first sketch of every product.'],
  ['Tomas Reiter', 'Operations director', 'Makes sure the lamp, the electrician and the paint dry in that order.'],
  ['Ines Moreau', 'Senior lighting designer', 'Usually the person who visits your home, with a tape measure and a flask.'],
  ['Daniel Okoro', 'Project lead, installations', 'Runs the fitting days and comes back after a month to adjust the levels.'],
  ['Mei Lin Foss', 'Lighting designer', 'Looks after restaurants, and knows how food looks under every bulb we stock.'],
  ['Sena Park', 'Workshop and dispatch lead', 'Checks each light on a dimmer before it goes in a box.'],
];

export function About() {
  return (
    <>
      <section className="wrap about-top">
        <h1>We started with one bad ceiling light</h1>
        <div>
          <p className="lead">Elise Varga moved into a flat where every room had a single bright bulb in the middle of the ceiling. A year of lamps, dimmers and borrowed ladders later, friends were asking for the same.</p>
          <p>Lumenhaus is that habit turned into a studio. We draw lighting plans for homes and small restaurants, send our own electricians to fit them, and make a few lights for the places where we could not find the right one.</p>
        </div>
      </section>
      <section className="about-pair"><Sketch mode="before" title="A living room under one harsh ceiling light" /><Sketch mode="after" title="The same living room lit softly from the sides" /></section>
      <section className="wrap beliefs">
        <h2>What we hold on to</h2>
        <div>
          <div><h3>Visit after dark</h3><p>A room at noon tells you nothing about how it feels at nine. We book visits for dusk, all year round, which makes for early evenings in December.</p></div>
          <div><h3>Fewer, better placed</h3><p>Most plans remove a light before they add one. If a room only needs a new bulb and a dimmer, we say so and charge for the visit alone.</p></div>
          <div><h3>Made to be opened</h3><p>Every light we sell can be taken apart with ordinary tools, and we keep the parts. A lamp should outlast the sofa next to it.</p></div>
        </div>
      </section>
      <section className="people-section"><div className="wrap">
        <h2>Who you will meet</h2>
        <ul>{PEOPLE.map(([n, t, d]) => <li key={n}><h3>{n}</h3><p>{t}</p><p>{d}</p></li>)}</ul>
        <p className="fine">Lumenhaus and everyone here are made up for this sample project.</p>
      </div></section>
      <section className="wrap cross"><h2>Tell us about a room you avoid at night</h2><p>A few lines are enough to start.</p><Link className="btn" to="/services/design">Plan my lighting</Link></section>
    </>
  );
}
