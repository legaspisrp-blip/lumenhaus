import { useState } from 'react';
import { Link } from 'react-router';
import { money } from '../lib/format';
import { Lamp, LampShape } from './Lamp';
import { PRODUCTS, pathOf, product, type Sku } from './products';

/* All six lights on one wall, drawn to the same scale: 2.7 units to the centimetre. */
const WALL: Record<Sku, [x: number, y: number, scale: number, labelX: number]> = {
  corona: [440, 0, 0.715, 36.4], arc: [40, 158, 0.954, 9.5], halo: [820, 254, 0.316, 55.2], drop: [1035, 0, 0.298, 68.4], dune: [1206, 168, 0.274, 78.8], pebble: [1374, 298, 0.247, 89],
};

export function Shop() {
  const [on, setOn] = useState<Sku | null>(null);
  return (
    <>
      <section className="wall">
        <div className="wrap"><h1>Six lights, one wall</h1><p>We make a small range and keep making it, so a second one always matches. They are drawn here at their real sizes next to each other. <span>Point at one to see it alone.</span></p></div>
        <div className="wall-scene">
          <svg viewBox="0 0 1600 760" aria-hidden="true">
            <defs><radialGradient id="wl"><stop offset="0" stopColor="#ffd48a" stopOpacity=".55" /><stop offset=".45" stopColor="#b97b3a" stopOpacity=".28" /><stop offset="1" stopColor="#6d4a2a" stopOpacity="0" /></radialGradient></defs>
            <rect y="724" width="1600" height="36" fill="#1b2026" />
            {PRODUCTS.map((p) => { const [x, y, k] = WALL[p.sku], live = !on || on === p.sku; return <ellipse key={p.sku} cx={x + (p.sku === 'arc' ? 250 : 200) * k} cy={y + (p.sku === 'arc' ? 230 : p.sku === 'corona' ? 360 : p.sku === 'halo' ? 200 : 400) * k} rx={360 * Math.max(0.55, k)} ry={330 * Math.max(0.55, k)} fill="url(#wl)" className="glow" style={{ opacity: live ? 1 : 0 }} />; })}
            <path d="M770 442h740v14H770z" fill="#5b412b" /><path d="M790 456h700v210H790z" fill="#2f2822" /><path d="M1140 456v210M820 666v58M1460 666v58" stroke="#1d1814" strokeWidth="8" />
            {PRODUCTS.map((p) => { const [x, y, k] = WALL[p.sku], live = !on || on === p.sku; return <g key={p.sku} className="glow" transform={`translate(${x} ${y}) scale(${k})`} style={{ opacity: live ? 1 : 0.45 }}><LampShape sku={p.sku} lum={live ? 0.9 : 0} /></g>; })}
          </svg>
          {PRODUCTS.map((p) => <Link key={p.sku} to={pathOf(p.sku)} style={{ left: `${WALL[p.sku][3]}%` }} onMouseEnter={() => setOn(p.sku)} onMouseLeave={() => setOn(null)} onFocus={() => setOn(p.sku)} onBlur={() => setOn(null)} data-wide={p.sku === 'arc' || p.sku === 'corona' || undefined}><span>{p.name.split(' ')[0]}</span></Link>)}
        </div>
      </section>
      <section className="wrap also"><h2>Choose a light</h2><Tiles skus={PRODUCTS.map((p) => p.sku)} /></section>
      <section className="wrap cross"><h2>Not sure what the room needs?</h2><p>A designer can visit at dusk and tell you, including when the answer is fewer lights.</p><Link className="btn" to="/services/design">Plan my lighting</Link></section>
    </>
  );
}

export function Tiles({ skus }: { skus: Sku[] }) {
  return (
    <ul className="tiles">{skus.map((s) => { const p = product(s)!; return (
      <li key={s}><Link to={pathOf(s)}><div className="tile-art" data-hang={s === 'corona' || s === 'drop' || undefined}><Lamp sku={s} lum={0.9} /></div><h3>{p.name}</h3><p>{p.line}</p><span>{money(p.price)}</span></Link></li>); })}
    </ul>
  );
}
