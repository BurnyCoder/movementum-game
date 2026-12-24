/** The card of one block: what it does, how to do it, and every slider of every rule it is made of. */
import { useState } from 'preact/hooks';
import { CARD, FORMS, type Slider } from '../forms/vocabulary';
import { asPlain, family, marks, rangeOf, show, unitOf } from '../rows/sliders';
import type { Block, RuleData } from '../rows/schema';
import { addBlock, chosen, editBlock, mode, openCard, panel, reg, restart } from './store';
import { openLab } from '../modes/lab';

export const Badge = ({ b }: { b: Block }) => (
  <span class={`badge ${b.idea ? 'idea' : b.badge === 'source code' ? 'source' : b.badge === 'model' ? 'model' : ''}`} title={b.idea ? 'My own idea, not taken from a game' : b.badge === 'source code' ? 'Numbers read in published source code or a decompilation' : b.badge === 'documented' ? 'Numbers from guides or measurements' : 'A model: the real cause or numbers are unknown'}>
    {b.idea ? 'new idea' : b.badge}
  </span>
);

const say = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? show(v) : v === undefined || v === null ? '–' : JSON.stringify(v));

export function Card({ id }: { id: string }) {
  const [all, setAll] = useState(false);
  const pick = chosen.value.find((c) => c.id === id), base = pick?.own ?? reg.block(id), now = pick ? reg.resolve(pick) : base, on = pick !== undefined;
  const edit = (path: string, v: unknown): void => { if (on) editBlock(id, { edits: { ...pick.edits, [path]: v } }); };
  return (
    <aside class="side" aria-label={`Card: ${base.name}`}>
      <header>
        <button class="small quiet" onClick={() => (openCard.value = null)} aria-label="Back">←</button>
        <h2>{base.name}</h2><Badge b={base} />
      </header>
      <div class="body">
        <p class="dim fine">{base.game}</p>
        <p>{base.plain}</p>
        {base.how && <p><b>How:</b> {base.how}</p>}
        {base.why && <p class="dim"><b>Why it works:</b> {base.why}</p>}
        {base.note && <p class="dim fine">{base.note}</p>}
        <div class="row">
          {on ? <button onClick={() => editBlock(id, { edits: {}, strength: 1 })}>Original values</button> : <button class="main" onClick={() => addBlock(id)}>Turn on</button>}
          {base.demo && <button onClick={() => openLab(id)}>Practice room</button>}
          {mode.value !== 'home' && on && <button class="quiet" onClick={restart}>Restart</button>}
        </div>
        {on && <Drag label="Strength" help="0 is off, 1 is the original, more exaggerates" x={pick.strength} lo={0} hi={3} text={show(pick.strength)} onDrag={(x) => editBlock(id, { strength: x })} />}
        <div class="row"><h3 class="grow">Made of {now.rules.length} {now.rules.length === 1 ? 'rule' : 'rules'}</h3><button class="small quiet" onClick={() => setAll(!all)}>{all ? 'Only used sliders' : 'All sliders'}</button></div>
        {now.rules.map((r, i) => <Rule key={i} b={base} r={r} original={base.rules[i]!} i={i} all={all} on={on} edit={edit} />)}
        {Object.entries(now.things ?? {}).map(([name, t]) => (
          <section class="rule" key={name}>
            <h3>Thrown thing: {name}</h3>
            {(['speed', 'up', 'inherits', 'gravity', 'bounce', 'fuse', 'arm', 'most'] as const).filter((k) => t[k] !== undefined).map((k) => <Value key={k} name={k} s={{ kind: 'number', neutral: 0, help: 'Launch setting', dim: k === 'speed' || k === 'up' ? 'speed' : 'any', range: [0, 100] }} v={t[k]} units={base.units} on={on} set={(v) => edit(`things.${name}.${k}`, v)} />)}
            {t.rules?.map((r, j) => <Rule key={j} b={base} r={r} original={r} i={j} all={all} on={on} edit={(p, v) => edit(`things.${name}.rules.${p}`, v)} />)}
          </section>
        ))}
        {(base.sources.length > 0 || base.links) && <div class="fine"><b>Sources</b>{[...base.sources, ...(base.links ?? [])].map((s) => <div key={s}><a href={s} target="_blank" rel="noreferrer">{s.replace(/^https?:\/\/(www\.)?/, '').slice(0, 58)}</a></div>)}</div>}
      </div>
    </aside>
  );
}

