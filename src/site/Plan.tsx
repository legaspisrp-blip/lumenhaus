import { useState } from 'react';

/* A flat drawn from above. Each scene sets how bright every fitting is. */
const LIGHTS = [
  { id: 'counter', x: 150, y: 92, r: 120 }, { id: 'pendant', x: 330, y: 150, r: 135 }, { id: 'sofa', x: 590, y: 296, r: 150 },
  { id: 'wall', x: 640, y: 80, r: 130 }, { id: 'reading', x: 455, y: 330, r: 95 }, { id: 'hall', x: 120, y: 330, r: 95 },
] as const;
const SCENES = {
  Cook: { note: 'Counter bright, everything else resting.', set: { counter: 1, pendant: 0.45, sofa: 0.1, wall: 0.2, reading: 0, hall: 0.35 } },
  Dine: { note: 'One warm pool over the table, the walls barely there.', set: { counter: 0.15, pendant: 1, sofa: 0.2, wall: 0.45, reading: 0, hall: 0.15 } },
  'Wind down': { note: 'Low and to the sides. Nothing overhead.', set: { counter: 0, pendant: 0, sofa: 0.6, wall: 0.25, reading: 1, hall: 0.1 } },
} as const;
type Scene = keyof typeof SCENES;

export function Plan() {
  const [scene, setScene] = useState<Scene>('Dine');
  const s = SCENES[scene];
  return (
    <figure className="plan">
      <svg viewBox="20 20 720 380" role="img" aria-label={`Floor plan lit for the ${scene} scene. ${s.note}`}>
        <defs>
          <radialGradient id="pl"><stop offset="0" stopColor="#ffe0a3" /><stop offset=".35" stopColor="#f0b257" stopOpacity=".7" /><stop offset="1" stopColor="#d18f35" stopOpacity="0" /></radialGradient>
          <clipPath id="walls"><rect x="24" y="24" width="712" height="372" /></clipPath>
        </defs>
        <rect x="24" y="24" width="712" height="372" fill="#2b323a" />
        <g clipPath="url(#walls)">
          {LIGHTS.map((l) => <circle key={l.id} cx={l.x} cy={l.y} r={l.r} fill="url(#pl)" className="plan-light" style={{ opacity: s.set[l.id] }} />)}
        </g>
        <g fill="none" stroke="#d9d7d0" strokeOpacity=".5" strokeWidth="1.5">
          <path d="M40 40h210v44H84v110H40z" /><circle cx="68" cy="140" r="12" /><rect x="180" y="50" width="42" height="24" rx="4" />
          <rect x="278" y="112" width="104" height="76" rx="6" />
          {[290, 344].map((x) => <g key={x}><rect x={x} y="86" width="26" height="18" rx="5" /><rect x={x} y="196" width="26" height="18" rx="5" /></g>)}
          <path d="M520 270h180v92H520zM520 340h180M610 270v70" /><rect x="556" y="196" width="104" height="44" rx="5" />
          <rect x="425" y="318" width="50" height="50" rx="12" /><rect x="560" y="32" width="160" height="22" /><path d="M54 300h50v70H54z" />
        </g>
        <g fill="none" stroke="#f8f7f4" strokeWidth="7" strokeLinecap="square"><path d="M24 24h712v372H200M130 396H24V24M200 396V262" /></g>
        <path d="M130 396a70 70 0 0 1 70-70" fill="none" stroke="#f8f7f4" strokeOpacity=".6" strokeWidth="1.5" />
        {LIGHTS.map((l) => <circle key={l.id} cx={l.x} cy={l.y} r="5" fill={s.set[l.id] > 0.3 ? '#fff6e2' : '#7c848d'} className="plan-light" />)}
      </svg>
      <figcaption>
        <div className="scenes" role="group" aria-label="Choose a scene">
          {(Object.keys(SCENES) as Scene[]).map((k) => <button key={k} aria-pressed={k === scene} onClick={() => setScene(k)}>{k}</button>)}
        </div>
        <p aria-live="polite">{s.note}</p>
      </figcaption>
    </figure>
  );
}
