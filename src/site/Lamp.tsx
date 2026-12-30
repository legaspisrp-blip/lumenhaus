import { useId } from 'react';
import type { Finish } from './cart';

const METAL: Record<Finish, [string, string, string]> = {
  Brass: ['#f0d49a', '#b98a3e', '#6d4d1c'],
  Graphite: ['#8b939c', '#454c55', '#1b1f24'],
  Chalk: ['#ffffff', '#dcd8cf', '#a39e93'],
};

/** The Halo: a ring of light on a thin stem. Drawn in a 400 by 620 box; the ring centre is (200, 200). */
export function LampShape({ finish = 'Brass', lum = 1 }: { finish?: Finish; lum?: number }) {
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
      </defs>
      <ellipse cx="200" cy="592" rx="92" ry="13" fill="#000" opacity=".28" />
      <path d="M118 578v7c0 7 37 12 82 12s82-5 82-12v-7z" fill={`url(#${id}b)`} />
      <ellipse cx="200" cy="578" rx="82" ry="11" fill={mid} />
      <ellipse cx="200" cy="577" rx="82" ry="11" fill={hi} opacity={0.15 + lum * 0.35} />
      <rect x="196.5" y="328" width="7" height="250" fill={`url(#${id}s)`} />
      <circle cx="200" cy="200" r="130" fill="none" stroke={`url(#${id}m)`} strokeWidth="17" />
      <circle cx="200" cy="200" r="122" fill="none" stroke="#ffb54d" strokeWidth="26" filter={`url(#${id}g)`} opacity={lum * 0.85} />
      <circle cx="200" cy="200" r="120.5" fill="none" stroke="#f3efe6" strokeWidth="8" opacity={0.35 + lum * 0.65} />
      <circle cx="200" cy="200" r="120.5" fill="none" stroke="#ffe3ae" strokeWidth="10" filter={`url(#${id}h)`} opacity={lum} />
      <circle cx="200" cy="200" r="120.5" fill="none" stroke="#fffaf0" strokeWidth="5" opacity={lum} />
    </g>
  );
}

export function Lamp({ finish, lum = 1, title }: { finish?: Finish; lum?: number; title?: string }) {
  return (
    <svg viewBox="0 0 400 620" overflow="visible" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <LampShape finish={finish} lum={lum} />
    </svg>
  );
}
