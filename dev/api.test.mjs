// End-to-end checks of the database API. Needs `npm run dev:api` running.
// Set SUPABASE_URL and SUPABASE_KEY to run against the hosted project instead.
import test from 'node:test';
import assert from 'node:assert/strict';

const URL_ = process.env.SUPABASE_URL ?? 'http://localhost:5499';
const KEY = process.env.SUPABASE_KEY ?? 'local';
const call = async (fn, args = {}) => {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { 'content-type': 'application/json', apikey: KEY }, body: JSON.stringify(args) });
  const text = await r.text();
  const body = text ? JSON.parse(text) : null;
  if (!r.ok) throw new Error(body.message);
  return body;
};
const login = async (key, role) => {
  const { token } = await call('lh_demo_login', { p_key: key, p_role: role });
  const workspaces = await call('lh_list_workspaces', { p_token: token });
  return { token, workspaces, main: workspaces.find((w) => w.slug === 'lumenhaus')?.id };
};
const snap = (s, ws = s.main) => call('lh_snapshot', { p_token: s.token, p_ws: ws });
const person = { name: 'Test Person', email: 'test.person@example.com', source: 'instagram', medium: 'social', campaign: 'evening-rooms', visitor_id: 'v1' };

const key = await call('lh_open_sandbox');
const owner = await login(key, 'owner');
const agency = await login(key, 'agency');

test('a client owner cannot reach another client, or another visitor', async () => {
  assert.equal(owner.workspaces.length, 1);
  assert.equal(agency.workspaces.length, 2);
  const tidewell = agency.workspaces.find((w) => w.slug === 'tidewell').id;
  await assert.rejects(snap(owner, tidewell), /no_access/);
  await assert.rejects(call('lh_save_deal', { p_token: owner.token, p_ws: tidewell, p_deal: null, p: {} }), /no_access/);
  const other = await login(await call('lh_open_sandbox'), 'agency');
  await assert.rejects(snap(other, owner.main), /no_access/);
  // A row id from another client is useless even with a valid workspace.
  const theirs = (await snap(agency, tidewell)).contacts[0].id;
  assert.deepEqual((await call('lh_contact_detail', { p_token: owner.token, p_ws: owner.main, p_contact: theirs })).activities, []);
  await assert.rejects(call('lh_add_note', { p_token: owner.token, p_ws: owner.main, p_contact: theirs, p_body: 'x' }));
});

test('internal functions are not callable', async () => {
  await assert.rejects(call('lh_i_confirm_payment', { p_order: key, p_amount_cents: 1, p_ref: 'x' }));
});

test('an enquiry becomes a contact, a deal, a task and a welcome email, with its source', async () => {
  const before = await snap(owner);
  await call('lh_track', { p_key: key, p_events: [{ ...person, type: 'page_view', page: '/' }] });
  const { contact_id } = await call('lh_submit_enquiry', { p_key: key, p: { ...person, service: 'design', space: 'a hallway', message: 'Hello' } });
  const after = await snap(owner);
  assert.equal(after.contacts.length, before.contacts.length + 1);
  const c = after.contacts.find((x) => x.id === contact_id);
  assert.equal(c.campaign, 'evening-rooms');
  assert.equal(after.deals.find((d) => d.contact_id === contact_id).stage, 'new');
  assert.ok(after.messages.some((m) => m.contact_id === contact_id));
  assert.ok(after.tasks.some((t) => t.contact_id === contact_id));
  assert.ok(after.version > before.version);
  const detail = await call('lh_contact_detail', { p_token: owner.token, p_ws: owner.main, p_contact: contact_id });
  assert.deepEqual(detail.events.map((e) => e.type).sort(), ['form_submit', 'page_view']);
});

