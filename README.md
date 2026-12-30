# Lumenhaus

A sample business that shows a customer website and a CRM working as one system.

- **Lumenhaus** is the customer site: a fictional lighting studio with two services (lighting design, installation) and one product (the Halo Lamp).
- **Switchboard** is the CRM behind it: overview, contacts, pipeline, orders, automations, campaigns, and an agency view across clients.

Nothing is sold, charged or emailed. Payments and emails are simulated and labelled that way.

## See it in 81 seconds

[![Watch the walkthrough](portfolio/video-cover.png)](portfolio/lumenhaus-walkthrough.mp4)

| Customer site | CRM |
|---|---|
| ![Home page with a dimmable lamp](portfolio/screenshots/1-home.png) | ![CRM overview with revenue and funnel](portfolio/screenshots/3-crm-overview.png) |
| ![Halo Lamp product page](portfolio/screenshots/2-product.png) | ![Sales pipeline](portfolio/screenshots/4-pipeline.png) |

Read the [case study](portfolio/case-study.md). All people and figures are sample data.

## How it works

Every visitor gets a private copy of the sample data, opened by a random key kept in their browser. Copies idle for three days are deleted, and at most 150 exist at once.

| Rule | Where it is enforced |
|---|---|
| A client can only open their own workspace | `lh_i_auth`, called first by every CRM function |
| Tables can't be read or written directly | Row level security with no policies, all grants revoked |
| Revenue counts only after payment is confirmed | `lh_i_confirm_payment` and a check constraint on `lh_orders` |
| Prices come from the database, not the browser | `lh_checkout` |
| A won deal raises an invoice, which is not revenue until paid | `lh_save_deal` |

To take real payments, a provider's webhook (Stripe, PayMongo) would verify its signature and then call `lh_i_confirm_payment`. To send real email, a worker would read due rows from `lh_messages`. Real client logins would replace `lh_demo_login` with Supabase Auth.

## Layout

- `src/site` customer site, `src/crm` CRM, `src/lib` shared code
- `supabase/migrations` tables, functions, sample data. Everything is prefixed `lh_`
- `film` HyperFrames source for the homepage film
- `dev` local API stand-in, API tests, build helper

## Run it locally

Needs Node 22 and Postgres with a database called `lh` and roles `anon` and `authenticated`. Apply the files in `supabase/migrations` in order, then:

```bash
npm install
npm run dev:api
```

In a second terminal:

```bash
npm run dev
```

With both running, `npm run test:api` checks isolation, payments and the enquiry flow.

To re-render the film, from `film`:

```bash
node make.mjs && npx hyperframes render . -o ../public/film.mp4 --crf 21
```
