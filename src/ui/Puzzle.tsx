/** The puzzle panel: which blocks may go into the slots, and the few sliders that are free. */
import { chosen, editBlock, level, moveBlock, reg, setStack, wheelValue } from './store';
import { fresh, picked, puzzleOf } from '../modes/puzzle';
import { show } from '../rows/sliders';
import { Badge, Drag } from './Card';
import { Side } from './Panels';
import { playOn } from './panel';

export function PuzzlePanel() {
  const l = level.value, p = puzzleOf(l);
  if (!l || !p) return null;
  const mine = picked(l, chosen.value), on = (id: string) => mine.find((c) => c.id === id);
  return (
    <Side title={l.name}>
      <p>{String(l.about ?? '')}</p>
      <p class="dim fine">{mine.length} of {p.slots} {p.slots === 1 ? 'slot' : 'slots'} used. A change starts the attempt again.</p>
      <div class="list">{p.blocks.map((id) => { const b = reg.block(id), c = on(id); return (
        <div key={id} class="block">
          <div class="row"><b class="grow">{b.name}</b><Badge b={b} /><button class={`small ${c ? 'on' : ''}`} aria-label={`${c ? 'Take out' : 'Put in'} ${b.name}`} onClick={() => setStack(c ? chosen.value.filter((x) => x.id !== id) : [...chosen.value, fresh(p, id)])}>{c ? 'Take out' : 'Put in'}</button></div>
          <p class="fine dim">{b.plain}</p>{b.how && <p class="fine"><b>How:</b> {b.how}</p>}
          {c && p.sliders?.filter((s) => s.id === id).map((s) => { const x = wheelValue(s, c); return <Drag key={s.path} label={s.label} x={x} lo={s.lo} hi={s.hi} text={`${show(x)}${s.unit ? ` ${s.unit}` : ''}`} onDrag={(v) => { const n = Number(v.toPrecision(3)); editBlock(id, s.path === 'strength' ? { strength: n } : { edits: { ...c.edits, [s.path]: s.unit ? `${n} ${s.unit}` : n } }); }} />; })}
          {c && p.order && mine.length > 1 && <button class="small" onClick={() => moveBlock(id, mine[0]!.id === id ? 1 : -1)}>{mine[0]!.id === id ? 'Move after the next' : 'Move before the last'}</button>}
        </div>); })}</div>
      <div class="row"><button class="main" onClick={playOn}>Play</button></div>
      {p.tip && <details><summary>Show a hint</summary><p>{p.tip}</p></details>}
    </Side>
  );
}
