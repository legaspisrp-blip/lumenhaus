import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { DndContext, DragOverlay, MeasuringStrategy, MouseSensor, TouchSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { ago, cap, money, sourceName } from '../lib/format';
import { STAGES, useCrm, type Deal, type Stage } from './data';
import { useFlip } from './flip';
import { Modal, Page } from './ui';

const REASONS = ['Went with another studio', 'Budget', 'No reply', 'Timing'];

/** Moves a deal; Lost first asks why. */
function useMove() {
  const { act, contact, data } = useCrm();
  const [losing, setLosing] = useState<Deal | null>(null);
  const move = (d: Deal, stage: Stage, reason?: string) => {
    if (stage === d.stage) return;
    if (stage === 'lost' && !reason) { setLosing(d); return; }
    const name = contact(d.contact_id)?.name;
    const followUp = data.automations.some((a) => a.trigger === 'proposal_sent' && a.enabled);
    void act('lh_save_deal', { p_deal: d.id, p: { stage, lost_reason: reason ?? '' } },
      stage === 'won' ? `${name} won. Invoice raised, awaiting payment` : stage === 'proposal' && followUp ? `${name} moved to Proposal. Follow-up email scheduled` : `${name} moved to ${cap(stage)}`,
      (s) => ({ deals: [{ ...d, stage, lost_reason: reason ?? '', stage_changed_at: new Date().toISOString() }, ...s.deals.filter((x) => x.id !== d.id)] }));
  };
  const dialog = losing && (
    <Modal title="Why was it lost?" onClose={() => setLosing(null)}>
      <p>{contact(losing.contact_id)?.name}, {losing.title.toLowerCase()}.</p>
      <div className="reasons">{REASONS.map((r) => <button key={r} className="b" onClick={() => { move(losing, 'lost', r); setLosing(null); }}>{r}</button>)}</div>
    </Modal>
  );
  return { move, dialog };
}

export function StageSelect({ deal }: { deal: Deal }) {
  const { move, dialog } = useMove();
  return <><select className="stage" aria-label={`Stage for ${deal.title}`} value={deal.stage} onChange={(e) => move(deal, e.target.value as Stage)}>{STAGES.map((s) => <option key={s} value={s}>{cap(s)}</option>)}</select>{dialog}</>;
}

export function Pipeline() {
  const { data } = useCrm();
  const { move, dialog } = useMove();
  const [drag, setDrag] = useState<Deal | null>(null);
  const [adding, setAdding] = useState(false);
  const board = useFlip(data);
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }));
  const recent = (d: Deal) => Date.now() - +new Date(d.stage_changed_at) < 30 * 864e5;
  const open = data.deals.filter((d) => d.stage !== 'won' && d.stage !== 'lost');
  const closed = data.deals.filter((d) => d.stage === 'won' || d.stage === 'lost');
  const wonRate = closed.length ? Math.round((100 * closed.filter((d) => d.stage === 'won').length) / closed.length) : 0;

  function onEnd(e: DragEndEvent) {
    const d = drag; setDrag(null);
    if (d && e.over) move(d, e.over.id as Stage);
  }
  return (
    <Page title="Pipeline" sub={`${money(open.reduce((n, d) => n + d.value_cents, 0))} across ${open.length} open deals. ${wonRate}% of finished deals were won.`} actions={<button className="b main" onClick={() => setAdding(true)}><Plus size={16} />Add deal</button>}>
      <DndContext sensors={sensors} collisionDetection={pointerWithin} measuring={{ droppable: { strategy: MeasuringStrategy.Always } }} onDragStart={(e) => setDrag(data.deals.find((d) => d.id === e.active.id) ?? null)} onDragCancel={() => setDrag(null)} onDragEnd={onEnd}>
        <div className="board" ref={board}>{STAGES.map((s) => {
          const all = data.deals.filter((d) => d.stage === s);
          return <Column key={s} stage={s} deals={s === 'won' || s === 'lost' ? all.filter(recent) : all} />;
        })}</div>
        <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(.2, .8, .2, 1)' }}>{drag && <div className="deal lifted"><Card d={drag} /></div>}</DragOverlay>
      </DndContext>
      {adding && <Modal title="Add deal" onClose={() => setAdding(false)}><DealForm onDone={() => setAdding(false)} /></Modal>}
      {dialog}
    </Page>
  );
}

function Column({ stage, deals }: { stage: Stage; deals: Deal[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <section ref={setNodeRef} className="col" data-stage={stage} data-over={isOver || undefined} aria-label={cap(stage)}>
      <header><h2>{cap(stage)}</h2><b>{deals.length}</b><p>{money(deals.reduce((n, d) => n + d.value_cents, 0))}{(stage === 'won' || stage === 'lost') && ' in 30 days'}</p></header>
      <div className="cards">{deals.map((d) => <Draggable key={d.id} d={d} />)}{!deals.length && <p className="none">{stage === 'new' ? 'Enquiries from the site land here' : 'Drop a deal here'}</p>}</div>
    </section>
  );
}

function Draggable({ d }: { d: Deal }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: d.id });
  return <article ref={setNodeRef} className="deal" data-flip={isDragging ? undefined : d.id} data-ghost={isDragging || undefined} {...listeners}><Card d={d} /><StageSelect deal={d} /></article>;
}

function Card({ d }: { d: Deal }) {
  const { contact } = useCrm();
  const c = contact(d.contact_id);
  return <><div className="deal-top"><Link to={`/crm/contacts/${d.contact_id}`} draggable={false}>{c?.name}</Link><b>{money(d.value_cents)}</b></div><p>{d.title}</p><small>{d.stage === 'lost' && d.lost_reason ? d.lost_reason : `${sourceName(c?.source ?? '')}, ${ago(d.stage_changed_at)}`}</small></>;
}

export function DealForm({ contactId, onDone }: { contactId?: string; onDone(): void }) {
  const { data, act } = useCrm();
  const services = data.products.filter((p) => p.kind === 'service');
  const [sku, setSku] = useState(services[0].sku);
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true);
    const f = new FormData(e.currentTarget);
    const ok = await act('lh_save_deal', { p_deal: null, p: { contact_id: contactId ?? f.get('contact'), service_sku: sku, value_cents: Math.round(Number(f.get('value')) * 100) } }, 'Deal added');
    setBusy(false); if (ok) onDone();
  }
  return (
    <form className={contactId ? 'form box' : 'form'} onSubmit={save}>
      {!contactId && <label>Contact<select name="contact" required>{[...data.contacts].sort((a, b) => a.name.localeCompare(b.name)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
      <label>Service<select value={sku} onChange={(e) => setSku(e.target.value)}>{services.map((s) => <option key={s.sku} value={s.sku}>{s.name}</option>)}</select></label>
      <label>Value in dollars<input key={sku} name="value" type="number" min="0" max="1000000" step="1" required defaultValue={services.find((s) => s.sku === sku)!.price_cents / 100} /></label>
      <div className="end"><button type="button" className="b" onClick={onDone}>Cancel</button><button className="b main" disabled={busy}>Add deal</button></div>
    </form>
  );
}
