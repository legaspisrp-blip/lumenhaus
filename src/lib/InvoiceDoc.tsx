import { day, money } from './format';
import './invoice.css';

export type InvoiceData = { number: number; kind: 'product' | 'service'; status: string; created_at: string; paid_at?: string | null; payment_ref?: string | null; total_cents: number; items: { name: string; option?: string; qty: number; price_cents: number }[] };
const full = (d: string | number) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
export const dueDate = (o: { created_at: string }) => +new Date(o.created_at) + 14 * 864e5;
export const isOverdue = (o: { created_at: string; status: string }) => o.status === 'pending' && dueDate(o) < Date.now();

/** The printable invoice, used in the CRM and on the customer's order page. */
export function InvoiceDoc({ o, name, email, city, from = 'Lumenhaus' }: { o: InvoiceData; name: string; email: string; city?: string; from?: string }) {
  const state = o.status === 'paid' ? 'Paid' : o.status === 'cancelled' ? 'Cancelled' : o.status === 'declined' ? 'Payment declined' : isOverdue(o) ? 'Overdue' : 'Awaiting payment';
  return (
    <article className="invoice" data-state={o.status === 'paid' ? 'paid' : isOverdue(o) ? 'late' : 'open'}>
      <header><div><p className="invoice-mark">{from}</p><p>Sample business, no real address</p></div><div className="invoice-no"><h3>Invoice #{o.number}</h3><p className="stamp">{state}</p></div></header>
      <dl>
        <div><dt>Billed to</dt><dd>{name}<br />{email}{city && <><br />{city}</>}</dd></div>
        <div><dt>Issued</dt><dd>{full(o.created_at)}</dd></div>
        {o.status === 'paid' && o.paid_at ? <div><dt>Paid</dt><dd>{full(o.paid_at)}</dd></div> : <div><dt>Due</dt><dd>{full(dueDate(o))}</dd></div>}
      </dl>
      <table>
        <thead><tr><th>Description</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead>
        <tbody>{o.items.map((i, n) => <tr key={n}><td>{i.name}{i.option && <small>{i.option}</small>}</td><td>{i.qty}</td><td>{money(i.price_cents)}</td><td>{money(i.price_cents * i.qty)}</td></tr>)}</tbody>
        <tfoot>
          {o.kind === 'product' && <tr><td colSpan={3}>Delivery</td><td>Included</td></tr>}
          <tr><td colSpan={3}>{o.status === 'paid' ? 'Total paid' : 'Total due'}</td><td><b>{money(o.total_cents)}</b></td></tr>
        </tfoot>
      </table>
      <footer>{o.status === 'paid' ? `Paid by card on ${day(o.paid_at!)}${o.payment_ref ? `, reference ${o.payment_ref}` : ''}. Thank you.` : 'Please pay within 14 days of the issue date.'} Demo document, not a real invoice.</footer>
    </article>
  );
}
