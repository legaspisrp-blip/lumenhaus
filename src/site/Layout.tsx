import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import './site.css';
import { track } from '../lib/api';
import { money } from '../lib/format';
import { CartProvider, HALO_PRICE, useCart } from './cart';
import { Lamp } from './Lamp';

const TITLES: Record<string, string> = {
  '/': 'Lumenhaus, a lighting studio', '/halo': 'Halo Lamp, Lumenhaus', '/services/design': 'Lighting design, Lumenhaus',
  '/services/installation': 'Installation, Lumenhaus', '/checkout': 'Checkout, Lumenhaus', '/demo': 'Open the CRM, Lumenhaus',
};

export function SiteLayout() {
  return <CartProvider><Shell /></CartProvider>;
}

function Shell() {
  const { pathname: raw, hash } = useLocation();
  const pathname = raw.replace(/(.)\/$/, '$1'); // GitHub Pages adds a trailing slash
  const cart = useCart();
  const last = useRef('');
  useEffect(() => {
    document.title = TITLES[pathname] ?? 'Your order, Lumenhaus';
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); else scrollTo({ top: 0, behavior: 'instant' });
    if (last.current !== pathname) {
      last.current = pathname;
      if (pathname !== '/demo') track({ type: 'page_view', page: pathname });
      if (pathname === '/halo') track({ type: 'product_view', page: pathname, ref: 'halo' });
    }
  }, [pathname, hash]);

  return (
    <div className="site">
      <a className="skip" href="#main">Skip to content</a>
      <p className="demo-strip">A sample store. Nothing is sold, charged or emailed. <Link to="/demo">See the CRM behind it</Link></p>
      <div className={pathname === '/' ? 'over' : undefined}><header className="top">
        <Link to="/" className="mark">Lumenhaus</Link>
        <nav aria-label="Main">
          <NavLink to="/halo">Halo Lamp</NavLink>
          <NavLink to="/services/design">Design</NavLink>
          <NavLink to="/services/installation">Installation</NavLink>
        </nav>
        <button className="bag" onClick={() => cart.setOpen(true)} aria-label={`Open cart, ${cart.count} ${cart.count === 1 ? 'item' : 'items'}`}>
          <ShoppingBag size={20} strokeWidth={1.6} />{cart.count > 0 && <b>{cart.count}</b>}
        </button>
      </header></div>
      <main id="main"><Outlet /></main>
      <footer className="foot">
        <p className="mark">Lumenhaus</p>
        <nav aria-label="Footer">
          <Link to="/halo">Halo Lamp</Link><Link to="/services/design">Lighting design</Link><Link to="/services/installation">Installation</Link><Link to="/demo">CRM demo</Link>
        </nav>
        <p>Lumenhaus is a fictional studio made to show a customer site and CRM working together. What you enter goes into a private copy of the demo that only this browser can open, and it is deleted after three idle days.</p>
      </footer>
      <CartDrawer />
    </div>
  );
}

function CartDrawer() {
  const cart = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (cart.open && !d.open) d.showModal();
    if (!cart.open && d.open) d.close();
  }, [cart.open]);
  return (
    <dialog ref={ref} className="cart" aria-label="Cart" onClose={() => cart.setOpen(false)} onClick={(e) => e.target === ref.current && cart.setOpen(false)}>
      <div className="cart-in">
        <header><h2>Your cart</h2><button className="icon" onClick={() => cart.setOpen(false)} aria-label="Close cart"><X size={20} /></button></header>
        {cart.lines.length === 0 ? (
          <div className="cart-empty"><p>Nothing here yet.</p><Link className="btn" to="/halo" onClick={() => cart.setOpen(false)}>See the Halo Lamp</Link></div>
        ) : (<>
          <ul>{cart.lines.map((l) => (
            <li key={l.option}>
              <div className="thumb"><Lamp finish={l.option} lum={0.7} /></div>
              <div><b>Halo Lamp</b><span>{l.option}</span><Qty value={l.qty} onChange={(q) => cart.setQty(l.option, q)} min={0} /></div>
              <p>{money(l.qty * HALO_PRICE)}</p>
            </li>))}
          </ul>
          <footer>
            <p><span>Total, delivery included</span><b>{money(cart.total)}</b></p>
            <Link className="btn" to="/checkout" onClick={() => cart.setOpen(false)}>Go to checkout</Link>
          </footer>
        </>)}
      </div>
    </dialog>
  );
}

export function Qty({ value, onChange, min = 1 }: { value: number; onChange(n: number): void; min?: number }) {
  return (
    <div className="qty">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={value === 1 && min === 0 ? 'Remove' : 'One fewer'}><Minus size={15} /></button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= 10} aria-label="One more"><Plus size={15} /></button>
    </div>
  );
}
