-- Lumenhaus demo: a wider range, a company behind it, and one view per desk.
-- lh_i_auth becomes the strict default (leadership and agency only). A desk reaches a
-- function only where that function names it through lh_i_role or lh_i_staff.

alter table public.lh_products add column stock int not null default 40 check (stock >= 0);

create table public.lh_people (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  name text not null, title text not null, department text not null, city text not null default '',
  started date not null, pay_cents int not null default 0 check (pay_cents >= 0),
  unique (id, workspace_id)
);
create index on public.lh_people (workspace_id);

create table public.lh_time_off (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  person_id uuid not null,
  kind text not null check (kind in ('Holiday', 'Sick', 'Family', 'Training')),
  from_day date not null, to_day date not null check (to_day >= from_day),
  note text not null default '',
  status text not null default 'requested' check (status in ('requested', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  foreign key (person_id, workspace_id) references public.lh_people (id, workspace_id) on delete cascade
);
create index on public.lh_time_off (workspace_id);
create index on public.lh_time_off (person_id, workspace_id);

create table public.lh_expenses (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.lh_workspaces on delete cascade,
  vendor text not null, category text not null, amount_cents int not null check (amount_cents > 0),
  day date not null default current_date,
  status text not null default 'to_approve' check (status in ('to_approve', 'approved', 'paid', 'declined')),
  created_at timestamptz not null default now()
);
create index on public.lh_expenses (workspace_id);

do $$ declare t text; begin
  foreach t in array array['lh_people', 'lh_time_off', 'lh_expenses'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

alter table public.lh_sessions drop constraint lh_sessions_role_check, drop constraint lh_sessions_check;
alter table public.lh_sessions
  add constraint lh_sessions_role_check check (role in ('owner', 'agency', 'staff', 'hr', 'accounting', 'fulfilment')),
  add constraint lh_sessions_check check ((role = 'agency') = (workspace_id is null));

-- ---------- access ----------

-- Returns the caller's role, only if the token may open this workspace and the role is allowed.
create function public.lh_i_role(p_token uuid, p_ws uuid, p_allowed text[]) returns text
language plpgsql security definer set search_path = '' as $$
declare s public.lh_sessions;
begin
  select * into s from public.lh_sessions where token = p_token;
  if s.token is null then raise exception 'session_expired' using errcode = 'P0001'; end if;
  if not s.role = any (p_allowed) or not exists (select 1 from public.lh_workspaces w where w.id = p_ws
      and w.sandbox_id = s.sandbox_id and (s.role = 'agency' or w.id = s.workspace_id)) then
    raise exception 'no_access' using errcode = 'P0001';
  end if;
  return s.role;
end $$;

create or replace function public.lh_i_auth(p_token uuid, p_ws uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lh_i_role(p_token, p_ws, array['owner', 'agency']);
end $$;

-- The sample salesperson. A real app would read this from the signed-in user.
create function public.lh_i_me() returns text language sql immutable set search_path = '' as $$ select 'Ines Moreau' $$;

-- Sales staff may work only with contacts they own.
create function public.lh_i_staff(p_token uuid, p_ws uuid, p_contact uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r text;
begin
  -- On its own line: inside a longer condition Postgres may skip it.
  r := public.lh_i_role(p_token, p_ws, array['owner', 'agency', 'staff']);
  if r = 'staff' and p_contact is not null
     and not exists (select 1 from public.lh_contacts where id = p_contact and workspace_id = p_ws and owner = public.lh_i_me()) then
    raise exception 'no_access' using errcode = 'P0001';
  end if;
end $$;

-- Small edits to functions from the earlier migrations. Each one fails loudly if its text is not found.
create function public.lh_i_patch(p_fn text, p_from text, p_to text) returns void
language plpgsql set search_path = '' as $$
declare d text;
begin
  select pg_catalog.pg_get_functiondef(p.oid) into strict d from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = p_fn;
  if position(p_from in d) = 0 then raise exception 'lh_i_patch: text not found in %', p_fn; end if;
  execute replace(d, p_from, p_to);
end $$;

do $$
declare a text := 'perform public.lh_i_auth(p_token, p_ws);';
begin
  perform public.lh_i_patch('lh_contact_detail', a, 'perform public.lh_i_staff(p_token, p_ws, p_contact);');
  perform public.lh_i_patch('lh_save_contact', a, 'perform public.lh_i_staff(p_token, p_ws, p_contact);');
  perform public.lh_i_patch('lh_add_note', a, 'perform public.lh_i_staff(p_token, p_ws, p_contact);');
  perform public.lh_i_patch('lh_save_task', a, 'perform public.lh_i_staff(p_token, p_ws, coalesce(
    (select t.contact_id from public.lh_tasks t where t.id = p_task and t.workspace_id = p_ws), (p->>''contact_id'')::uuid));');
  perform public.lh_i_patch('lh_save_deal', a, 'perform public.lh_i_staff(p_token, p_ws, coalesce(
    (select x.contact_id from public.lh_deals x where x.id = p_deal and x.workspace_id = p_ws), (p->>''contact_id'')::uuid));');
  perform public.lh_i_patch('lh_version', a, 'perform public.lh_i_role(p_token, p_ws, array[''owner'', ''agency'', ''staff'', ''hr'', ''accounting'', ''fulfilment'']);');
  perform public.lh_i_patch('lh_demo_login', 'p_role not in (''owner'', ''agency'')', 'p_role not in (''owner'', ''agency'', ''staff'', ''hr'', ''accounting'', ''fulfilment'')');
  perform public.lh_i_patch('lh_demo_login', 'case when p_role = ''owner'' then w end', 'case when p_role <> ''agency'' then w end');
  -- Stock: refuse what is not on the shelf, and take it off the shelf when payment is confirmed.
  perform public.lh_i_patch('lh_checkout', '-- Prices come from', 'if pr.stock < q then raise exception ''% is out of stock right now.'', pr.name; end if;
    -- Prices come from');
  perform public.lh_i_patch('lh_i_confirm_payment', 'if o.kind = ''product'' then perform', 'update public.lh_products x set stock = greatest(0, x.stock - i.q)
    from (select e->>''sku'' as sku, sum((e->>''qty'')::int)::int as q from jsonb_array_elements(o.items) e group by 1) i
    where x.workspace_id = o.workspace_id and x.kind = ''product'' and x.sku = i.sku;
  if o.kind = ''product'' then perform');
  -- Sample data: orders spread over the wider range, mostly the Halo.
  perform public.lh_i_patch('lh_i_seed_ws', 'prod public.lh_products;', 'prod public.lh_products; prods public.lh_products[];');
  perform public.lh_i_patch('lh_i_seed_ws', 'select * into prod from public.lh_products where workspace_id = p_ws and kind = ''product'' limit 1;',
    'select array_agg(x order by x.sku <> ''halo'', x.price_cents) into prods from public.lh_products x where workspace_id = p_ws and kind = ''product'';');
  perform public.lh_i_patch('lh_i_seed_ws', 'q := case when h % 6 = 0 then 2 else 1 end;',
    'prod := prods[1 + (array[0,0,0,0,0,0,1,2,2,3,4,5])[1 + h % 12] % array_length(prods, 1)];
      q := case when h % 6 = 0 then 2 else 1 end;');
  perform public.lh_i_patch('lh_i_seed', 'Your Halo is still in the cart', 'Your lamp is still in the cart');
  perform public.lh_i_patch('lh_i_seed', 'How is the Halo settling in?', 'How is the new light settling in?');
  perform public.lh_i_patch('lh_i_seed', 'perform public.lh_i_seed_ws(a, 160, 14, 1);',
    'perform public.lh_i_seed_range(a); perform public.lh_i_seed_ws(a, 160, 14, 1); perform public.lh_i_seed_company(a);');
end $$;
drop function public.lh_i_patch(text, text, text);

-- ---------- what each desk sees ----------

create or replace function public.lh_list_workspaces(p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.lh_sessions; r jsonb; f boolean;
begin
  select * into s from public.lh_sessions where token = p_token;
  if s.token is null then raise exception 'session_expired'; end if;
  f := s.role in ('owner', 'agency');
  select jsonb_agg(jsonb_build_object('id', w.id, 'slug', w.slug, 'name', w.name, 'industry', w.industry, 'accent', w.accent)
    || case when not f then '{}'::jsonb else jsonb_build_object(
    'plan', w.plan, 'monthly_fee_cents', case when s.role = 'agency' then w.monthly_fee_cents end,
    'leads_30', (select count(*) from public.lh_contacts c where c.workspace_id = w.id and c.created_at > now() - interval '30 days'),
    'open_deals', (select count(*) from public.lh_deals d where d.workspace_id = w.id and d.stage not in ('won', 'lost')),
    'open_value_cents', (select coalesce(sum(value_cents), 0) from public.lh_deals d where d.workspace_id = w.id and d.stage not in ('won', 'lost')),
    'overdue', (select count(*) from public.lh_tasks t where t.workspace_id = w.id and not t.done and t.due_at < now()),
    'revenue_30_cents', (select coalesce(sum(total_cents), 0) from public.lh_orders o where o.workspace_id = w.id and o.paid_at > now() - interval '30 days')) end
  order by w.created_at, w.name) into r
  from public.lh_workspaces w where w.sandbox_id = s.sandbox_id and (s.role = 'agency' or w.id = s.workspace_id);
  return r;
end $$;

create or replace function public.lh_snapshot(p_token uuid, p_ws uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r text := public.lh_i_role(p_token, p_ws, array['owner', 'agency', 'staff', 'hr', 'accounting', 'fulfilment']);
  f boolean := r in ('owner', 'agency'); me text := public.lh_i_me(); mine uuid[]; self uuid;
begin
  update public.lh_sandboxes set last_seen_at = now() where id = (select sandbox_id from public.lh_workspaces where id = p_ws);
  -- The contacts this desk works with: all, my own, or only people with an order.
  select coalesce(array_agg(c.id), '{}') into mine from public.lh_contacts c where c.workspace_id = p_ws and (f or (r = 'staff' and c.owner = me)
    or (r in ('accounting', 'fulfilment') and exists (select 1 from public.lh_orders o where o.contact_id = c.id and (r = 'accounting' or o.status = 'paid'))));
  select id into self from public.lh_people where workspace_id = p_ws and name = me;
  return jsonb_build_object(
    'version', (select version from public.lh_workspaces where id = p_ws),
    'products', case when r = 'hr' then '[]' else (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by kind, price_cents), '[]') from public.lh_products x where workspace_id = p_ws) end,
    'contacts', (select coalesce(jsonb_agg(case when f or r = 'staff' then to_jsonb(x) - 'workspace_id'
        else jsonb_build_object('id', x.id, 'name', x.name, 'email', case when r = 'accounting' then x.email else '' end, 'city', x.city, 'tags', '[]'::jsonb) end
      order by created_at desc), '[]') from public.lh_contacts x where id = any (mine)),
    'deals', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by stage_changed_at desc), '[]') from public.lh_deals x where contact_id = any (mine) and (f or r = 'staff')),
    'orders', (select coalesce(jsonb_agg(case when r = 'fulfilment' then (to_jsonb(x) - 'workspace_id' - 'total_cents' - 'payment_ref')
          || jsonb_build_object('items', (select jsonb_agg(e - 'price_cents') from jsonb_array_elements(x.items) e)) else to_jsonb(x) - 'workspace_id' end
      order by number desc), '[]') from public.lh_orders x where contact_id = any (mine) and (r <> 'fulfilment' or status = 'paid')),
    'automations', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by position), '[]') from public.lh_automations x where workspace_id = p_ws and f),
    'messages', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' - 'body' order by send_at desc), '[]')
      from (select * from public.lh_messages where workspace_id = p_ws and f order by send_at desc limit 200) x),
    'tasks', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by due_at), '[]') from public.lh_tasks x where contact_id = any (mine) and (f or r = 'staff')),
    'recent', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by created_at desc), '[]')
      from (select * from public.lh_activities where workspace_id = p_ws and contact_id = any (mine) and (f or r = 'staff') order by created_at desc limit 12) x),
    'traffic', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by day), '[]') from public.lh_traffic x where workspace_id = p_ws and f),
    -- Pay is for HR and leadership only. Everyone else gets a plain directory.
    'people', case when r in ('agency', 'accounting') then '[]' else (select coalesce(jsonb_agg(case when r in ('owner', 'hr') then to_jsonb(x) - 'workspace_id'
        else to_jsonb(x) - 'workspace_id' - 'pay_cents' end order by department, started), '[]') from public.lh_people x where workspace_id = p_ws) end,
    'time_off', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by from_day), '[]') from public.lh_time_off x
      where workspace_id = p_ws and (r in ('owner', 'hr') or (r = 'staff' and person_id = self))),
    'expenses', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by day desc, vendor), '[]') from public.lh_expenses x where workspace_id = p_ws and r in ('owner', 'accounting'))
  );
