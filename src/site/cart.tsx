import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { store, track } from '../lib/api';

export const FINISHES = ['Brass', 'Graphite', 'Chalk'] as const;
export type Finish = (typeof FINISHES)[number];
export const HALO_PRICE = 39000; // display only; the database sets the price charged

type Line = { option: Finish; qty: number };
type Cart = {
  lines: Line[]; count: number; total: number; open: boolean;
  setOpen(v: boolean): void; add(option: Finish, qty: number): void; setQty(option: Finish, qty: number): void; clear(): void;
};
const Ctx = createContext<Cart>(null!);
export const useCart = () => useContext(Ctx);

function load(): Line[] {
  try {
    const raw = JSON.parse(store.get('lh_cart') ?? '[]');
    return raw.filter((l: Line) => FINISHES.includes(l.option) && l.qty >= 1 && l.qty <= 10);
  } catch { return []; }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<Line[]>(load);
  const [open, setOpen] = useState(false);
  useEffect(() => store.set('lh_cart', JSON.stringify(lines)), [lines]);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  return (
    <Ctx value={{
      lines, count, total: count * HALO_PRICE, open, setOpen,
      add(option, qty) {
        setLines((ls) => ls.some((l) => l.option === option)
          ? ls.map((l) => (l.option === option ? { ...l, qty: Math.min(10, l.qty + qty) } : l))
          : [...ls, { option, qty }]);
        track({ type: 'add_to_cart', page: location.pathname, ref: `halo ${option}` });
        setOpen(true);
      },
      setQty: (option, qty) => setLines((ls) => (qty < 1 ? ls.filter((l) => l.option !== option) : ls.map((l) => (l.option === option ? { ...l, qty: Math.min(10, qty) } : l)))),
      clear: () => setLines([]),
    }}>{children}</Ctx>
  );
}
