import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Tutorial } from './Tutorial';
import './case.css';

const img = (n: string) => `${import.meta.env.BASE_URL}case/${n}.jpg`;
const Shot = ({ n, alt }: { n: string; alt: string }) => <img src={img(n)} alt={alt} width={2880} height={n === 'brochure' ? 1286 : 1800} loading="lazy" />;

const STORY: [string, string, string, string][] = [
  ['An ad brings Rosa to the design page', 'The page opens on the same living room before and after, with a slider between them. Further down is a sample of the two pages a client receives, so the price makes sense before it appears.', 'brochure', 'Design page with a before and after slider across a living room'],
  ['Her enquiry reaches the studio in seconds', 'Sending the form creates a contact, a deal, a task and a welcome email. The deal remembers the ad. Moving it to Proposal schedules the follow-up, so nobody has to remember to write.', 'pipeline', 'Sales pipeline with deals in six stages'],
  ['She also buys a chandelier', 'The database sets the price, checks the stock and waits for payment. A declined card changes nothing in the reports.', 'chandelier', 'Product page for the Corona Chandelier with finishes and a dimmer'],
  ['The payment lands, and so does the invoice', 'Once payment is confirmed the order counts as revenue, stock drops by one, and the invoice is ready to print from either side.', 'invoice', 'A paid invoice for the chandelier, open over the invoice list'],
  ['Everything about Rosa is on one timeline', 'The ad, the visits, the enquiry, the emails and the payment sit in one place, in order.', 'contact', 'Contact panel with a timeline of visits, forms, emails and payments'],
];
const DESKS: [string, string, string, string, string][] = [
  ['Leadership', 'leadership', 'What needs a decision today, then revenue, spending and sales by person.', 'Nothing is hidden from this desk.', 'Company overview with bills and time off waiting for approval'],
  ['Sales', 'sales', 'Their own customers, deals and tasks, starting with what is overdue.', 'Colleagues’ customers, pay, spending.', 'A salesperson’s day with tasks, new enquiries and pipeline'],
  ['HR', 'hr', 'The team, pay, and time off requests with a warning when dates overlap.', 'Customers, orders, spending.', 'Team list by department with time off requests'],
  ['Accounting', 'accounting', 'Money in and out, overdue invoices and bills to pay.', 'Deals, staff, pay. They can’t approve a bill they entered.', 'Money overview with unpaid invoices and bills'],
  ['Fulfilment', 'fulfilment', 'What to pack, ship and schedule, with one button for the next step.', 'Prices, emails, unpaid orders.', 'Dispatch board with orders from received to delivered'],
];

