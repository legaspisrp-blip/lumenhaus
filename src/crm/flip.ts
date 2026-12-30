import { useLayoutEffect, useRef } from 'react';

/** Slides cards marked data-flip from where they were to where they are now. */
export function useFlip(dep: unknown) {
  const box = useRef<HTMLDivElement>(null);
  const last = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now = new Map<string, DOMRect>();
    for (const el of box.current?.querySelectorAll<HTMLElement>('[data-flip]') ?? []) {
      const id = el.dataset.flip!, r = el.getBoundingClientRect(), was = last.current.get(id);
      now.set(id, r);
      if (still || !was || !was.width) continue;
      const x = was.left - r.left, y = was.top - r.top;
      if (Math.abs(x) > 1 || Math.abs(y) > 1) el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    }
    last.current = now;
  }, [dep]);
  return box;
}
