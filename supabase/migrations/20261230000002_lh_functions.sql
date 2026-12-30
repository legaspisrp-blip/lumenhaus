-- Lumenhaus demo: the API. Functions run as the owner, so each one starts by resolving
-- the caller's key or token. Internal helpers have execute revoked at the end.

-- ---------- internal helpers ----------

create function public.lh_i_site_ws(p_key uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare w uuid;
begin
  select ws.id into w from public.lh_workspaces ws
    join public.lh_sandboxes s on s.id = ws.sandbox_id
    where s.key = p_key and ws.slug = 'lumenhaus';
  if w is null then raise exception 'sandbox_expired' using errcode = 'P0001'; end if;
  return w;
end $$;

-- The single choke point for CRM access: returns quietly only if this token may use this workspace.
create function public.lh_i_auth(p_token uuid, p_ws uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.lh_sessions;
begin
  select * into s from public.lh_sessions where token = p_token;
  if s.token is null then raise exception 'session_expired' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.lh_workspaces w where w.id = p_ws and w.sandbox_id = s.sandbox_id
                 and (s.role = 'agency' or w.id = s.workspace_id)) then
    raise exception 'no_access' using errcode = 'P0001';
  end if;
end $$;

create function public.lh_i_bump(p_ws uuid) returns void
language sql security definer set search_path = '' as $$
  update public.lh_workspaces set version = version + 1 where id = p_ws;
$$;

create function public.lh_i_log(p_ws uuid, p_contact uuid, p_kind text, p_title text, p_body text default '')
returns void language sql security definer set search_path = '' as $$
  insert into public.lh_activities (workspace_id, contact_id, kind, title, body)
  values (p_ws, p_contact, p_kind, p_title, coalesce(p_body, ''));
$$;

create function public.lh_i_automate(p_ws uuid, p_contact uuid, p_trigger text, p_order uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare a public.lh_automations; c public.lh_contacts; n text; ord text;
begin
  select * into c from public.lh_contacts where id = p_contact and workspace_id = p_ws;
  n := split_part(c.name, ' ', 1);
  select '#' || number into ord from public.lh_orders where id = p_order;
  for a in select * from public.lh_automations where workspace_id = p_ws and trigger = p_trigger and enabled order by position loop
    insert into public.lh_messages (workspace_id, contact_id, automation_id, order_id, subject, body, send_at)
    values (p_ws, p_contact, a.id, p_order,
      replace(replace(a.subject, '{{first_name}}', n), '{{order}}', coalesce(ord, 'your order')),
      replace(replace(a.body, '{{first_name}}', n), '{{order}}', coalesce(ord, 'your order')),
      now() + make_interval(mins => a.delay_minutes));
    perform public.lh_i_log(p_ws, p_contact, 'email', 'Automation: ' || a.name,
      case when a.delay_minutes = 0 then 'Email added to the outbox' else 'Email scheduled' end);
  end loop;
end $$;

create function public.lh_i_clean(p text, p_max int) returns text
language sql immutable set search_path = '' as $$ select left(btrim(coalesce(p, '')), p_max) $$;

create function public.lh_i_contact(p_ws uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_email text := public.lh_i_clean(p->>'email', 160); v_name text := public.lh_i_clean(p->>'name', 80); c uuid;
begin
  if v_name = '' then raise exception 'Enter a name.'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address.'; end if;
  select id into c from public.lh_contacts where workspace_id = p_ws and lower(email) = lower(v_email);
  if c is not null then
    -- First-touch source is kept; only fill in what was missing.
    update public.lh_contacts set
      phone = coalesce(nullif(phone, ''), public.lh_i_clean(p->>'phone', 40)),
      city = coalesce(nullif(city, ''), public.lh_i_clean(p->>'city', 80)),
      visitor_id = coalesce(visitor_id, nullif(public.lh_i_clean(p->>'visitor_id', 60), ''))
      where id = c;
  else
    insert into public.lh_contacts (workspace_id, name, email, phone, city, owner, source, medium, campaign, visitor_id)
    values (p_ws, v_name, v_email, public.lh_i_clean(p->>'phone', 40), public.lh_i_clean(p->>'city', 80), 'Ines Moreau',
      coalesce(nullif(lower(public.lh_i_clean(p->>'source', 40)), ''), 'direct'), lower(public.lh_i_clean(p->>'medium', 40)),
      lower(public.lh_i_clean(p->>'campaign', 60)), nullif(public.lh_i_clean(p->>'visitor_id', 60), ''))
    returning id into c;
  end if;
  update public.lh_events set contact_id = c
    where workspace_id = p_ws and contact_id is null and visitor_id = p->>'visitor_id';
  return c;
end $$;

create function public.lh_i_count(p_ws uuid, p_source text, p_campaign text, p_col text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.lh_traffic (workspace_id, day, source, campaign, visitors, product_views, carts, checkouts)
  values (p_ws, current_date, p_source, p_campaign, (p_col = 'visitors')::int, (p_col = 'product_views')::int,
          (p_col = 'carts')::int, (p_col = 'checkouts')::int)
  on conflict (workspace_id, day, source, campaign) do update set
    visitors = lh_traffic.visitors + excluded.visitors, product_views = lh_traffic.product_views + excluded.product_views,
    carts = lh_traffic.carts + excluded.carts, checkouts = lh_traffic.checkouts + excluded.checkouts;
end $$;

-- Records one event and counts it once per visitor, so the funnel is people, not clicks.
create function public.lh_i_event(p_ws uuid, p jsonb, p_type text, p_contact uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v text := coalesce(nullif(public.lh_i_clean(p->>'visitor_id', 60), ''), 'unknown');
  src text := coalesce(nullif(lower(public.lh_i_clean(p->>'source', 40)), ''), 'direct');
  camp text := lower(public.lh_i_clean(p->>'campaign', 60));
  col text := case p_type when 'page_view' then 'visitors' when 'product_view' then 'product_views'
                          when 'add_to_cart' then 'carts' when 'checkout_started' then 'checkouts' end;
begin
  if (select count(*) from public.lh_events where workspace_id = p_ws) > 2000 then return; end if;
  if col is not null and not exists (select 1 from public.lh_events where workspace_id = p_ws and visitor_id = v
      and type = p_type and source = src and campaign = camp and created_at::date = current_date) then
    perform public.lh_i_count(p_ws, src, camp, col);
  end if;
  insert into public.lh_events (workspace_id, contact_id, visitor_id, type, page, ref, source, medium, campaign)
  values (p_ws, coalesce(p_contact, (select id from public.lh_contacts where workspace_id = p_ws and visitor_id = v limit 1)),
    v, p_type, public.lh_i_clean(p->>'page', 200), public.lh_i_clean(p->>'ref', 80), src, lower(public.lh_i_clean(p->>'medium', 40)), camp);
end $$;

-- The only code path that can mark an order paid. It stands in for a payment provider's
-- verified webhook: a real one would check the provider's signature, then call this.
create function public.lh_i_confirm_payment(p_order uuid, p_amount_cents int, p_ref text) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.lh_orders;
begin
  select * into o from public.lh_orders where id = p_order for update;
  if o.id is null then raise exception 'Order not found.'; end if;
  if o.status = 'paid' then return; end if; -- providers retry webhooks; the second one is a no-op
  if o.status = 'cancelled' then raise exception 'This order was cancelled.'; end if;
  if o.total_cents <> p_amount_cents then raise exception 'Payment amount does not match the order.'; end if;
  update public.lh_orders set status = 'paid', paid_at = now(), payment_ref = p_ref where id = o.id;
  update public.lh_contacts set status = 'customer' where id = o.contact_id;
  update public.lh_messages set status = 'cancelled' where order_id = o.id and send_at > now() and status = 'queued'
    and automation_id in (select id from public.lh_automations where workspace_id = o.workspace_id and trigger = 'checkout_started');
  perform public.lh_i_log(o.workspace_id, o.contact_id, 'payment', 'Payment confirmed for order #' || o.number,
    to_char(o.total_cents / 100.0, 'FM$999,999,990.00') || ', reference ' || p_ref);
  if o.kind = 'product' then perform public.lh_i_automate(o.workspace_id, o.contact_id, 'order_paid', o.id); end if;
  perform public.lh_i_bump(o.workspace_id);
end $$;

-- ---------- customer site ----------

create function public.lh_open_sandbox() returns uuid
language plpgsql security definer set search_path = '' as $$
declare s public.lh_sandboxes;
begin
  -- Housekeeping: drop sandboxes idle for 3 days, and keep at most 150 so this demo can
  -- never fill the shared database.
  delete from public.lh_sandboxes where last_seen_at < now() - interval '3 days';
  delete from public.lh_sandboxes where id in
    (select id from public.lh_sandboxes order by last_seen_at desc offset 149);
  insert into public.lh_sandboxes default values returning * into s;
  perform public.lh_i_seed(s.id);
  return s.key;
end $$;

create function public.lh_track(p_key uuid, p_events jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare w uuid := public.lh_i_site_ws(p_key); e jsonb;
begin
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 30 then raise exception 'Too many events.'; end if;
  for e in select * from jsonb_array_elements(p_events) loop
    -- form_submit, checkout_started and purchase are recorded by the server, never claimed by the browser.
    if e->>'type' in ('page_view', 'product_view', 'add_to_cart') then
      perform public.lh_i_event(w, e, e->>'type');
    end if;
  end loop;
  update public.lh_sandboxes set last_seen_at = now() where key = p_key;
  perform public.lh_i_bump(w);
end $$;

create function public.lh_submit_enquiry(p_key uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w uuid := public.lh_i_site_ws(p_key); c uuid; d uuid; pr public.lh_products; msg text := public.lh_i_clean(p->>'message', 1500);
begin
  select * into pr from public.lh_products where workspace_id = w and kind = 'service' and sku = p->>'service';
  if pr.id is null then raise exception 'Choose a service.'; end if;
  c := public.lh_i_contact(w, p);
  if (select count(*) from public.lh_deals where workspace_id = w) > 400 then raise exception 'This demo is full. Reset it from the CRM.'; end if;
  insert into public.lh_deals (workspace_id, contact_id, title, service_sku, value_cents)
  values (w, c, pr.name || coalesce(' for ' || nullif(public.lh_i_clean(p->>'space', 60), ''), ''), pr.sku, pr.price_cents)
  returning id into d;
  perform public.lh_i_event(w, p, 'form_submit', c);
  perform public.lh_i_log(w, c, 'form', 'Enquired about ' || lower(pr.name), msg);
  insert into public.lh_tasks (workspace_id, contact_id, title, due_at)
  values (w, c, 'Reply to ' || (select name from public.lh_contacts where id = c), now() + interval '1 day');
  perform public.lh_i_automate(w, c, 'lead_created');
  perform public.lh_i_bump(w);
  return jsonb_build_object('contact_id', c, 'deal_id', d);
end $$;

create function public.lh_checkout(p_key uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w uuid := public.lh_i_site_ws(p_key); c uuid; o public.lh_orders; i jsonb; pr public.lh_products;
  lines jsonb := '[]'; total int := 0; q int; n int;
begin
  if jsonb_typeof(p->'items') is distinct from 'array' or jsonb_array_length(p->'items') not between 1 and 10 then
    raise exception 'Your cart is empty.'; end if;
  for i in select * from jsonb_array_elements(p->'items') loop
    select * into pr from public.lh_products where workspace_id = w and kind = 'product' and sku = i->>'sku';
    if pr.id is null or not (i->>'option' = any (pr.options)) then raise exception 'That item is not available.'; end if;
    q := (i->>'qty')::int;
    if q is null or q not between 1 and 10 then raise exception 'Choose a quantity from 1 to 10.'; end if;
    -- Prices come from the database, never from the browser.
    lines := lines || jsonb_build_object('sku', pr.sku, 'name', pr.name, 'option', i->>'option', 'qty', q, 'price_cents', pr.price_cents);
    total := total + q * pr.price_cents;
  end loop;
  if (select count(*) from public.lh_orders where workspace_id = w) > 400 then raise exception 'This demo is full. Reset it from the CRM.'; end if;
  c := public.lh_i_contact(w, p);
  update public.lh_workspaces set next_order_number = next_order_number + 1 where id = w returning next_order_number - 1 into n;
  insert into public.lh_orders (workspace_id, contact_id, number, kind, items, total_cents, source, campaign)
  values (w, c, n, 'product', lines, total,
    coalesce(nullif(lower(public.lh_i_clean(p->>'source', 40)), ''), 'direct'), lower(public.lh_i_clean(p->>'campaign', 60)))
  returning * into o;
  perform public.lh_i_event(w, p, 'checkout_started', c);
  perform public.lh_i_log(w, c, 'order', 'Started checkout, order #' || n, to_char(total / 100.0, 'FM$999,999,990.00') || ', awaiting payment');
  perform public.lh_i_automate(w, c, 'checkout_started', o.id);
  perform public.lh_i_bump(w);
  return jsonb_build_object('id', o.id, 'number', n, 'total_cents', total);
end $$;

-- The visitor plays the payment provider: approve or decline.
create function public.lh_simulate_payment(p_key uuid, p_order uuid, p_approve boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare w uuid := public.lh_i_site_ws(p_key); o public.lh_orders;
begin
  select * into o from public.lh_orders where id = p_order and workspace_id = w for update;
  if o.id is null then raise exception 'Order not found.'; end if;
  if o.status = 'paid' then return 'paid'; end if;
  if p_approve then
    perform public.lh_i_confirm_payment(o.id, o.total_cents, 'sim_' || substr(md5(o.id::text), 1, 12));
    insert into public.lh_events (workspace_id, contact_id, visitor_id, type, ref, source, campaign)
    values (w, o.contact_id, coalesce((select visitor_id from public.lh_contacts where id = o.contact_id), 'unknown'),
      'purchase', o.number::text, o.source, o.campaign);
    return 'paid';
  end if;
  update public.lh_orders set status = 'declined' where id = o.id;
  perform public.lh_i_log(w, o.contact_id, 'order', 'Payment declined for order #' || o.number, '');
  perform public.lh_i_bump(w);
  return 'declined';
end $$;

create function public.lh_order_status(p_key uuid, p_order uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w uuid := public.lh_i_site_ws(p_key); r jsonb;
begin
  select jsonb_build_object('id', o.id, 'number', o.number, 'items', o.items, 'total_cents', o.total_cents, 'status', o.status,
    'fulfilment', o.fulfilment, 'created_at', o.created_at, 'paid_at', o.paid_at, 'name', c.name, 'email', c.email)
  into r from public.lh_orders o join public.lh_contacts c on c.id = o.contact_id where o.id = p_order and o.workspace_id = w;
  if r is null then raise exception 'Order not found.'; end if;
  return r;
end $$;

-- ---------- CRM ----------

create function public.lh_demo_login(p_key uuid, p_role text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w uuid := public.lh_i_site_ws(p_key); t uuid;
begin
  if p_role not in ('owner', 'agency') then raise exception 'Unknown role.'; end if;
  delete from public.lh_sessions s using public.lh_workspaces x where x.id = w and s.sandbox_id = x.sandbox_id and s.role = p_role;
  insert into public.lh_sessions (sandbox_id, role, workspace_id)
  select sandbox_id, p_role, case when p_role = 'owner' then w end from public.lh_workspaces where id = w
  returning token into t;
  update public.lh_sandboxes set last_seen_at = now() where key = p_key;
  return jsonb_build_object('token', t, 'role', p_role);
end $$;

create function public.lh_list_workspaces(p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.lh_sessions; r jsonb;
begin
  select * into s from public.lh_sessions where token = p_token;
  if s.token is null then raise exception 'session_expired'; end if;
  select jsonb_agg(jsonb_build_object('id', w.id, 'slug', w.slug, 'name', w.name, 'industry', w.industry, 'accent', w.accent,
    'plan', w.plan, 'monthly_fee_cents', case when s.role = 'agency' then w.monthly_fee_cents end,
    'leads_30', (select count(*) from public.lh_contacts c where c.workspace_id = w.id and c.created_at > now() - interval '30 days'),
    'open_deals', (select count(*) from public.lh_deals d where d.workspace_id = w.id and d.stage not in ('won', 'lost')),
    'open_value_cents', (select coalesce(sum(value_cents), 0) from public.lh_deals d where d.workspace_id = w.id and d.stage not in ('won', 'lost')),
    'overdue', (select count(*) from public.lh_tasks t where t.workspace_id = w.id and not t.done and t.due_at < now()),
    'revenue_30_cents', (select coalesce(sum(total_cents), 0) from public.lh_orders o where o.workspace_id = w.id and o.paid_at > now() - interval '30 days')
  ) order by w.created_at, w.name) into r
  from public.lh_workspaces w where w.sandbox_id = s.sandbox_id and (s.role = 'agency' or w.id = s.workspace_id);
  return r;
end $$;

create function public.lh_version(p_token uuid, p_ws uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lh_i_auth(p_token, p_ws);
  return (select version from public.lh_workspaces where id = p_ws);
end $$;

create function public.lh_snapshot(p_token uuid, p_ws uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lh_i_auth(p_token, p_ws);
  update public.lh_sandboxes set last_seen_at = now() where id = (select sandbox_id from public.lh_workspaces where id = p_ws);
  return jsonb_build_object(
    'version', (select version from public.lh_workspaces where id = p_ws),
    'products', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by kind, price_cents), '[]') from public.lh_products x where workspace_id = p_ws),
    'contacts', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by created_at desc), '[]') from public.lh_contacts x where workspace_id = p_ws),
    'deals', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by stage_changed_at desc), '[]') from public.lh_deals x where workspace_id = p_ws),
    'orders', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by number desc), '[]') from public.lh_orders x where workspace_id = p_ws),
    'automations', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by position), '[]') from public.lh_automations x where workspace_id = p_ws),
    'messages', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' - 'body' order by send_at desc), '[]')
      from (select * from public.lh_messages where workspace_id = p_ws order by send_at desc limit 200) x),
    'tasks', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by due_at), '[]') from public.lh_tasks x where workspace_id = p_ws),
    'recent', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by created_at desc), '[]')
      from (select * from public.lh_activities where workspace_id = p_ws order by created_at desc limit 12) x),
    'traffic', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by day), '[]') from public.lh_traffic x where workspace_id = p_ws)
  );
