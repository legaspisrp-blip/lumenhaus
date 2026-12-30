import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({ title, onClose, children, side, wide }: { title: string; onClose(): void; children: ReactNode; side?: boolean; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current!.open) ref.current!.showModal(); }, []);
  return (
    <dialog ref={ref} className={side ? 'modal side' : wide ? 'modal wide' : 'modal'} aria-label={title} onClose={onClose} onMouseDown={(e) => e.target === ref.current && ref.current.close()}>
      <div className="modal-in">
        <header><h2>{title}</h2><button className="ib" aria-label="Close" onClick={() => ref.current!.close()}><X size={18} /></button></header>
        {children}
      </div>
    </dialog>
  );
}

export function Page({ title, sub, actions, children }: { title: string; sub?: string; actions?: ReactNode; children: ReactNode }) {
  return <><div className="page-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{actions && <div className="actions">{actions}</div>}</div>{children}</>;
}

export function Segments<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange(v: T): void }) {
  return <div className="seg" role="group" aria-label={label}>{options.map(([v, t]) => <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}</div>;
}

export const Status = ({ kind, children }: { kind: 'good' | 'wait' | 'bad' | 'off'; children: ReactNode }) => <span className={`status ${kind}`}>{children}</span>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="none">{children}</p>;
export const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
