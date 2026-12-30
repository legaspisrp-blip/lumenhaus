import { useId } from 'react';
import type { Finish, Sku } from './products';

const METAL: Record<Finish, [string, string, string]> = {
  Brass: ['#f0d49a', '#b98a3e', '#6d4d1c'],
  Graphite: ['#8b939c', '#454c55', '#1b1f24'],
  Chalk: ['#ffffff', '#dcd8cf', '#a39e93'],
};

/** Every light is drawn in a 400 by 620 box. The Halo's ring centre is (200, 200). */
export function LampShape({ sku = 'halo', finish = 'Brass', lum = 1 }: { sku?: Sku; finish?: Finish; lum?: number }) {
  const id = useId();
  const [hi, mid, lo] = METAL[finish];
  return (
    <g>
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={hi} /><stop offset=".5" stopColor={mid} /><stop offset="1" stopColor={lo} /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" x2="1"><stop offset="0" stopColor={lo} /><stop offset=".35" stopColor={hi} /><stop offset="1" stopColor={lo} /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" x2="1"><stop offset="0" stopColor={lo} /><stop offset=".4" stopColor={hi} /><stop offset=".65" stopColor={mid} /><stop offset="1" stopColor={lo} /></linearGradient>
        <filter id={`${id}g`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="16" /></filter>
        <filter id={`${id}h`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" /></filter>
        <radialGradient id={`${id}o`} cx=".5" cy=".55" r=".6"><stop offset="0" stopColor="#fffaf0" /><stop offset=".6" stopColor="#ffe6b8" /><stop offset="1" stopColor="#f0b765" /></radialGradient>
        <linearGradient id={`${id}u`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd48a" stopOpacity=".75" /><stop offset="1" stopColor="#ffd48a" stopOpacity="0" /></linearGradient>
      </defs>
      {SHAPES[sku]({ hi, mid, lo, lum, m: `url(#${id}m)`, s: `url(#${id}s)`, b: `url(#${id}b)`, g: `url(#${id}g)`, h: `url(#${id}h)`, o: `url(#${id}o)`, u: `url(#${id}u)` })}
    </g>
  );
}

type Paint = Record<'hi' | 'mid' | 'lo' | 'm' | 's' | 'b' | 'g' | 'h' | 'o' | 'u', string> & { lum: number };
/** Opal glass: grey when off, lit from inside when on. */
const Opal = ({ d, p, glow = true }: { d: string; p: Paint; glow?: boolean }) => <>
  {glow && <path d={d} fill="#ffb54d" filter={p.g} opacity={p.lum * 0.8} />}<path d={d} fill="#d9d6ce" /><path d={d} fill={p.o} opacity={p.lum} /></>;
const ball = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const around = (n: number, cx: number, cy: number, rx: number, ry: number, off = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + off) / n) * 2 * Math.PI; return [Math.round(cx + rx * Math.cos(a)), Math.round(cy + ry * Math.sin(a))] as const; });