test('an order is revenue only after payment is confirmed, once, at the database price', async () => {
  const buyer = { ...person, email: 'buyer@example.com', items: [{ sku: 'halo', option: 'Brass', qty: 2, price_cents: 1 }] };
  const o = await call('lh_checkout', { p_key: key, p: buyer });
  assert.equal(o.total_cents, 78000);
  let s = await snap(owner);
  assert.equal(s.orders.find((x) => x.id === o.id).status, 'pending');
  assert.equal(s.contacts.find((x) => x.email === 'buyer@example.com').status, 'lead');
  assert.equal(await call('lh_simulate_payment', { p_key: key, p_order: o.id, p_approve: false }), 'declined');
  assert.equal(await call('lh_simulate_payment', { p_key: key, p_order: o.id, p_approve: true }), 'paid');
  assert.equal(await call('lh_simulate_payment', { p_key: key, p_order: o.id, p_approve: true }), 'paid');
  s = await snap(owner);
  assert.ok(s.orders.find((x) => x.id === o.id).paid_at);
  assert.equal(s.contacts.find((x) => x.email === 'buyer@example.com').status, 'customer');
  const msgs = s.messages.filter((m) => m.order_id === o.id);
  assert.equal(msgs.filter((m) => m.status === 'cancelled').length, 1, 'cart reminder is cancelled');
  assert.equal(msgs.filter((m) => m.subject.startsWith('We have your order')).length, 1, 'confirmed once');
});

test('winning a deal raises an unpaid invoice; paying it locks the deal', async () => {
  const deal = (await snap(owner)).deals.find((d) => d.stage === 'new');
  const save = (p) => call('lh_save_deal', { p_token: owner.token, p_ws: owner.main, p_deal: deal.id, p });
  await save({ stage: 'won' });
  let inv = (await snap(owner)).orders.find((o) => o.deal_id === deal.id);
  assert.equal(inv.status, 'pending');
  await save({ stage: 'proposal' });
  assert.equal((await snap(owner)).orders.find((o) => o.id === inv.id).status, 'cancelled');
  await save({ stage: 'won' });
  inv = (await snap(owner)).orders.find((o) => o.deal_id === deal.id && o.status === 'pending');
  await call('lh_update_order', { p_token: owner.token, p_ws: owner.main, p_order: inv.id, p: { simulate_payment: true } });
  await assert.rejects(save({ stage: 'lost' }), /paid/);
});

test('bad input is refused with a useful message', async () => {
  await assert.rejects(call('lh_submit_enquiry', { p_key: key, p: { ...person, email: 'nope', service: 'design' } }), /valid email/);
  await assert.rejects(call('lh_checkout', { p_key: key, p: { ...person, items: [] } }), /empty/);
  await assert.rejects(call('lh_checkout', { p_key: key, p: { ...person, items: [{ sku: 'halo', option: 'Brass', qty: -3 }] } }), /quantity/);
});

test('contacts, notes, tasks and automations can be edited, and reset restores the sample', async () => {
  const auth = { p_token: owner.token, p_ws: owner.main };
  const id = await call('lh_save_contact', { ...auth, p_contact: null, p: { name: 'New One', email: 'new@example.com', tags: ['trade'] } });
  await call('lh_save_contact', { ...auth, p_contact: id, p: { name: 'New Two', email: 'new@example.com', tags: [] } });
  await assert.rejects(call('lh_save_contact', { ...auth, p_contact: null, p: { name: 'X', email: 'NEW@example.com' } }), /already exists/);
  await call('lh_add_note', { ...auth, p_contact: id, p_body: 'Called back' });
  await call('lh_save_task', { ...auth, p_task: null, p: { contact_id: id, title: 'Send samples', due_at: new Date().toISOString() } });
  let s = await snap(owner);
  await call('lh_save_task', { ...auth, p_task: s.tasks.find((t) => t.title === 'Send samples').id, p: { done: true } });
  await call('lh_save_automation', { ...auth, p_automation: s.automations[0].id, p: { enabled: false, subject: 'Hi', delay_minutes: 30 } });
  s = await snap(owner);
  assert.equal(s.contacts.find((c) => c.id === id).name, 'New Two');
  assert.deepEqual([s.automations[0].enabled, s.automations[0].subject, s.automations[0].delay_minutes], [false, 'Hi', 30]);
  await call('lh_delete_contact', { ...auth, p_contact: id });
  const { token } = await call('lh_reset', { p_token: owner.token });
  const ws = await call('lh_list_workspaces', { p_token: token });
  s = await call('lh_snapshot', { p_token: token, p_ws: ws[0].id });
  assert.equal(s.contacts.length, 160);
  assert.equal(s.automations[0].enabled, true);
});
