# Lumenhaus

A sample business that shows a customer website and a CRM working as one system.

- **Lumenhaus** is the customer site: a fictional lighting studio with six lights, two services, a journal and an about page.
- **Switchboard** is the CRM behind it, with a view for each desk: leadership, sales, HR, accounting, fulfilment, and an agency that runs several clients.

Nothing is sold, charged or emailed. Payments and emails are simulated and labelled that way.

## Watch the walkthrough

[![Watch the walkthrough](portfolio/video-cover.jpg)](portfolio/lumenhaus-walkthrough.mp4)

New to the CRM? Watch the [two-minute narrated tutorial](portfolio/tutorial.mp4), with [captions](portfolio/tutorial.vtt).

| Customer site | CRM |
|---|---|
| ![Six lights on one wall](portfolio/screenshots/shop.jpg) | ![Leadership overview](portfolio/screenshots/leadership.jpg) |
| ![Lighting design brochure](portfolio/screenshots/brochure.jpg) | ![Dispatch board](portfolio/screenshots/fulfilment.jpg) |

Read the [case study](https://legaspisrp-blip.github.io/lumenhaus/case-study/), also as [text](portfolio/case-study.md). All people and figures are sample data. The narration was made with [Kokoro](https://github.com/k2-fsa/sherpa-onnx), an open-source synthetic voice (Apache 2.0). The music and sounds were made for this project.

## How it works

Every visitor gets a private copy of the sample data, opened by a random key kept in their browser. Copies idle for three days are deleted, and at most 150 exist at once.

| Rule | Where it is enforced |
|---|---|
| A client can only open their own workspace, and a desk only its own work | `lh_i_role`, called first by every CRM function. `lh_i_auth` allows leadership and the agency only, so a desk is locked out unless a function names it |
| Sales staff reach only their own contacts | `lh_i_staff` |
| Leadership approves a bill before it can be paid | `lh_save_expense` |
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

With both running, `npm run test:api` checks isolation, desk limits, stock, payments and the enquiry flow.

To re-render the film, from `film`:

```bash
node make.mjs && npx hyperframes render . -o ../public/film.mp4 --crf 21
```