const SHAPES: Record<Sku, (p: Paint) => React.ReactNode> = {
  halo: (p) => <>
      <ellipse cx="200" cy="592" rx="92" ry="13" fill="#000" opacity=".28" />
      <path d="M118 578v7c0 7 37 12 82 12s82-5 82-12v-7z" fill={p.b} />
      <ellipse cx="200" cy="578" rx="82" ry="11" fill={p.mid} />
      <ellipse cx="200" cy="577" rx="82" ry="11" fill={p.hi} opacity={0.15 + p.lum * 0.35} />
      <rect x="196.5" y="328" width="7" height="250" fill={p.s} />
      <circle cx="200" cy="200" r="130" fill="none" stroke={p.m} strokeWidth="17" />
      <circle cx="200" cy="200" r="122" fill="none" stroke="#ffb54d" strokeWidth="26" filter={p.g} opacity={p.lum * 0.85} />
      <circle cx="200" cy="200" r="120.5" fill="none" stroke="#f3efe6" strokeWidth="8" opacity={0.35 + p.lum * 0.65} />
      <circle cx="200" cy="200" r="120.5" fill="none" stroke="#ffe3ae" strokeWidth="10" filter={p.h} opacity={p.lum} />
      <circle cx="200" cy="200" r="120.5" fill="none" stroke="#fffaf0" strokeWidth="5" opacity={p.lum} />
  </>,
  pebble: (p) => <>
    <ellipse cx="200" cy="592" rx="96" ry="12" fill="#000" opacity=".28" />
    <path d="M116 574v8c0 7 38 12 84 12s84-5 84-12v-8z" fill={p.b} /><ellipse cx="200" cy="574" rx="84" ry="11" fill={p.mid} /><ellipse cx="200" cy="573" rx="84" ry="11" fill="#ffd48a" opacity={p.lum * 0.6} />
    <path d="M188 452h24l5 120h-34z" fill={p.b} />
    <Opal p={p} d="M84 446C84 366 134 322 200 322s116 44 116 124c0 9-50 15-116 15s-116-6-116-15z" />
    <ellipse cx="200" cy="325" rx="17" ry="5" fill={p.m} />
  </>,
  dune: (p) => <>
    <circle cx="200" cy="310" r="172" fill="#ffc063" filter={p.g} opacity={p.lum * 0.75} /><circle cx="200" cy="310" r="150" fill="#fff0cf" filter={p.h} opacity={p.lum} />
    <circle cx="200" cy="314" r="141" fill="#000" opacity=".2" filter={p.h} /><circle cx="200" cy="310" r="138" fill={p.m} />
    <circle cx="200" cy="310" r="137" fill="none" stroke={p.hi} strokeWidth="2" opacity=".8" /><path d="M84 336c40-34 74-6 116-26s76-46 126-22" fill="none" stroke={p.lo} strokeWidth="1.5" opacity=".35" />
  </>,
  drop: (p) => <>
    <path d="M200 0v196" stroke="#15181c" strokeWidth="3.5" /><path d="M200 0v196" stroke={p.mid} strokeWidth="1" />
    <Opal p={p} d="M200 226c22 60 118 118 118 214a118 118 0 0 1-236 0c0-96 96-154 118-214z" />
    <path d="M186 190h28l12 62c-14 8-38 8-52 0z" fill={p.b} />
  </>,
  arc: (p) => <>
    <path d="M222 214l-74 378h224l-74-378z" fill={p.u} opacity={p.lum * 0.55} />
    <ellipse cx="86" cy="594" rx="78" ry="10" fill="#000" opacity=".28" />
    <path d="M18 574v10c0 6 30 10 68 10s68-4 68-10v-10z" fill={p.b} /><ellipse cx="86" cy="574" rx="68" ry="9" fill={p.mid} />
    <path d="M86 574V230C86 110 150 44 214 44c34 0 46 26 46 74" fill="none" stroke={p.lo} strokeWidth="9" /><path d="M86 574V230C86 110 150 44 214 44c34 0 46 26 46 74" fill="none" stroke={p.hi} strokeWidth="4" opacity=".75" />
    <ellipse cx="260" cy="206" rx="70" ry="17" fill="#ffb54d" filter={p.g} opacity={p.lum} />
    <path d="M182 204c0-54 32-88 78-88s78 34 78 88z" fill={p.b} /><ellipse cx="260" cy="204" rx="78" ry="13" fill={p.lo} /><ellipse cx="260" cy="205" rx="68" ry="9" fill="#d9d6ce" /><ellipse cx="260" cy="205" rx="68" ry="9" fill="#fff3d9" opacity={p.lum} />
  </>,
  corona: (p) => {
    const top = around(5, 200, 268, 98, 24, 0.25), low = around(7, 200, 392, 168, 42, 0.25);
    const ring = (y: number, rx: number, ry: number, front: boolean) => <path d={`M${200 - rx} ${y}a${rx} ${ry} 0 0 ${front ? 0 : 1} ${2 * rx} 0`} fill="none" stroke={p.m} strokeWidth={front ? 9 : 6} opacity={front ? 1 : 0.75} />;
    const globes = (l: readonly (readonly [number, number])[], y: number, front: boolean, r: number) => l.filter(([, gy]) => gy >= y === front).map(([x, gy]) => <g key={x}><path d={`M${x} ${gy - 1}v14`} stroke={p.mid} strokeWidth="7" /><Opal p={p} d={ball(x, gy + 12 + r, front ? r : r * 0.86)} /></g>);
    return <>
      <path d="M172 0h56v10c0 7-12 12-28 12s-28-5-28-12z" fill={p.b} /><path d="M200 20v178" stroke={p.lo} strokeWidth="5" /><path d="M200 20v178" stroke={p.hi} strokeWidth="2" />
      <path d="M200 196L102 268M200 196l98 72M200 196L34 392M200 196l166 196" stroke={p.mid} strokeWidth="2" fill="none" /><circle cx="200" cy="197" r="10" fill={p.m} />
      {ring(268, 98, 24, false)}{globes(top, 268, false, 17)}{ring(392, 168, 42, false)}{globes(low, 392, false, 21)}
      {ring(268, 98, 24, true)}{globes(top, 268, true, 19)}{ring(392, 168, 42, true)}{globes(low, 392, true, 24)}
    </>;
  },
};

export function Lamp({ sku, finish, lum = 1, title }: { sku?: Sku; finish?: Finish; lum?: number; title?: string }) {
  return (
    <svg viewBox="0 0 400 620" overflow="visible" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <LampShape sku={sku} finish={finish} lum={lum} />
    </svg>
  );
}