function Rule({ b, r, original, i, all, on, edit }: { b: Block; r: RuleData; original: RuleData; i: number; all: boolean; on: boolean; edit: (path: string, v: unknown) => void }) {
  const info = FORMS[r.form], [open, setOpen] = useState(false), kin = family(reg, b, r);
  const used = Object.entries(info.sliders).filter(([k]) => all || r[k] !== undefined), card = Object.entries(CARD).filter(([k]) => k !== 'tag' && (all || r[k] !== undefined));
  return (
    <section class="rule">
      <div class="row"><h3 title={info.plain}>{info.title}</h3>{r.tag !== undefined && <span class="badge">{String(r.tag)}</span>}</div>
      <p class="fine dim">{info.plain}</p>
      {used.map(([k, s]) => k === 'parts' ? <Parts key={k} r={r} on={on} units={b.units} edit={(p, v) => edit(`${i}.parts.${p}`, v)} /> : (
        <Value key={k} name={k} s={s} v={r[k]} original={original[k]} units={b.units} on={on} set={(v) => edit(`${i}.${k}`, v)} at={marks(reg, r.form, r.tag, k)} />))}
      {card.map(([k, s]) => <Value key={k} name={k} s={s} v={r[k]} original={original[k]} units={b.units} on={on} set={(v) => edit(`${i}.${k}`, v)} />)}
      <button class="small quiet" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Formula and relatives'}</button>
      {open && <><div class="formula">{info.formula}</div>{kin.length > 0 && <div class="chips">{kin.slice(0, 24).map((o) => <button class="small" key={o.id} onClick={() => { openCard.value = o.id; panel.value = 'stack'; }}>{o.name}</button>)}</div>}</>}
    </section>
  );
}
function Parts({ r, on, units, edit }: { r: RuleData; on: boolean; units?: Record<string, number>; edit: (path: string, v: unknown) => void }) {
  const list = (r.parts ?? []) as Record<string, unknown>[];
  return <>{list.map((p, i) => <div key={i} class="list"><span class="fine">Direction: {say(p.axis)}</span>{(['keep', 'add', 'floor', 'ceiling'] as const).filter((k) => p[k] !== undefined).map((k) => <Value key={k} name={k} s={FORMS.kick.sliders[k]!} v={p[k]} units={units} on={on} set={(v) => edit(`${i}.${k}`, v)} />)}</div>)}</>;
}

