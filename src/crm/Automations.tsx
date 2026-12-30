import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { dayTime } from '../lib/format';
import { useCrm, type Automation } from './data';
import { Empty, Modal, Page, Status } from './ui';

const WHEN: Record<string, string> = { lead_created: 'Someone sends an enquiry', proposal_sent: 'A deal reaches Proposal', checkout_started: 'Checkout starts but no payment follows', order_paid: 'A store order is paid' };
const DELAYS: [number, string][] = [[0, 'Straight away'], [60, 'After 1 hour'], [1440, 'After 1 day'], [4320, 'After 3 days'], [10080, 'After 1 week'], [20160, 'After 2 weeks']];
const wait = (m: number) => DELAYS.find(([d]) => d === m)?.[1] ?? `After ${m} minutes`;

export function Automations() {
  const { data, contact, act } = useCrm();
  const [edit, setEdit] = useState<Automation | null>(null);
  const [now] = useState(Date.now);
  const box = data.messages.slice(0, 40);
  return (
    <Page title="Automations" sub="Follow-ups that write themselves. Emails are simulated in this demo and never leave the outbox.">
      <ul className="flows">{data.automations.map((a) => {
        const sent = data.messages.filter((m) => m.automation_id === a.id && m.status === 'queued').length;
        return (
          <li key={a.id} data-off={!a.enabled || undefined}>
            <label className="switch"><input type="checkbox" role="switch" checked={a.enabled} aria-label={a.name} onChange={() => act('lh_save_automation', { p_automation: a.id, p: { enabled: !a.enabled } }, a.enabled ? `${a.name} is off` : `${a.name} is on`)} /><i /></label>
            <div className="flow-name"><b>{a.name}</b><small>{sent} {sent === 1 ? 'email' : 'emails'} so far</small></div>
            <ol><li>{WHEN[a.trigger]}</li><li>{wait(a.delay_minutes)}</li><li>Send “{a.subject.replace('{{first_name}}', '[first name]').replace('{{order}}', '[order number]')}”</li></ol>
            <button className="b" onClick={() => setEdit(a)}>Edit<span className="sr"> {a.name}</span></button>
          </li>);
      })}</ul>
      <h2 className="mid">Outbox</h2>
      {box.length ? <div className="table"><table>
        <thead><tr><th>To</th><th>Subject</th><th>Status</th><th className="r">When</th></tr></thead>
        <tbody>{box.map((m) => {
          const later = +new Date(m.send_at) > now + 2000;
          return <tr key={m.id}><td><Link to={`/crm/contacts/${m.contact_id}`}>{contact(m.contact_id)?.name}</Link></td><td>{m.subject}</td><td><Status kind={m.status === 'cancelled' ? 'off' : later ? 'wait' : 'good'}>{m.status === 'cancelled' ? 'Cancelled' : later ? 'Scheduled' : 'Sent, simulated'}</Status></td><td className="r">{dayTime(m.send_at)}</td></tr>;
        })}</tbody></table></div> : <Empty>Nothing sent yet.</Empty>}
      {edit && <Modal title={edit.name} onClose={() => setEdit(null)}><Edit a={edit} onDone={() => setEdit(null)} /></Modal>}
    </Page>
  );
}

function Edit({ a, onDone }: { a: Automation; onDone(): void }) {
  const { act } = useCrm();
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (await act('lh_save_automation', { p_automation: a.id, p: { ...f, delay_minutes: Number(f.delay_minutes) } }, 'Automation saved')) onDone();
  }
  return (
    <form className="form" onSubmit={save}>
      <p>When: {WHEN[a.trigger].toLowerCase()}.</p>
      <label>Send<select name="delay_minutes" defaultValue={a.delay_minutes}>{DELAYS.map(([m, t]) => <option key={m} value={m}>{t}</option>)}{!DELAYS.some(([m]) => m === a.delay_minutes) && <option value={a.delay_minutes}>{wait(a.delay_minutes)}</option>}</select></label>
      <label>Subject<input name="subject" required maxLength={160} defaultValue={a.subject} /></label>
      <label>Message<textarea name="body" required rows={9} maxLength={4000} defaultValue={a.body} /></label>
      <p className="hint">{'{{first_name}} and {{order}} are filled in for each person.'}</p>
      <div className="end"><button type="button" className="b" onClick={onDone}>Cancel</button><button className="b main">Save automation</button></div>
    </form>
  );
}
