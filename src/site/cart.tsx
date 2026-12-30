import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { store, track } from '../lib/api';
import { FINISHES, pathOf, product, type Finish, type Sku } from './products';

export type Line = { sku: Sku; option: Finish; qty: number };
const same = (l: Line, sku: Sku, option: Finish) => l.sku === sku && l.option === option;
type Cart = {
  lines: Line[]; count: number; total: number; open: boolean;
  setOpen(v: boolean): void; add(sku: Sku, option: Finish, qty: number): void; setQty(sku: Sku, option: Finish, qty: number): void; clear(): void;
};
const Ctx = createContext<Cart>(null!);
export const useCart = () => useContext(Ctx);

function load(): Line[] {
  try {
    const raw = JSON.parse(store.get('lh_cart') ?? '[]');
    return raw.map((l: Line) => ({ ...l, sku: l.sku ?? 'halo' })).filter((l: Line) => product(l.sku) && FINISHES.includes(l.option) && l.qty >= 1 && l.qty <= 10);
  } catch { return []; }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<Line[]>(load);
  const [open, setOpen] = useState(false);
  useEffect(() => store.set('lh_cart', JSON.stringify(lines)), [lines]);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  return (
    <Ctx value={{
      lines, count, total: lines.reduce((n, l) => n + l.qty * product(l.sku)!.price, 0), open, setOpen,
      add(sku, option, qty) {
        setLines((ls) => ls.some((l) => same(l, sku, option))
          ? ls.map((l) => (same(l, sku, option) ? { ...l, qty: Math.min(10, l.qty + qty) } : l))
          : [...ls, { sku, option, qty }]);
        track({ type: 'add_to_cart', page: pathOf(sku), ref: `${sku} ${option}` });
        setOpen(true);
      },
      setQty: (sku, option, qty) => setLines((ls) => (qty < 1 ? ls.filter((l) => !same(l, sku, option)) : ls.map((l) => (same(l, sku, option) ? { ...l, qty: Math.min(10, qty) } : l)))),
      clear: () => setLines([]),
    }}>{children}</Ctx>
  );
}
