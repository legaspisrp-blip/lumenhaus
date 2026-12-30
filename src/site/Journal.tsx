import { Link, Navigate, useParams } from 'react-router';
import { ARTICLES, type Art } from './articles';
import { LampShape } from './Lamp';
import { Sketch } from './Sketch';

const date = (d: string) => new Date(`${d}T12:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

export function Journal() {
  const [first, ...rest] = ARTICLES;
  return (
    <section className="wrap journal">
      <h1>Notes on living with light</h1>
      <Link className="lead-story" to={`/journal/${first.slug}`}><Figure art={first.art} /><div><h2>{first.title}</h2><p>{first.intro}</p><small>{first.by}, {date(first.date)}</small></div></Link>
      <ul>{rest.map((a) => <li key={a.slug}><Link to={`/journal/${a.slug}`}><Figure art={a.art} /><h2>{a.title}</h2><p>{a.intro}</p><small>{a.by}, {date(a.date)}</small></Link></li>)}</ul>
    </section>
  );
}

export function Article() {
  const { slug } = useParams();
  const i = ARTICLES.findIndex((x) => x.slug === slug), a = ARTICLES[i];
  if (!a) return <Navigate to="/journal" replace />;
  const next = ARTICLES[(i + 1) % ARTICLES.length];
  return (
    <article className="wrap story">
      <header><h1>{a.title}</h1><p className="lead">{a.intro}</p><small>By {a.by}, {date(a.date)}. {a.minutes} minute read.</small></header>
      <Figure art={a.art} full />
      <div className="prose">{a.body.map((b, n) => typeof b === 'string' ? <p key={n}>{b}</p> : <h2 key={n}>{b.h}</h2>)}<Link className="btn" to={a.link[0]}>{a.link[1]}</Link></div>
      <p className="read-next">Read next: <Link to={`/journal/${next.slug}`}>{next.title}</Link></p>
    </article>
  );
}

/** Drawings that carry the article's point. Measurements show only at full size. */
function Figure({ art, full }: { art: Art; full?: boolean }) {
  const t = { fill: '#f8f7f4', fontSize: 15 } as const, gold = { fill: 'none', stroke: '#f6c46e', strokeWidth: 1.5 } as const;
  if (art === 'layers') return <figure className="fig"><Sketch mode="after" title="A living room lit by a wall light and a table lamp, with no ceiling light" /></figure>;
  if (art === 'kelvin') return (
    <figure className="fig"><svg viewBox="0 0 600 420" role="img" aria-label="The Halo lamp at 1800, 2700, 4000 and 5500 kelvin, from amber to pale blue">
      {[['1800 K', 'Candle', '#e79a45', '#5a3517'], ['2700 K', 'Evening', '#f7c983', '#6b4c2a'], ['4000 K', 'Workbench', '#f7ecd8', '#7b756a'], ['5500 K', 'Cloudy noon', '#dbe8f5', '#66758a']].map(([k, n, c, w], i) => <g key={k} transform={`translate(${i * 150} 0)`}><rect width="151" height="420" fill={w} /><circle cx="75" cy="180" r="70" fill={c} opacity=".28" /><circle cx="75" cy="180" r="44" fill="none" stroke={c} strokeWidth="9" /><path d="M75 228v72M51 301h48" stroke="#23282e" strokeWidth="5" />
        <text x="75" y="352" textAnchor="middle" {...t} fontWeight="600" fontSize={18}>{k}</text>{full && <text x="75" y="378" textAnchor="middle" {...t}>{n}</text>}</g>)}
    </svg></figure>);
  const low = art === 'low';
  return (
    <figure className="fig"><svg viewBox="0 0 600 420" role="img" aria-label={low ? 'A chandelier hung over a dining table under a low ceiling' : 'A pendant hung 80 centimetres above a dining table'}>
      <defs><radialGradient id={`f${art}`}><stop offset="0" stopColor="#ffd48a" stopOpacity=".8" /><stop offset=".5" stopColor="#b97b3a" stopOpacity=".35" /><stop offset="1" stopColor="#b97b3a" stopOpacity="0" /></radialGradient></defs>
      <rect width="600" height="420" fill="#2d343c" /><circle cx="300" cy={low ? 150 : 165} r="260" fill={`url(#f${art})`} /><rect y="372" width="600" height="48" fill="#1d2126" />
      <g transform={low ? 'translate(188 -20) scale(.56)' : 'translate(242 -24) scale(.29)'}><LampShape sku={low ? 'corona' : 'drop'} lum={0.95} /></g>
      <rect x={low ? 120 : 160} y="286" width={low ? 360 : 280} height="11" rx="2" fill="#6b4c33" /><path d={low ? 'M146 297v78M454 297v78' : 'M186 297v78M414 297v78'} stroke="#6b4c33" strokeWidth="9" />
      {[low ? 92 : 124, low ? 508 : 476].map((x, i) => <g key={x} transform={`translate(${x} 0) scale(${i ? -1 : 1} 1)`}><path d="M-16 240v132M-16 322h42v50" fill="none" stroke="#111519" strokeWidth="6" /></g>)}
      {full && !low && <><path d="M356 142v144M349 142h14M349 286h14" {...gold} /><text x="370" y="220" {...t}>75 to 85 cm</text></>}
      {full && low && <><path d="M206 262h188M206 255v14M394 255v14" {...gold} /><text x="300" y="280" textAnchor="middle" {...t}>Two thirds of the table</text><path d="M560 2v370M553 2h14M553 372h14" {...gold} /><text x="546" y="190" textAnchor="end" {...t}>2.4 m</text></>}
    </svg></figure>);
}