end $$;

create function public.lh_contact_detail(p_token uuid, p_ws uuid, p_contact uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lh_i_auth(p_token, p_ws);
  return jsonb_build_object(
    'activities', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by created_at desc), '[]') from public.lh_activities x where contact_id = p_contact and workspace_id = p_ws),
    'messages', (select coalesce(jsonb_agg(to_jsonb(x) - 'workspace_id' order by send_at desc), '[]') from public.lh_messages x where contact_id = p_contact and workspace_id = p_ws),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'type', type, 'page', page, 'source', source, 'campaign', campaign, 'created_at', created_at) order by created_at desc), '[]')
      from (select * from public.lh_events where contact_id = p_contact and workspace_id = p_ws order by created_at desc limit 40) x));
end $$;

create function public.lh_save_contact(p_token uuid, p_ws uuid, p_contact uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c uuid; tg text[]; v_email text := public.lh_i_clean(p->>'email', 160);
begin
  perform public.lh_i_auth(p_token, p_ws);
  select coalesce(array_agg(distinct t), '{}') into tg from (select nullif(public.lh_i_clean(x, 24), '') t
    from jsonb_array_elements_text(coalesce(p->'tags', '[]')) x limit 8) q where t is not null;
  if exists (select 1 from public.lh_contacts where workspace_id = p_ws and lower(email) = lower(v_email) and id is distinct from p_contact) then
    raise exception 'A contact with that email already exists.'; end if;
  if p_contact is null then
    if (select count(*) from public.lh_contacts where workspace_id = p_ws) > 600 then raise exception 'This demo is full. Reset it to add more.'; end if;
    c := public.lh_i_contact(p_ws, p || '{"source":"manual"}');
    update public.lh_contacts set tags = tg where id = c;
    perform public.lh_i_log(p_ws, c, 'note', 'Contact added by hand');
  else
    if public.lh_i_clean(p->>'name', 80) = '' then raise exception 'Enter a name.'; end if;
    if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address.'; end if;
    update public.lh_contacts set name = public.lh_i_clean(p->>'name', 80), email = v_email, phone = public.lh_i_clean(p->>'phone', 40),
      city = public.lh_i_clean(p->>'city', 80), owner = public.lh_i_clean(p->>'owner', 60), tags = tg
      where id = p_contact and workspace_id = p_ws returning id into c;
    if c is null then raise exception 'Contact not found.'; end if;
  end if;
  perform public.lh_i_bump(p_ws);
  return c;
end $$;

create function public.lh_delete_contact(p_token uuid, p_ws uuid, p_contact uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lh_i_auth(p_token, p_ws);
  if exists (select 1 from public.lh_orders where contact_id = p_contact and workspace_id = p_ws and status = 'paid') then
    raise exception 'This contact has paid orders, so it can''t be deleted.'; end if;
  delete from public.lh_contacts where id = p_contact and workspace_id = p_ws;
  perform public.lh_i_bump(p_ws);
end $$;

create function public.lh_add_note(p_token uuid, p_ws uuid, p_contact uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lh_i_auth(p_token, p_ws);
  if public.lh_i_clean(p_body, 2000) = '' then raise exception 'Write a note first.'; end if;
  perform public.lh_i_log(p_ws, p_contact, 'note', 'Note', public.lh_i_clean(p_body, 2000));
  perform public.lh_i_bump(p_ws);
end $$;

create function public.lh_save_task(p_token uuid, p_ws uuid, p_task uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lh_i_auth(p_token, p_ws);
  if p_task is null then
    if public.lh_i_clean(p->>'title', 140) = '' then raise exception 'Describe the task.'; end if;
    insert into public.lh_tasks (workspace_id, contact_id, title, due_at)
    values (p_ws, (p->>'contact_id')::uuid, public.lh_i_clean(p->>'title', 140), (p->>'due_at')::timestamptz);
  else
    update public.lh_tasks set done = (p->>'done')::boolean where id = p_task and workspace_id = p_ws;
  end if;
  perform public.lh_i_bump(p_ws);
end $$;

create function public.lh_save_deal(p_token uuid, p_ws uuid, p_deal uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare d public.lh_deals; pr public.lh_products; n int; v int := (p->>'value_cents')::int; st text := p->>'stage';
begin
  perform public.lh_i_auth(p_token, p_ws);
  if v is not null and v not between 0 and 100000000 then raise exception 'Enter a value between $0 and $1,000,000.'; end if;
  if p_deal is null then
    select * into pr from public.lh_products where workspace_id = p_ws and kind = 'service' and sku = p->>'service_sku';
    if pr.id is null then raise exception 'Choose a service.'; end if;
    insert into public.lh_deals (workspace_id, contact_id, title, service_sku, value_cents)
    values (p_ws, (p->>'contact_id')::uuid, pr.name, pr.sku, coalesce(v, pr.price_cents)) returning * into d;
    perform public.lh_i_log(p_ws, d.contact_id, 'stage', 'Deal opened: ' || d.title);
    perform public.lh_i_bump(p_ws);
    return d.id;
  end if;

  select * into d from public.lh_deals where id = p_deal and workspace_id = p_ws for update;
  if d.id is null then raise exception 'Deal not found.'; end if;
  if exists (select 1 from public.lh_orders where deal_id = d.id and status = 'paid') and
     (coalesce(st, d.stage) <> 'won' or coalesce(v, d.value_cents) <> d.value_cents) then
    raise exception 'This deal''s invoice is paid, so it stays in Won.'; end if;
  if v is not null and v <> d.value_cents then
    update public.lh_deals set value_cents = v where id = d.id;
    update public.lh_orders set total_cents = v, items = jsonb_set(items, '{0,price_cents}', to_jsonb(v)) where deal_id = d.id and status = 'pending';
  end if;
  if st is not null and st <> d.stage then
    update public.lh_deals set stage = st, stage_changed_at = now(),
      lost_reason = case when st = 'lost' then public.lh_i_clean(p->>'lost_reason', 120) else '' end where id = d.id;
    perform public.lh_i_log(p_ws, d.contact_id, 'stage', 'Deal moved to ' || initcap(st),
      d.title || case when st = 'lost' and coalesce(p->>'lost_reason', '') <> '' then '. Reason: ' || public.lh_i_clean(p->>'lost_reason', 120) else '' end);
    if d.stage = 'won' then
      update public.lh_orders set status = 'cancelled' where deal_id = d.id and status = 'pending';
    end if;
    if st = 'proposal' then perform public.lh_i_automate(p_ws, d.contact_id, 'proposal_sent'); end if;
    if st = 'won' then
      -- Winning raises an invoice. It becomes revenue only when payment is confirmed.
      update public.lh_workspaces set next_order_number = next_order_number + 1 where id = p_ws returning next_order_number - 1 into n;
      insert into public.lh_orders (workspace_id, contact_id, deal_id, number, kind, items, total_cents, source, campaign)
      select p_ws, c.id, d.id, n, 'service',
        jsonb_build_array(jsonb_build_object('sku', d.service_sku, 'name', d.title, 'qty', 1, 'price_cents', coalesce(v, d.value_cents))),
        coalesce(v, d.value_cents), c.source, c.campaign from public.lh_contacts c where c.id = d.contact_id;
      perform public.lh_i_log(p_ws, d.contact_id, 'order', 'Invoice #' || n || ' raised', 'Awaiting payment');
    end if;
  end if;
  perform public.lh_i_bump(p_ws);
  return d.id;
end $$;

create function public.lh_update_order(p_token uuid, p_ws uuid, p_order uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.lh_orders;
begin
  perform public.lh_i_auth(p_token, p_ws);
  select * into o from public.lh_orders where id = p_order and workspace_id = p_ws for update;
  if o.id is null then raise exception 'Order not found.'; end if;
  if p ? 'fulfilment' then
    if o.status <> 'paid' then raise exception 'Only paid orders can move forward.'; end if;
    update public.lh_orders set fulfilment = p->>'fulfilment' where id = o.id;
    perform public.lh_i_log(p_ws, o.contact_id, 'order', 'Order #' || o.number || ' marked ' || (p->>'fulfilment'));
  end if;
  if (p->>'simulate_payment')::boolean then
    perform public.lh_i_confirm_payment(o.id, o.total_cents, 'sim_' || substr(md5(o.id::text), 1, 12));
  end if;
  perform public.lh_i_bump(p_ws);
end $$;

create function public.lh_save_automation(p_token uuid, p_ws uuid, p_automation uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lh_i_auth(p_token, p_ws);
  if (p ? 'subject' and public.lh_i_clean(p->>'subject', 160) = '') or (p ? 'body' and public.lh_i_clean(p->>'body', 4000) = '') then
    raise exception 'The email needs a subject and a message.'; end if;
  if (p->>'delay_minutes')::int not between 0 and 43200 then raise exception 'Choose a delay of up to 30 days.'; end if;
  update public.lh_automations set
    enabled = coalesce((p->>'enabled')::boolean, enabled),
    delay_minutes = coalesce((p->>'delay_minutes')::int, delay_minutes),
    subject = coalesce(nullif(public.lh_i_clean(p->>'subject', 160), ''), subject),
    body = coalesce(nullif(public.lh_i_clean(p->>'body', 4000), ''), body)
    where id = p_automation and workspace_id = p_ws;
  perform public.lh_i_bump(p_ws);
end $$;

-- Rebuilds this visitor's sample data. The site key and the current role survive.
create function public.lh_reset(p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.lh_sessions; k uuid;
begin
  select * into s from public.lh_sessions where token = p_token;
  if s.token is null then raise exception 'session_expired'; end if;
  delete from public.lh_workspaces where sandbox_id = s.sandbox_id;
  delete from public.lh_sessions where sandbox_id = s.sandbox_id;
  perform public.lh_i_seed(s.sandbox_id);
  select key into k from public.lh_sandboxes where id = s.sandbox_id;
  return public.lh_demo_login(k, s.role);
end $$;