end $$;

-- ---------- what each desk can do ----------

create or replace function public.lh_update_order(p_token uuid, p_ws uuid, p_order uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.lh_orders; step text := p->>'fulfilment'; pay boolean := coalesce((p->>'simulate_payment')::boolean, false);
begin
  -- Fulfilment moves orders. Accounting takes payment. Neither can do the other's job.
  perform public.lh_i_role(p_token, p_ws, case when step is not null and pay then array['owner', 'agency']
    when pay then array['owner', 'agency', 'accounting'] else array['owner', 'agency', 'fulfilment'] end);
  select * into o from public.lh_orders where id = p_order and workspace_id = p_ws for update;
  if o.id is null then raise exception 'Order not found.'; end if;
  if step is not null then
    if o.status <> 'paid' then raise exception 'Only paid orders can move forward.'; end if;
    update public.lh_orders set fulfilment = step where id = o.id;
    perform public.lh_i_log(p_ws, o.contact_id, 'order', case o.kind when 'service' then 'Job #' else 'Order #' end || o.number || ' marked '
      || case when o.kind = 'service' then case step when 'received' then 'to schedule' when 'preparing' then 'scheduled' when 'shipped' then 'in progress' else 'completed' end else step end);
  end if;
  if pay then perform public.lh_i_confirm_payment(o.id, o.total_cents, 'sim_' || substr(md5(o.id::text), 1, 12)); end if;
  perform public.lh_i_bump(p_ws);
end $$;

create function public.lh_send_reminder(p_token uuid, p_ws uuid, p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.lh_orders; n text;
begin
  perform public.lh_i_role(p_token, p_ws, array['owner', 'agency', 'accounting']);
  select * into o from public.lh_orders where id = p_order and workspace_id = p_ws;
  if o.status is distinct from 'pending' then raise exception 'Only unpaid invoices need a reminder.'; end if;
  if exists (select 1 from public.lh_messages where order_id = o.id and subject like 'Invoice #%' and created_at > now() - interval '1 day') then
    raise exception 'A reminder already went out today.'; end if;
  select split_part(name, ' ', 1) into n from public.lh_contacts where id = o.contact_id;
  insert into public.lh_messages (workspace_id, contact_id, order_id, subject, body) values (p_ws, o.contact_id, o.id, 'Invoice #' || o.number || ' is waiting',
    E'Hello ' || n || E',\n\nA short reminder that invoice #' || o.number || ' for ' || to_char(o.total_cents / 100.0, 'FM$999,999,990.00') || E' has not been paid yet. If it is already on its way, please ignore this.\n\nLumenhaus');
  perform public.lh_i_log(p_ws, o.contact_id, 'email', 'Automation: Invoice reminder', 'Email added to the outbox');
  perform public.lh_i_bump(p_ws);
end $$;

create function public.lh_save_stock(p_token uuid, p_ws uuid, p_product uuid, p_stock int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lh_i_role(p_token, p_ws, array['owner', 'agency', 'fulfilment']);
  if p_stock is null or p_stock not between 0 and 9999 then raise exception 'Enter a stock count from 0 to 9,999.'; end if;
  update public.lh_products set stock = p_stock where id = p_product and workspace_id = p_ws and kind = 'product';
  perform public.lh_i_bump(p_ws);
end $$;

create function public.lh_save_person(p_token uuid, p_ws uuid, p_person uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare n text := public.lh_i_clean(p->>'name', 80); pay int := (p->>'pay_cents')::int;
begin
  perform public.lh_i_role(p_token, p_ws, array['owner', 'hr']);
  if n = '' or public.lh_i_clean(p->>'title', 80) = '' or public.lh_i_clean(p->>'department', 40) = '' then raise exception 'Enter a name, a job title and a department.'; end if;
  if pay is null or pay not between 0 and 100000000 then raise exception 'Enter yearly pay between $0 and $1,000,000.'; end if;
  if p_person is null then
    if (select count(*) from public.lh_people where workspace_id = p_ws) >= 60 then raise exception 'This demo is full. Reset it to add more.'; end if;
    insert into public.lh_people (workspace_id, name, title, department, city, started, pay_cents)
    values (p_ws, n, public.lh_i_clean(p->>'title', 80), public.lh_i_clean(p->>'department', 40), public.lh_i_clean(p->>'city', 80), coalesce((p->>'started')::date, current_date), pay);
  else
    -- Names stay as they are, because contacts and deals are assigned by name.
    update public.lh_people set title = public.lh_i_clean(p->>'title', 80), department = public.lh_i_clean(p->>'department', 40),
      city = public.lh_i_clean(p->>'city', 80), pay_cents = pay where id = p_person and workspace_id = p_ws;
  end if;
  perform public.lh_i_bump(p_ws);
end $$;

create function public.lh_save_time_off(p_token uuid, p_ws uuid, p_request uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare r text; who uuid := (p->>'person_id')::uuid; a date := (p->>'from_day')::date; b date := (p->>'to_day')::date;
begin
  if p_request is not null then
    perform public.lh_i_role(p_token, p_ws, array['owner', 'hr']);
    if p->>'status' is null or p->>'status' not in ('approved', 'declined') then raise exception 'Approve or decline the request.'; end if;
    update public.lh_time_off set status = p->>'status' where id = p_request and workspace_id = p_ws;
  else
    r := public.lh_i_role(p_token, p_ws, array['owner', 'hr', 'staff']);
    if r = 'staff' then select id into who from public.lh_people where workspace_id = p_ws and name = public.lh_i_me(); end if;
    if a is null or b is null or b < a or b - a > 60 or a < current_date - 30 then raise exception 'Choose a first and last day, up to 60 days apart.'; end if;
    if (select count(*) from public.lh_time_off where workspace_id = p_ws) >= 200 then raise exception 'This demo is full. Reset it to add more.'; end if;
    insert into public.lh_time_off (workspace_id, person_id, kind, from_day, to_day, note)
    values (p_ws, who, coalesce(p->>'kind', 'Holiday'), a, b, public.lh_i_clean(p->>'note', 200));
  end if;
  perform public.lh_i_bump(p_ws);
end $$;

-- Accounting enters a bill, leadership approves it, and only then can it be paid.
create function public.lh_save_expense(p_token uuid, p_ws uuid, p_expense uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.lh_expenses; st text := p->>'status'; amt int := (p->>'amount_cents')::int;
begin
  if p_expense is null then
    perform public.lh_i_role(p_token, p_ws, array['owner', 'accounting']);
    if public.lh_i_clean(p->>'vendor', 80) = '' or amt is null or amt not between 1 and 100000000 then raise exception 'Enter who it is for and an amount.'; end if;
    if (select count(*) from public.lh_expenses where workspace_id = p_ws) >= 300 then raise exception 'This demo is full. Reset it to add more.'; end if;
    insert into public.lh_expenses (workspace_id, vendor, category, amount_cents, day)
    values (p_ws, public.lh_i_clean(p->>'vendor', 80), coalesce(nullif(public.lh_i_clean(p->>'category', 40), ''), 'Other'), amt, coalesce((p->>'day')::date, current_date));
  else
    perform public.lh_i_role(p_token, p_ws, case when st = 'paid' then array['owner', 'accounting'] else array['owner'] end);
    select * into e from public.lh_expenses where id = p_expense and workspace_id = p_ws for update;
    if e.id is null then raise exception 'Expense not found.'; end if;
    if st is null or not ((st in ('approved', 'declined') and e.status = 'to_approve') or (st = 'paid' and e.status = 'approved')) then
      raise exception 'Leadership approves an expense before it is paid.'; end if;
    update public.lh_expenses set status = st where id = e.id;
  end if;
  perform public.lh_i_bump(p_ws);
end $$;

-- ---------- sample data ----------

create function public.lh_i_seed_range(p_ws uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.lh_products (workspace_id, sku, name, kind, price_cents, options, stock) values
    (p_ws, 'pebble', 'Pebble Portable Lamp', 'product', 14500, array['Brass', 'Graphite', 'Chalk'], 64),
    (p_ws, 'dune', 'Dune Wall Light', 'product', 24000, array['Brass', 'Graphite', 'Chalk'], 31),
    (p_ws, 'drop', 'Drop Pendant', 'product', 32000, array['Brass', 'Graphite', 'Chalk'], 22),
    (p_ws, 'arc', 'Arc Floor Lamp', 'product', 62000, array['Brass', 'Graphite', 'Chalk'], 9),
    (p_ws, 'corona', 'Corona Chandelier', 'product', 148000, array['Brass', 'Graphite', 'Chalk'], 4)
  on conflict (workspace_id, sku) do nothing;
$$;

create function public.lh_i_seed_company(p_ws uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.lh_people (workspace_id, name, title, department, city, started, pay_cents)
  select p_ws, n, t, d, c, current_date - days, pay * 100 from (values
    ('Elise Varga', 'Founder and design director', 'Leadership', 'Portland', 3290, 148000),
    ('Tomas Reiter', 'Operations director', 'Leadership', 'Portland', 2480, 126000),
    ('Ines Moreau', 'Senior lighting designer', 'Studio and sales', 'Portland', 2105, 92000),
    ('Daniel Okoro', 'Project lead, installations', 'Studio and sales', 'Seattle', 1540, 88000),
    ('Mei Lin Foss', 'Lighting designer', 'Studio and sales', 'Portland', 410, 71000),
    ('Sena Park', 'Workshop and dispatch lead', 'Workshop', 'Portland', 1290, 74000),
    ('Rory Blake', 'Lamp maker', 'Workshop', 'Portland', 930, 63000),
    ('Anouk Visser', 'Lamp maker', 'Workshop', 'Portland', 52, 59000),
    ('Marta Quill', 'People manager', 'Office', 'Portland', 1115, 79000),
    ('Jon Adeyemi', 'Accountant', 'Office', 'Seattle', 1660, 84000)) v(n, t, d, c, days, pay);
  insert into public.lh_time_off (workspace_id, person_id, kind, from_day, to_day, note, status)
  select p_ws, x.id, k, current_date + a, current_date + b, note, st from (values
    ('Rory Blake', 'Holiday', -2, 3, 'Family visit', 'approved'), ('Mei Lin Foss', 'Training', 6, 8, 'Colour rendering course', 'approved'),
    ('Ines Moreau', 'Holiday', 19, 26, 'Two weeks after the hotel project', 'requested'), ('Anouk Visser', 'Family', 4, 5, '', 'requested'),
    ('Daniel Okoro', 'Holiday', 33, 40, '', 'approved'), ('Jon Adeyemi', 'Sick', -12, -11, '', 'approved')) v(n, k, a, b, note, st)
    join public.lh_people x on x.workspace_id = p_ws and x.name = v.n;
  insert into public.lh_expenses (workspace_id, vendor, category, amount_cents, day, status)
  select p_ws, v, c, amt * 100, current_date - d, st from (values
    ('Northlight Glass', 'Materials', 3860, 82, 'paid'), ('Harbor Brassworks', 'Materials', 5240, 71, 'paid'), ('Alder Street Studio', 'Rent', 3900, 63, 'paid'),
    ('Meta Ads', 'Marketing', 1450, 58, 'paid'), ('Harbor Brassworks', 'Materials', 4710, 44, 'paid'), ('Alder Street Studio', 'Rent', 3900, 33, 'paid'),
    ('Google Ads', 'Marketing', 980, 29, 'paid'), ('Meta Ads', 'Marketing', 1620, 27, 'paid'), ('Northlight Glass', 'Materials', 4125, 21, 'paid'),
    ('Parcelway', 'Delivery', 1186, 15, 'paid'), ('Certified Electric Co.', 'Contractors', 5400, 11, 'approved'), ('Alder Street Studio', 'Rent', 3900, 3, 'approved'),
    ('Harbor Brassworks', 'Materials', 6380, 2, 'to_approve'), ('Lantern Trade Fair', 'Marketing', 2750, 1, 'to_approve')) x(v, c, amt, d, st);
  -- Paid service work moves along like any other order.
  update public.lh_orders set fulfilment = case when paid_at < now() - interval '22 days' then 'delivered' when paid_at < now() - interval '18 days' then 'shipped'
    when paid_at < now() - interval '15 days' then 'preparing' else 'received' end
    where workspace_id = p_ws and kind = 'service' and status = 'paid' and fulfilment = 'received';
end $$;

-- Copies opened before this change get the new range and company too.
do $$ declare w uuid; begin
  for w in select id from public.lh_workspaces where slug = 'lumenhaus' loop
    perform public.lh_i_seed_range(w); perform public.lh_i_seed_company(w); perform public.lh_i_bump(w);
  end loop;
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'lh\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname not like 'lh\_i\_%' then execute format('grant execute on function %s to anon, authenticated', f.sig); end if;
  end loop;
end $$;
