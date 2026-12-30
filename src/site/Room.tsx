import { useEffect, useRef, useState } from 'react';
import { LampShape } from './Lamp';

/** The hero: a room at dusk that the visitor lights with a dimmer. */
export function Room({ children }: { children: React.ReactNode }) {
  const [lum, setLum] = useState(0);
  const touched = useRef(false);

  // One opening moment: the lamp comes up to a low evening level, unless the visitor takes over.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setLum(0.62); return; }
    let raf = 0;
    const t0 = performance.now() + 500;
    const tick = (t: number) => {
      if (touched.current) return;
      const p = Math.min(1, Math.max(0, (t - t0) / 2200));
      setLum(0.62 * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section className="room" style={{ '--lum': lum } as React.CSSProperties}>
      <svg className="room-scene" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#20262d" /><stop offset="1" stopColor="#2d353e" /></linearGradient>
          <radialGradient id="pool" gradientUnits="userSpaceOnUse" cx="1130" cy="372" r="820">
            <stop offset="0" stopColor="#ffd48a" /><stop offset=".16" stopColor="#e9ab58" stopOpacity=".86" /><stop offset=".42" stopColor="#a96f35" stopOpacity=".55" /><stop offset="1" stopColor="#4a3524" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="oak" x1="0" x2="1"><stop offset="0" stopColor="#2a211b" /><stop offset=".6" stopColor="#5b412b" /><stop offset="1" stopColor="#38291e" /></linearGradient>
          <radialGradient id="spill" gradientUnits="userSpaceOnUse" cx="1130" cy="722" r="420" gradientTransform="matrix(1 0 0 .16 0 606)"><stop offset="0" stopColor="#ffd595" /><stop offset="1" stopColor="#ffb95e" stopOpacity="0" /></radialGradient>
          <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a6076" /><stop offset="1" stopColor="#8296a5" /></linearGradient>
          <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9" /></filter>
        </defs>
        <rect width="1600" height="900" fill="url(#wall)" />
        <rect width="1600" height="900" fill="url(#pool)" opacity={lum} />
        {/* framed print, its shadow thrown away from the lamp */}
        <rect x="1386" y="196" width="150" height="196" fill="#000" opacity={0.15 + lum * 0.25} filter="url(#soft)" />
        <rect x="1372" y="190" width="150" height="196" fill="#1b1f24" />
        <rect x="1380" y="198" width="134" height="180" fill="#8d8a83" />
        <rect x="1380" y="198" width="134" height="180" fill="#ffe2b0" opacity={lum * 0.75} />
        <circle cx="1478" cy="262" r="15" fill="#b06a3a" /><path d="M1380 306l34-24 28 20 30-14 42 26v64h-134z" fill="#6f7a84" /><path d="M1380 334l48-14 40 18 46-10v50h-134z" fill="#39434e" />
        {/* table */}
        <rect x="700" y="722" width="900" height="26" fill="url(#oak)" />
        <rect x="700" y="722" width="900" height="26" fill="url(#spill)" opacity={lum} />
        <rect x="700" y="748" width="900" height="152" fill="#1d1a18" />
        <rect x="700" y="748" width="900" height="152" fill="#a96f35" opacity={lum * 0.1} />
        {/* vase with a branch: shadow first */}
        <g transform="translate(806 0)">
          <g opacity={lum * 0.42} filter="url(#soft)" transform="translate(-56 6)" stroke="#1a1410" fill="#1a1410">
            <path d="M58 560C44 470 20 420-20 372M50 500c22-34 40-52 66-72M30 444c-8-34-6-50 4-84" fill="none" strokeWidth="5" />
            <path d="M34 722c-16-40-22-92 8-122v-32h32v32c30 30 24 82 8 122z" />
          </g>
          <path d="M58 570C46 480 26 430-8 384M52 508c20-32 38-50 62-68M34 456c-8-32-4-48 6-78" fill="none" stroke="#3b3a30" strokeWidth="4" strokeLinecap="round" />
          {[[-10, 380], [12, 408], [114, 440], [92, 456], [40, 378], [31, 416], [74, 474], [30, 446]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="15" ry="7" transform={`rotate(${-50 + i * 37} ${x} ${y})`} fill={i % 2 ? '#5f6a52' : '#75805f'} />
          ))}
          <path d="M34 722c-16-40-22-92 8-122v-32h32v32c30 30 24 82 8 122z" fill="#4c545d" />
          <path d="M74 568v32c30 30 24 82 8 122H64c14-40 20-92-6-122v-32z" fill="#f0c98a" opacity={0.08 + lum * 0.6} />
        </g>
        <rect x="1318" y="700" width="190" height="22" rx="3" fill="#59606a" /><rect x="1334" y="680" width="160" height="20" rx="3" fill="#8c5a3c" />
        <rect x="1318" y="680" width="176" height="42" fill="#ffcf85" opacity={lum * 0.2} />
        <g transform="translate(930 128)"><LampShape finish="Brass" lum={lum} /></g>
      </svg>
      <div className="room-copy">{children}</div>
      <label className="dimmer">
        <span>{lum < 0.04 ? 'Lights off' : lum > 0.96 ? 'Full light' : 'Dim the lamp'}</span>
        <input type="range" min="0" max="100" value={Math.round(lum * 100)} aria-label="Lamp brightness"
          onPointerDown={() => { touched.current = true; }} onKeyDown={() => { touched.current = true; }}
          onChange={(e) => { touched.current = true; setLum(+e.target.value / 100); }} />
      </label>
    </section>
  );
}
