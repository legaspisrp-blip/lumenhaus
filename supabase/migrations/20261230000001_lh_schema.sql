-- Lumenhaus demo: tables. Everything is prefixed lh_ because the database is shared
-- with other apps. RLS is on with no policies and no grants: the browser can never read
-- or write a table directly, only call the lh_ functions in the next migration.

create table public.lh_sandboxes (
  id bigint generated always as identity primary key,
  key uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table public.lh_workspaces (
  id uuid primary key default gen_random_uuid(),
  sandbox_id bigint not null references public.lh_sandboxes on delete cascade,
  slug text not null,
  name text not null,
  industry text not null,
  plan text not null,
  monthly_fee_cents int not null,
  accent text not null,
  version bigint not null default 1,
  next_order_number int not null default 1001,
  created_at timestamptz not null default now(),
  unique (sandbox_id, slug)
);

create table public.lh_sessions (
  token uuid primary key default gen_random_uuid(),
  sandbox_id bigint not null references public.lh_sandboxes on delete cascade,
  role text not null check (role in ('owner', 'agency')),
  -- An owner session is tied to one workspace; an agency session has none and sees all
  -- the workspaces in its sandbox.
  workspace_id uuid references public.lh_workspaces on delete cascade,
  created_at timestamptz not null default now(),
  check ((role = 'owner') = (workspace_id is not null))
);
create index on public.lh_sessions (sandbox_id);
create index on public.lh_sessions (workspace_id);

create table public.lh_products (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  sku text not null,
  name text not null,
  kind text not null check (kind in ('product', 'service')),
  price_cents int not null check (price_cents >= 0),
  options text[] not null default '{}',
  unique (workspace_id, sku)
);

create table public.lh_contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  name text not null,
  email text not null,
  phone text not null default '',
  city text not null default '',
  status text not null default 'lead' check (status in ('lead', 'customer')),
  owner text not null default '',
  tags text[] not null default '{}',
  source text not null default 'direct',
  medium text not null default '',
  campaign text not null default '',
  visitor_id text,
  created_at timestamptz not null default now(),
  unique (id, workspace_id)
);
create unique index lh_contacts_email on public.lh_contacts (workspace_id, lower(email));

-- Child rows carry workspace_id and reference (contact_id, workspace_id) together, so a
-- row can never point at a contact in another client's workspace.
create table public.lh_deals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  contact_id uuid not null,
  title text not null,
  service_sku text not null,
  value_cents int not null check (value_cents >= 0),
  stage text not null default 'new'
    check (stage in ('new', 'contacted', 'qualified', 'proposal', 'won', 'lost')),
  lost_reason text not null default '',
  created_at timestamptz not null default now(),
  stage_changed_at timestamptz not null default now(),
  foreign key (contact_id, workspace_id) references public.lh_contacts (id, workspace_id) on delete cascade
);
create index on public.lh_deals (workspace_id);
create index on public.lh_deals (contact_id, workspace_id);

create table public.lh_orders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  contact_id uuid not null,
  deal_id uuid references public.lh_deals on delete set null,
  number int not null,
  kind text not null check (kind in ('product', 'service')),
  items jsonb not null,
  total_cents int not null check (total_cents >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'declined', 'cancelled')),
  fulfilment text not null default 'received'
    check (fulfilment in ('received', 'preparing', 'shipped', 'delivered')),
  payment_ref text,
  source text not null default 'direct',
  campaign text not null default '',
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  -- Revenue exists only once a payment is confirmed.
  check ((status = 'paid') = (paid_at is not null and payment_ref is not null)),
  unique (workspace_id, number),
  foreign key (contact_id, workspace_id) references public.lh_contacts (id, workspace_id) on delete cascade
);
create index on public.lh_orders (contact_id, workspace_id);
create unique index lh_orders_live_invoice on public.lh_orders (deal_id) where status <> 'cancelled';

create table public.lh_activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  contact_id uuid not null,
  kind text not null,
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now(),
  foreign key (contact_id, workspace_id) references public.lh_contacts (id, workspace_id) on delete cascade
);
create index on public.lh_activities (workspace_id, created_at desc);
create index on public.lh_activities (contact_id, workspace_id);

create table public.lh_automations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  name text not null,
  trigger text not null check (trigger in ('lead_created', 'proposal_sent', 'checkout_started', 'order_paid')),
  delay_minutes int not null default 0 check (delay_minutes between 0 and 43200),
  subject text not null,
  body text not null,
  enabled boolean not null default true,
  position int not null default 0
);
create index on public.lh_automations (workspace_id);

-- The outbox. Nothing here is really emailed. A 'queued' message counts as sent once
-- send_at has passed; cancelled ones (checkout completed in time) never go.
create table public.lh_messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  contact_id uuid not null,
  automation_id uuid references public.lh_automations on delete set null,
  order_id uuid references public.lh_orders on delete cascade,
  subject text not null,
  body text not null,
  status text not null default 'queued' check (status in ('queued', 'cancelled')),
  send_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (contact_id, workspace_id) references public.lh_contacts (id, workspace_id) on delete cascade
);
create index on public.lh_messages (workspace_id, send_at desc);
create index on public.lh_messages (contact_id, workspace_id);
create index on public.lh_messages (automation_id);
create index on public.lh_messages (order_id);

create table public.lh_tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  contact_id uuid not null,
  title text not null,
  due_at timestamptz not null,
  done boolean not null default false,
  foreign key (contact_id, workspace_id) references public.lh_contacts (id, workspace_id) on delete cascade
);
create index on public.lh_tasks (workspace_id);
create index on public.lh_tasks (contact_id, workspace_id);

-- Visitors are counted, not stored as people: a visitor only becomes a contact by
-- submitting a form or starting checkout.
create table public.lh_traffic (
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  day date not null,
  source text not null,
  campaign text not null default '',
  visitors int not null default 0,
  product_views int not null default 0,
  carts int not null default 0,
  checkouts int not null default 0,
  primary key (workspace_id, day, source, campaign)
);

create table public.lh_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  contact_id uuid references public.lh_contacts on delete cascade,
  visitor_id text not null,
  type text not null check (type in ('page_view', 'product_view', 'add_to_cart', 'form_submit', 'checkout_started', 'purchase')),
  page text not null default '',
  ref text not null default '',
  source text not null default 'direct',
  medium text not null default '',
  campaign text not null default '',
  created_at timestamptz not null default now()
);
create index on public.lh_events (workspace_id, visitor_id);
create index on public.lh_events (contact_id);

do $$
declare t text;
begin
  foreach t in array array['lh_sandboxes','lh_workspaces','lh_sessions','lh_products','lh_contacts','lh_deals',
    'lh_orders','lh_activities','lh_automations','lh_messages','lh_tasks','lh_traffic','lh_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
