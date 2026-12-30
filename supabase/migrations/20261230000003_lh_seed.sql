-- Lumenhaus demo: sample data for one sandbox. All people and figures are invented.
-- Dates are relative to now, so the demo always looks current.

create function public.lh_i_seed_ws(p_ws uuid, p_n int, p_offset int, p_scale numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare
  firsts text[] := array['Clara','Mateo','Priya','Jonas','Amara','Theo','Lucia','Kenji','Freya','Omar','Isla','Rafael','Noor','Felix','Mina','Hugo',
    'Tessa','Andre','Leila','Silas','Bianca','Arjun','Greta','Marcus','Yuki','Elena','Tobias','Zara','Caleb','Ingrid','Paolo','Dana'];
  lasts text[] := array['Whitfield','Santos','Raman','Lindqvist','Okafor','Bennett','Marchetti','Tanaka','Solberg','Haddad','Kerr','Duarte','Aziz',
    'Brandt','Castillo','Moreau','Lang','Ferreira','Novak','Ashby','Cruz','Mehta','Holm','Reyes','Sato','Popescu','Vance'];
  cities text[] := array['Portland','Seattle','San Francisco','Oakland','Los Angeles','Denver','Austin','Chicago','Brooklyn','Boston'];
  spaces text[] := array['a living room','a restaurant','a townhouse','a studio flat','a hotel lobby','a kitchen','a gallery','a home office'];
  srcs text[] := array['instagram','google','instagram','facebook','direct','tiktok','google','newsletter','instagram','facebook'];
  owners text[] := array['Ines Moreau','Daniel Okoro','Ines Moreau'];
  prod public.lh_products; svc public.lh_products; svcs public.lh_products[];
  i int; h int; src text; camp text; med text; ts timestamptz; age numeric; nm text; em text; c uuid; d uuid; o uuid;
  st text; q int; val int; paid timestamptz; num int := 1001; since timestamptz; aid uuid;
begin
  select * into prod from public.lh_products where workspace_id = p_ws and kind = 'product' limit 1;
  select array_agg(x order by price_cents) into svcs from public.lh_products x where workspace_id = p_ws and kind = 'service';

  for i in 1..p_n loop
    h := ('x' || substr(md5(i || '-' || p_offset), 1, 7))::bit(28)::int % 1000; -- repeatable noise
    -- 90 days of history that thickens towards today.
    ts := now() - interval '90 days' + make_interval(secs => 90 * 86400 * power((i - 0.4) / p_n, 0.7)) - make_interval(mins => h % 50);
    age := extract(epoch from now() - ts) / 86400;
    nm := firsts[1 + (i * 5 + p_offset) % 32] || ' ' || lasts[1 + (i * 11 + p_offset * 3) % 27];
    em := lower(replace(nm, ' ', '.')) || case when i > 100 then i::text else '' end || '@example.com';
    src := srcs[1 + ('x' || substr(md5('src' || i || p_offset), 1, 7))::bit(28)::int % 10];
    camp := case src when 'instagram' then 'evening-rooms' when 'facebook' then 'evening-rooms' when 'google' then 'halo-search'
      when 'tiktok' then 'switch-on' when 'newsletter' then 'studio-letter' else '' end;
    med := case src when 'google' then 'cpc' when 'newsletter' then 'email' when 'direct' then '' else 'social' end;
    insert into public.lh_contacts (workspace_id, name, email, phone, city, owner, tags, source, medium, campaign, created_at)
    values (p_ws, nm, em, '+1 555 01' || lpad((h % 100)::text, 2, '0'), cities[1 + h % 10], owners[1 + i % 3],
      case when h % 9 = 0 then array['trade'] when h % 11 = 0 then array['repeat'] else '{}' end, src, med, camp, ts)
    returning id into c;

    if i % 5 in (0, 1) then
      -- Buys the product, usually on the first visit.
      q := case when h % 6 = 0 then 2 else 1 end;
      st := case when h % 13 = 0 then 'pending' when h % 17 = 0 then 'declined' else 'paid' end;
      paid := case when st = 'paid' then ts + interval '4 minutes' end;
      insert into public.lh_orders (workspace_id, contact_id, number, kind, items, total_cents, status, fulfilment, payment_ref, source, campaign, created_at, paid_at)
      values (p_ws, c, num, 'product',
        jsonb_build_array(jsonb_build_object('sku', prod.sku, 'name', prod.name, 'option', prod.options[1 + h % array_length(prod.options, 1)], 'qty', q, 'price_cents', prod.price_cents)),
        q * prod.price_cents, st, case when st <> 'paid' or age < 1.5 then 'received' when age < 4 then 'preparing' when age < 8 then 'shipped' else 'delivered' end,
        case when st = 'paid' then 'sim_' || substr(md5(c::text), 1, 12) end, src, camp, ts, paid) returning id into o;
      insert into public.lh_activities (workspace_id, contact_id, kind, title, body, created_at) values
        (p_ws, c, 'order', 'Started checkout, order #' || num, to_char(q * prod.price_cents / 100.0, 'FM$999,990.00') || ', awaiting payment', ts);
      if st = 'paid' then
        update public.lh_contacts set status = 'customer' where id = c;
        insert into public.lh_activities (workspace_id, contact_id, kind, title, body, created_at) values
          (p_ws, c, 'payment', 'Payment confirmed for order #' || num, to_char(q * prod.price_cents / 100.0, 'FM$999,990.00'), paid);
      end if;
      num := num + 1;
    elsif i % 5 in (2, 3) then
      -- Enquires about a service and moves along the pipeline as time passes.
      svc := svcs[1 + (i % 5 = 3)::int];
      val := (svc.price_cents * (0.8 + (h % 9) * 0.15))::int / 5000 * 5000;
      st := case when age < 3 then 'new' when age < 9 then (array['new','contacted','contacted'])[1 + h % 3]
        when age < 20 then (array['contacted','qualified','proposal','qualified'])[1 + h % 4]
        when age < 35 then (array['qualified','proposal','won','lost','won'])[1 + h % 5]
        else (array['won','won','lost','won','lost'])[1 + h % 5] end;
      since := ts + (now() - ts) * case when st in ('won', 'lost') then least(0.6, 10 / age) when st = 'new' then 0 else 0.55 end;
      insert into public.lh_deals (workspace_id, contact_id, title, service_sku, value_cents, stage, lost_reason, created_at, stage_changed_at)
      values (p_ws, c, svc.name || ' for ' || spaces[1 + h % 8], svc.sku, val, st,
        case when st = 'lost' then (array['Went with another studio','Budget','No reply'])[1 + h % 3] else '' end, ts, since) returning id into d;
      insert into public.lh_activities (workspace_id, contact_id, kind, title, body, created_at) values
        (p_ws, c, 'form', 'Enquired about ' || lower(svc.name), 'Hello, I''d like help with ' || spaces[1 + h % 8] || '. When could someone visit?', ts);
      if st <> 'new' then
        insert into public.lh_activities (workspace_id, contact_id, kind, title, body, created_at) values
          (p_ws, c, 'stage', 'Deal moved to ' || initcap(st), svc.name, since);
      end if;
      if st = 'won' then
        paid := case when since < now() - interval '4 days' and not (age < 32 and h % 2 = 0) then since + interval '2 days' end;
        insert into public.lh_orders (workspace_id, contact_id, deal_id, number, kind, items, total_cents, status, payment_ref, source, campaign, created_at, paid_at)
        values (p_ws, c, d, num, 'service', jsonb_build_array(jsonb_build_object('sku', svc.sku, 'name', svc.name, 'qty', 1, 'price_cents', val)),
          val, case when paid is null then 'pending' else 'paid' end, case when paid is not null then 'sim_' || substr(md5(d::text), 1, 12) end, src, camp, since, paid);
        if paid is not null then
          update public.lh_contacts set status = 'customer' where id = c;
          insert into public.lh_activities (workspace_id, contact_id, kind, title, body, created_at) values
            (p_ws, c, 'payment', 'Payment confirmed for invoice #' || num, to_char(val / 100.0, 'FM$999,990.00'), paid);
        end if;
        num := num + 1;
      end if;
      if st in ('new', 'contacted', 'proposal') and h % 2 = 0 then
        insert into public.lh_tasks (workspace_id, contact_id, title, due_at) values (p_ws, c,
          case st when 'new' then 'Reply to ' || nm when 'contacted' then 'Book a site visit with ' || nm else 'Follow up on the proposal with ' || nm end,
          date_trunc('hour', now()) + make_interval(hours => (h % 9) * 10 - 18));
      end if;
    else
      insert into public.lh_activities (workspace_id, contact_id, kind, title, body, created_at)
      values (p_ws, c, 'form', 'Joined the studio letter', '', ts);
    end if;

    -- The matching follow-up email.
    select id into aid from public.lh_automations where workspace_id = p_ws
      and trigger = case when i % 5 in (0, 1) then 'order_paid' else 'lead_created' end order by position limit 1;
    if not (i % 5 in (0, 1) and paid is null) then
      insert into public.lh_messages (workspace_id, contact_id, automation_id, subject, body, send_at, created_at)
      select p_ws, c, a.id, replace(replace(a.subject, '{{first_name}}', split_part(nm, ' ', 1)), '{{order}}', '#' || (num - 1)),
        replace(replace(a.body, '{{first_name}}', split_part(nm, ' ', 1)), '{{order}}', '#' || (num - 1)), ts + interval '5 minutes', ts
      from public.lh_automations a where a.id = aid;
    end if;
  end loop;
  update public.lh_workspaces set next_order_number = num where id = p_ws;

  insert into public.lh_traffic (workspace_id, day, source, campaign, visitors, product_views, carts, checkouts)
  select p_ws, day, s, cp, v, (v * 0.52)::int, (v * 0.13)::int, (v * 0.075)::int from (
    select (current_date - n)::date as day, s, cp,
      greatest(1, round(p_scale * w * (0.5 + 1.0 * (90 - n) / 90.0) * (0.8 + 0.4 * abs(sin(n * 1.7 + w))) * case when extract(isodow from current_date - n) > 5 then 1.25 else 1 end))::int as v
    from generate_series(0, 89) n,
      (values ('instagram', 'evening-rooms', 17), ('facebook', 'evening-rooms', 11), ('google', 'halo-search', 10),
              ('tiktok', 'switch-on', 12), ('newsletter', 'studio-letter', 4), ('direct', '', 6)) x(s, cp, w)) t;
end $$;

create function public.lh_i_seed(p_sandbox bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare a uuid; b uuid;
begin
  insert into public.lh_workspaces (sandbox_id, slug, name, industry, plan, monthly_fee_cents, accent, created_at)
  values (p_sandbox, 'lumenhaus', 'Lumenhaus', 'Lighting studio', 'Full Marketing Operations', 240000, '#C9812A', now() - interval '92 days') returning id into a;
  insert into public.lh_workspaces (sandbox_id, slug, name, industry, plan, monthly_fee_cents, accent, created_at)
  values (p_sandbox, 'tidewell', 'Tidewell Ceramics', 'Tableware workshop', 'Sales Funnel & Automation', 95000, '#2F6BA8', now() - interval '91 days') returning id into b;

  insert into public.lh_products (workspace_id, sku, name, kind, price_cents, options) values
    (a, 'halo', 'Halo Lamp', 'product', 39000, array['Brass', 'Graphite', 'Chalk']),
    (a, 'design', 'Lighting design', 'service', 120000, '{}'),
    (a, 'installation', 'Installation and smart setup', 'service', 280000, '{}'),
    (b, 'supper-set', 'Supper Set', 'product', 24000, array['Sand', 'Ink']),
    (b, 'workshop', 'Private workshop', 'service', 60000, '{}'),
    (b, 'restaurant', 'Restaurant tableware', 'service', 340000, '{}');

  insert into public.lh_automations (workspace_id, name, trigger, delay_minutes, subject, body, position, enabled) values
    (a, 'Welcome a new enquiry', 'lead_created', 0, 'Thanks for writing, {{first_name}}',
      E'Hello {{first_name}},\n\nThank you for telling us about your space. Ines will reply within one working day with a few questions and some times for a visit.\n\nUntil then, notice where you reach for a switch in the evening. It is the best place to start.\n\nLumenhaus', 1, true),
    (a, 'Check in after a proposal', 'proposal_sent', 4320, 'Any questions about the plan, {{first_name}}?',
      E'Hello {{first_name}},\n\nYou have had the lighting plan for a few days. If anything is unclear, or you would like to see a different fitting, reply here and we will change it.\n\nLumenhaus', 2, true),
    (a, 'Recover an unfinished checkout', 'checkout_started', 60, 'Your Halo is still in the cart',
      E'Hello {{first_name}},\n\nYou started order {{order}} but the payment did not go through. Your lamp is still set aside, and you can finish whenever it suits you.\n\nLumenhaus', 3, true),
    (a, 'Confirm an order', 'order_paid', 0, 'We have your order {{order}}',
      E'Hello {{first_name}},\n\nThank you. Order {{order}} is confirmed and we are preparing it now. We will write again when it leaves the studio.\n\nLumenhaus', 4, true),
    (a, 'Offer a lighting design visit', 'order_paid', 20160, 'How is the Halo settling in?',
      E'Hello {{first_name}},\n\nOne good lamp changes a corner. If you would like the rest of the room to match, our designers can visit and draw up a plan.\n\nLumenhaus', 5, true),
    (b, 'Welcome a new enquiry', 'lead_created', 0, 'Thanks for getting in touch, {{first_name}}', E'Hello {{first_name}},\n\nThank you for your note. We will reply within two days.\n\nTidewell Ceramics', 1, true),
    (b, 'Confirm an order', 'order_paid', 0, 'Order {{order}} is confirmed', E'Hello {{first_name}},\n\nYour order {{order}} is confirmed. Each piece is checked by hand before it ships.\n\nTidewell Ceramics', 2, true);

  perform public.lh_i_seed_ws(a, 160, 14, 1);
  perform public.lh_i_seed_ws(b, 42, 17, 0.3);
end $$;

-- Postgres lets everyone execute new functions, and Supabase also grants them to the API
-- roles. Take that away, then allow only the public API.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'lh\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname not like 'lh\_i\_%' then
      execute format('grant execute on function %s to anon, authenticated', f.sig);
    end if;
  end loop;
end $$;