interface ValueProps { name: string; s: Slider; v: unknown; original?: unknown; units?: Record<string, number>; on: boolean; set: (v: unknown) => void; at?: ReturnType<typeof marks> }
/** One slider. Plain numbers can be dragged; choices are lists; anything else is typed as a formula. */
function Value({ name, s, v, original, units, on, set, at = [] }: ValueProps) {
  const title = name.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, (c) => c.toUpperCase());
  if (s.kind === 'choice') return <div class="slider"><label title={s.help}>{title}</label><select disabled={!on} value={String(v ?? s.neutral)} onChange={(e) => set(e.currentTarget.value)}>{s.choices!.map((c) => <option key={c}>{c}</option>)}</select></div>;
  if (s.kind === 'flag') return <div class="slider"><label title={s.help}>{title}</label><input type="checkbox" disabled={!on} checked={Boolean(v ?? s.neutral)} onChange={(e) => set(e.currentTarget.checked)} /></div>;
  if (s.kind === 'direction') return <DirectionValue title={title} help={s.help} v={v ?? s.neutral ?? ''} on={on} set={set} />;
  if (s.kind !== 'number') return v === undefined ? null : <div class="slider"><label title={s.help}>{title}</label><span class="fine">{Array.isArray(v) && v.every((x) => typeof x === 'string') ? v.join(', ') : say(v)}</span></div>;
  const p = asPlain(v ?? s.neutral, units), first = asPlain(original ?? v ?? s.neutral, units);
  const text = <input class="value" type="text" disabled={!on} aria-label={`${title} value`} value={say(v ?? s.neutral)} title={s.help} onChange={(e) => { const x = e.currentTarget.value.trim(); set(/^-?\d*\.?\d+$/.test(x) ? Number(x) : x); }} />;
  if (!p) return <Formula title={title} help={s.help} v={v} original={original} on={on} set={set} text={text} />;
  const [lo, hi] = rangeOf(s, first ?? p), unit = unitOf(s, p), step = (hi - lo) / 400, near = at.filter((m) => m.x / p.size >= lo && m.x / p.size <= hi);
  return (
    <div class="slider">
      <label title={s.help}>{title} <span class="dim">{unit}</span></label>{text}
      <div class="bar">
        <input type="range" disabled={!on} aria-label={title} min={lo} max={hi} step={step} value={p.x} onInput={(e) => { const x = Number(Number(e.currentTarget.value).toPrecision(4)); set(p.unit ? `${x} ${p.unit}` : x); }} />
        {near.length > 1 && <div class="marks">{near.map((m) => <button key={m.block} title={`${m.label}: ${show(m.x / p.size)} ${unit}`} aria-label={`Set to ${m.label}`} disabled={!on} style={{ left: `${(100 * (m.x / p.size - lo)) / (hi - lo)}%` }} onClick={() => { const x = Number((m.x / p.size).toPrecision(6)); set(p.unit ? `${x} ${p.unit}` : x); }} />)}</div>}
      </div>
    </div>
  );
}
/** A formula keeps its shape and gets one slider: how many times the original. "none" has nothing to scale. */
function Formula({ title, help, v, original, on, set, text }: { title: string; help: string; v: unknown; original: unknown; on: boolean; set: (v: unknown) => void; text: preact.JSX.Element }) {
  const m = typeof v === 'string' ? /^(-?[\d.]+) \* \((.*)\)$/s.exec(v) : null, whole = typeof original === 'string' && m && m[2] === original, x = whole ? Number(m[1]) : 1;
  if (typeof original !== 'string' || /none$/.test(original) || (!whole && v !== original)) return <div class="slider"><label title={help}>{title}</label>{text}</div>;
  return (
    <div class="slider"><label title={help}>{title} <span class="dim">{x === 1 ? 'formula' : `${show(x)} × formula`}</span></label>{text}
      <div class="bar"><input type="range" disabled={!on} aria-label={`${title}, times the original`} min={0} max={3} step={0.02} value={x} onInput={(e) => { const k = Number(e.currentTarget.value); set(k === 1 ? original : `${k} * (${original})`); }} /></div></div>
  );
}
const COMMON = ['keys', 'travel', 'motion', 'facing', 'view', 'side', 'up', 'down', 'normal', 'wall', 'along wall', 'downhill', 'anchor', 'beside travel', 'old motion'];
/** A direction is a named one, turned by an angle. Turning a push from 0 to 180 degrees is how a speed limit becomes an engine. */
function DirectionValue({ title, help, v, on, set }: { title: string; help: string; v: unknown; on: boolean; set: (v: unknown) => void }) {
  const o = typeof v === 'object' && v !== null ? (v as { of?: unknown; rotate?: unknown }) : null, turned = o !== null && typeof o.of === 'string' && Object.keys(o).every((k) => k === 'of' || k === 'rotate');
  if (o && !turned) return <div class="slider"><label title={help}>{title}</label><span class="formula">{JSON.stringify(v)}</span></div>;
  const name = turned ? (o.of as string) : String(v), angle = turned ? (typeof o.rotate === 'number' ? (o.rotate * 180) / Math.PI : parseFloat(String(o.rotate ?? 0))) : 0, plain = ['flat', 'speed', 'drive', ''].includes(name);
  const options = [...new Set([name, 'flat', 'speed', ...COMMON, ...COMMON.slice(0, 5).map((x) => `-${x}`)])];
  const put = (n: string, a: number): void => set(a === 0 || ['flat', 'speed', 'drive', ''].includes(n) ? n : { of: n, rotate: `${a} deg` });
  return (
    <div class="slider"><label title={help}>{title}{angle !== 0 && <span class="dim"> turned {Math.round(angle)}°</span>}</label>
      <select disabled={!on} value={name} aria-label={title} onChange={(e) => put(e.currentTarget.value, angle)}>{options.map((x) => <option key={x} value={x}>{x === '' ? 'as measured' : x.startsWith('-') ? `opposite of ${x.slice(1)}` : x}</option>)}</select>
      {!plain && <div class="bar"><input type="range" disabled={!on} aria-label={`${title}: turned by`} min={-180} max={180} step={5} value={angle} onInput={(e) => put(name, Number(e.currentTarget.value))} /></div>}
    </div>
  );
}

export function Drag({ label, help, x, lo, hi, text, onDrag }: { label: string; help?: string; x: number; lo: number; hi: number; text: string; onDrag: (x: number) => void }) {
  return <div class="slider"><label title={help}>{label} {help && <span class="dim fine">{help}</span>}</label><span class="value">{text}</span><div class="bar"><input type="range" aria-label={label} min={lo} max={hi} step={(hi - lo) / 200} value={x} onInput={(e) => onDrag(Number(e.currentTarget.value))} /></div></div>;
}