export function CaseStudy() {
  const [desk, setDesk] = useState(0);
  useEffect(() => { document.title = 'Lumenhaus, a case study'; scrollTo({ top: 0, behavior: 'instant' }); }, []);
  const [name, shot, sees, never, alt] = DESKS[desk];
  return (
    <div className="site case">
      <header className="top"><Link to="/" className="mark">Lumenhaus</Link><nav aria-label="Main"><Link to="/">Customer site</Link><Link to="/demo">CRM demo</Link><a href="https://github.com/legaspisrp-blip/lumenhaus">Code</a></nav></header>
      <main id="main">
        <section className="wrap case-top"><h1>A shop, a studio and the system that runs them</h1>
          <div><p className="lead">Lumenhaus is a made-up lighting studio with a real, working website and CRM. An enquiry or order on the site reaches the right person in the studio within seconds, along with the ad that started it.</p>
            <dl><div><dt>Kind</dt><dd>Concept project</dd></div><div><dt>Work</dt><dd>Product design, brand, front end, database</dd></div><div><dt>Built with</dt><dd>React, TypeScript, Supabase Postgres, GitHub Pages</dd></div></dl></div>
        </section>
        <figure className="case-film"><video src={`${import.meta.env.BASE_URL}case/walkthrough.mp4`} poster={img('video-cover')} controls playsInline preload="none" /><figcaption>The whole journey in under two minutes, with music.</figcaption></figure>

        <section className="wrap case-words"><h2>The problem</h2><div><p>A small business often keeps its website, leads, orders, staff and bills in separate tools. Nobody can say which ad led to a paying customer. Leads wait because no one saw them arrive. And when a shared tool does exist, everyone in it can see everything.</p><p>I wanted one system where a customer’s first click and the last invoice belong to the same story, and where each person opens it to find only their own work.</p></div></section>

        <section className="case-story"><div className="wrap"><h2>Follow one customer</h2></div>
          <ol>{STORY.map(([t, d, n, a]) => <li key={n}><div><h3>{t}</h3><p>{d}</p></div><Shot n={n} alt={a} /></li>)}</ol>
        </section>

        <section className="case-desks"><div className="wrap">
          <div className="scenes-head"><h2>Same company, five desks</h2><p>Each desk opens on its own first question. Choose one to see what it shows, and what it leaves out.</p></div>
          <div className="scenes" role="group" aria-label="Choose a desk">{DESKS.map(([t], i) => <button key={t} aria-pressed={i === desk} onClick={() => setDesk(i)}>{t}</button>)}</div>
          <img key={shot} src={img(shot)} alt={alt} width={2880} height={1800} />
          <dl aria-live="polite"><div><dt>{name} sees</dt><dd>{sees}</dd></div><div><dt>Never sees</dt><dd>{never}</dd></div></dl>
          <p>A sixth view is for an agency that looks after several clients. One login covers them all, and each client’s records stay separate.</p>
        </div></section>

        <section className="wrap case-words" id="tutorial"><h2>Learn it in two minutes</h2><div><p>A narrated tour for someone using the CRM for the first time: approving a bill, finding a customer, moving a deal, chasing an invoice and changing desks.</p><Tutorial /></div></section>

        <section className="wrap case-rules"><h2>Decisions I would defend</h2>
          <div><div><h3>Revenue means money received</h3><p>Winning a deal only raises an invoice. A single database function can mark an order as paid, and it refuses an amount that doesn’t match. If a payment provider sends the same confirmation twice, the second does nothing.</p></div>
            <pre tabIndex={0}><code>{`if o.status = 'paid' then return; end if;
if o.status = 'cancelled' then
  raise exception 'This order was cancelled.';
end if;
if o.total_cents <> p_amount_cents then
  raise exception 'Payment amount does not match the order.';
end if;`}</code></pre></div>
          <div><div><h3>Hiding a button is not security</h3><p>The menu changes for each desk, but the limits live in the database. It never sends pay to a sales login or prices to fulfilment. A new desk starts with no access until a function names it.</p></div>
            <pre tabIndex={0}><code>{`if not s.role = any (p_allowed)
   or not exists (select 1 from public.lh_workspaces w
     where w.id = p_ws and w.sandbox_id = s.sandbox_id
       and (s.role = 'agency' or w.id = s.workspace_id))
then raise exception 'no_access'; end if;`}</code></pre></div>
          <div><div><h3>Visitors can break anything</h3><p>Everyone who opens the demo gets a private copy of the company. They can delete contacts, approve bills and ship chandeliers without affecting anyone else. A copy is removed after three days without use.</p></div></div>
        </section>

        <section className="case-fix"><div className="wrap"><h2>What the first version got wrong</h2>
          <table><thead><tr><th>What went wrong</th><th>Why it happened</th><th>What changed</th></tr></thead><tbody>
            <tr><td>The screen went white between pages</td><td>The app cleared the screen while it waited for the next view</td><td>The next view is fetched first, then swapped in. A test watched 2,110 frames of the live CRM and found none blank</td></tr>
            <tr><td>Scrolling left a gap under the sidebar</td><td>Hidden text for screen readers stretched the page</td><td>The sidebar stays put and only the content moves</td></tr>
            <tr><td>Some orders had no status to set</td><td>Only lamps had delivery steps, not services</td><td>Services now go from “To schedule” to “Completed”</td></tr>
            <tr><td>The “how it works” steps felt generic</td><td>Four big numbers, no content of their own</td><td>One living room, drawn before, during and after</td></tr>
          </tbody></table></div></section>

        <section className="wrap case-words"><h2>How I know it works</h2><div><p>Nine automated checks run against the real database. They try to read another client’s records, set their own price, ship an order from the accounting desk and buy more lamps than there are on the shelf. While I was adding the new desks, one of them caught an access check that Postgres could skip. It was fixed before release.</p><p>Two scripted visits then use the live site the way people do, from an enquiry to a delivered order.</p></div></section>
        <section className="case-phone"><img src={img('phone')} alt="The shop, the installation page and the CRM on three phones" width={2880} height={1800} loading="lazy" /></section>
        <section className="wrap case-words"><h2>What is simulated, and what comes next</h2><div><p>Lumenhaus is not a real business. The people and figures are sample data, and payments, emails and the demo login are simulated. So there are no business results to report here.</p><p>For a real client, the next steps are real sign-in, a payment provider that calls the same payment function, and a small worker that sends the emails already waiting in the outbox.</p><div className="row"><Link className="btn" to="/demo">Open the CRM</Link><Link className="btn quiet" to="/">Visit the shop</Link></div></div></section>
      </main>
    </div>
  );
}
