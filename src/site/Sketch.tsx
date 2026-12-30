import { useId } from 'react';
import { LampShape } from './Lamp';

export type Mode = 'before' | 'dusk' | 'plan' | 'after';
/** One living room, drawn in four states. */
export function Sketch({ mode, title, wide, dine }: { mode: Mode; title?: string; wide?: boolean; dine?: boolean }) {
  const id = useId();
  const day = mode === 'before', lit = mode === 'after', plan = mode === 'plan';
  const wall = day ? '#dcdedb' : lit ? '#3a322b' : plan ? '#2b323a' : '#333d48', floor = day ? '#b9b3a8' : lit ? '#2a211b' : plan ? '#22282f' : '#272e36';
  const sofa = day ? '#8d959b' : lit ? '#5b5148' : '#434d57', dark = day ? '#6e6a62' : lit ? '#241c16' : '#1f252b';
  const line = { fill: 'none', stroke: '#f6c46e', strokeWidth: 2 } as const;
  return (
    <svg className="sketch" viewBox={wide ? '-170 0 940 420' : '0 0 600 420'} preserveAspectRatio="xMidYMax slice" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <radialGradient id={`${id}p`}><stop offset="0" stopColor="#ffd792" /><stop offset=".4" stopColor="#d9954a" stopOpacity=".62" /><stop offset="1" stopColor="#a96f35" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}c`}><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}n`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={day ? '#b9cbd6' : lit ? '#1d2a3a' : '#40566d'} /><stop offset="1" stopColor={day ? '#dfe6e6' : lit ? '#33465a' : '#a68f86'} /></linearGradient>
        <clipPath id={`${id}k`}><rect x={wide ? -900 : 0} y="-300" width={wide ? 2400 : 600} height="720" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}k)`}>
        <rect x="-900" y="-300" width="2400" height="640" fill={wall} /><rect x="-900" y="336" width="2400" height="84" fill={floor} />
        {day && <><ellipse cx="300" cy="20" rx="380" ry="250" fill={`url(#${id}c)`} opacity=".95" /><ellipse cx="300" cy="376" rx="260" ry="30" fill="#fff" opacity=".3" /></>}
        {lit && <><circle cx="96" cy="150" r="200" fill={`url(#${id}p)`} opacity={dine ? 1 : 0.7} /><circle cx="486" cy="236" r="210" fill={`url(#${id}p)`} opacity={dine ? 0.3 : 1} /><ellipse cx="480" cy="372" rx="190" ry="36" fill={`url(#${id}p)`} opacity={dine ? 0.2 : 0.8} />{dine && <circle cx="58" cy="310" r="120" fill={`url(#${id}p)`} opacity=".8" />}</>}
        <rect x="212" y="84" width="120" height="150" fill={`url(#${id}n)`} stroke={day ? '#fff' : dark} strokeWidth="8" /><path d="M272 84v150M212 158h120" stroke={day ? '#fff' : dark} strokeWidth="5" />
        <rect x="370" y="122" width="64" height="82" fill={day ? '#f4f3ef' : lit ? '#b98f5e' : '#4d5863'} stroke={dark} strokeWidth="4" /><path d="M374 184l20-18 16 12 20-14v36h-56z" fill={lit ? '#6d4d2c' : day ? '#a3aaa8' : '#333d47'} />
        <path d="M150 268c0-12 8-20 20-20h196c12 0 20 8 20 20v34H150z" fill={sofa} /><rect x="132" y="284" width="34" height="60" rx="12" fill={sofa} /><rect x="370" y="284" width="34" height="60" rx="12" fill={sofa} /><rect x="160" y="298" width="216" height="40" rx="6" fill={sofa} /><path d="M268 300v36" stroke={dark} opacity=".5" /><path d="M160 344v14M376 344v14" stroke={dark} strokeWidth="6" />
        <rect x="446" y="294" width="86" height="8" rx="2" fill={dark} /><path d="M456 302v56M522 302v56" stroke={dark} strokeWidth="5" />
        <ellipse cx="276" cy="386" rx="180" ry="18" fill={day ? '#a69f92' : lit ? '#4a372a' : '#30383f'} />
        <path d="M300 0v26" stroke={dark} strokeWidth="3" />{day ? <><circle cx="300" cy="38" r="60" fill={`url(#${id}c)`} /><circle cx="300" cy="38" r="15" fill="#fff" /></> : mode === 'dusk' && <circle cx="300" cy="38" r="14" fill="#59636d" />}
        {lit && <><g transform="translate(448 184) scale(.19)"><LampShape lum={dine ? 0.25 : 1} /></g><g transform="translate(66 108) scale(.15)"><LampShape sku="dune" lum={0.9} /></g><g transform="translate(18 236) scale(.2)"><LampShape sku="pebble" lum={dine ? 1 : 0} /></g></>}
        {plan && <g>
          <g {...line}><circle cx="486" cy="222" r="26" /><path d="M486 248v44M470 293h32M96 154m-22 0a22 22 0 1 0 44 0a22 22 0 1 0-44 0" /></g>
          <g {...line} strokeWidth="1.2" strokeDasharray="5 5" opacity=".75"><circle cx="486" cy="222" r="96" /><circle cx="96" cy="154" r="84" /><path d="M300 26l-18-18M282 26l18-18" strokeDasharray="0" /></g>
          <path d="M546 186v150M540 186h12M540 336h12" {...line} strokeWidth="1.2" /><text x="556" y="266" fill="#f6c46e" fontSize="15">1.2 m</text>
          <path d="M150 154v182M144 154h12M144 336h12" {...line} strokeWidth="1.2" /><text x="104" y="268" fill="#f6c46e" fontSize="15">1.6 m</text>
        </g>}
      </g>
    </svg>
  );
}
