# Lumenhaus

**A shop, a studio and the system that runs them.**

- Case study with video: https://legaspisrp-blip.github.io/lumenhaus/case-study/
- CRM tutorial, narrated: https://legaspisrp-blip.github.io/lumenhaus/demo/
- Customer site: https://legaspisrp-blip.github.io/lumenhaus/
- Open the CRM: https://legaspisrp-blip.github.io/lumenhaus/demo/
- Code: https://github.com/legaspisrp-blip/lumenhaus

## Short version, for a portfolio card

Lumenhaus is a concept project: a made-up lighting studio with a working website and CRM. An enquiry or order on the site reaches the right person in the studio within seconds, along with the ad that started it. Leadership, sales, HR, accounting and fulfilment each open the system to their own work, and the database enforces what each one can see.

**Work:** product design, brand, front end, database. **Built with:** React, TypeScript, Supabase Postgres, GitHub Pages.

## The problem

A small business often keeps its website, leads, orders, staff and bills in separate tools. Nobody can say which ad led to a paying customer. Leads wait because no one saw them arrive. And when a shared tool does exist, everyone in it can see everything.

I wanted one system where a customer's first click and the last invoice belong to the same story, and where each person opens it to find only their own work.

## Follow one customer

**An ad brings Rosa to the design page.** The page opens on the same living room before and after, with a slider between them. Further down is a sample of the two pages a client receives.

![Design page with a before and after slider](screenshots/brochure.jpg)

**Her enquiry reaches the studio in seconds.** It creates a contact, a deal, a task and a welcome email. Moving the deal to Proposal schedules the follow-up.

![Sales pipeline](screenshots/pipeline.jpg)

**She also buys a chandelier.** The database sets the price, checks the stock and waits for payment.

![Corona Chandelier product page](screenshots/chandelier.jpg)

**The payment lands, and so does the invoice.** Only now does the order count as revenue. The invoice can be printed from the site or the CRM.

![A paid invoice in the CRM](screenshots/invoice.jpg)

## Same company, five desks

| Desk | Sees | Never sees |
|---|---|---|
| Leadership | Decisions waiting today, revenue, spending, sales by person | Nothing is hidden |
| Sales | Their own customers, deals and tasks | Colleagues' customers, pay, spending |
| HR | The team, pay, time off with overlap warnings | Customers, orders, spending |
| Accounting | Money in and out, overdue invoices, bills to pay | Deals, staff, pay. They can't approve a bill they entered |
| Fulfilment | What to pack, ship and schedule | Prices, emails, unpaid orders |

![Leadership overview](screenshots/leadership.jpg)

A sixth view is for an agency that looks after several clients from one login.

## Decisions I would defend

**Revenue means money received.** Winning a deal only raises an invoice. A single database function can mark an order as paid, and it refuses an amount that doesn't match.

```sql
if o.status = 'paid' then return; end if; -- providers retry webhooks; the second one is a no-op
if o.status = 'cancelled' then raise exception 'This order was cancelled.'; end if;
if o.total_cents <> p_amount_cents then raise exception 'Payment amount does not match the order.'; end if;
```

**Hiding a button is not security.** The menu changes for each desk, but the limits live in the database. It never sends pay to a sales login or prices to fulfilment, and a new desk starts with no access until a function names it.

**Visitors can break anything.** Everyone who opens the demo gets a private copy of the company, removed after three days without use.

## What the first version got wrong

| What went wrong | Why it happened | What changed |
|---|---|---|
| The screen went white between pages | The app cleared the screen while it waited for the next view | The next view is fetched first, then swapped in. A test watched 2,110 frames of the live CRM and found none blank |
| Scrolling left a gap under the sidebar | Hidden text for screen readers stretched the page | The sidebar stays put and only the content moves |
| Some orders had no status to set | Only lamps had delivery steps, not services | Services now go from "To schedule" to "Completed" |
| The "how it works" steps felt generic | Four big numbers, no content of their own | One living room, drawn before, during and after |

## How I know it works

Nine automated checks run against the real database. They try to read another client's records, set their own price, ship an order from the accounting desk and buy more lamps than there are on the shelf. While I was adding the new desks, one of them caught an access check that Postgres could skip. It was fixed before release.

## What is simulated, and what comes next

Lumenhaus is not a real business. The people and figures are sample data, and payments, emails and the demo login are simulated, so there are no business results to report.

For a real client, the next steps are real sign-in, a payment provider that calls the same payment function, and a small worker that sends the emails already waiting in the outbox.
