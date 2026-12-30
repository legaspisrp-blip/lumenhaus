# Lumenhaus

**A customer website and a CRM that work as one system.**

- Live site: https://legaspisrp-blip.github.io/lumenhaus/
- Open the CRM: https://legaspisrp-blip.github.io/lumenhaus/demo/
- Code: https://github.com/legaspisrp-blip/lumenhaus

## Short version, for a portfolio card

Lumenhaus is a concept project: a made-up lighting studio that sells two services and one lamp. I built its storefront and the CRM behind it, so an enquiry or order on the site shows up in the CRM within seconds, along with the campaign that brought the customer in.

## The problem

Small businesses often run their website, leads, orders and follow-up emails in separate tools. Nobody can easily say which campaign led to a paying customer, and leads wait because no one saw them arrive.

## What it does

- **Customer site:** customers can dim the lamp, try each finish, ask for a design visit, check out and track an order.
- **CRM:** contacts, a drag-and-drop pipeline, orders, automatic follow-ups and campaign links.
- **Reporting:** the path from visit to purchase, and paid revenue by channel.
- **Agency view:** one login covers every client, and each client's data stays separate.

## Decisions worth explaining

**Revenue means money received.** Winning a deal only raises an invoice. A single database function can mark an order as paid, and it refuses an amount that doesn't match the order.

```sql
if o.status = 'paid' then return; end if; -- providers retry webhooks; the second one is a no-op
if o.status = 'cancelled' then raise exception 'This order was cancelled.'; end if;
if o.total_cents <> p_amount_cents then raise exception 'Payment amount does not match the order.'; end if;
```

**Clients are separated in the database.** The browser can't read any table directly. Every request for a client's records goes through one access check.

```sql
if not exists (select 1 from public.lh_workspaces w where w.id = p_ws and w.sandbox_id = s.sandbox_id
               and (s.role = 'agency' or w.id = s.workspace_id)) then
  raise exception 'no_access' using errcode = 'P0001';
end if;
```

**Every visitor gets a private copy of the demo.** People can change anything without affecting anyone else, and a copy is deleted after three days without use.

## Built with

React, TypeScript, Vite, Supabase Postgres, GitHub Actions and GitHub Pages.

## What is simulated

Lumenhaus is not a real business. The people and sales figures are sample data, and payments, emails and the demo login are simulated.
