/** The card of one block: what it does, how to do it, and every slider of every rule it is made of. */
import { useMemo, useState } from 'preact/hooks';
import { CARD, FORMS, FORM_IDS, type FormId, type Slider } from '../forms/vocabulary';
import { switches } from '../rows/morph';
import { nearest } from '../rows/nearest';
import { copyOf, emptyRule, isOwn } from '../rows/own';
import { checkBlock, checkRule } from '../rows/schema';
import { asPlain, family, marks, rangeOf, show, unitOf } from '../rows/sliders';
import type { Block, RuleData } from '../rows/schema';
import { addBlock, chosen, editBlock, familyOf, forgetBlock, keepBlock, mode, openCard, panel, reg, removeBlock, restart, say as tell, setStack, wheel } from './store';
import { openLab } from '../modes/lab';

export const Badge = ({ b }: { b: Block }) => (
  <span class={`badge ${b.idea ? 'idea' : b.badge === 'source code' ? 'source' : b.badge === 'model' ? 'model' : ''}`} title={b.idea ? 'My own idea, not taken from a game' : b.badge === 'source code' ? 'Numbers read in published source code or a decompilation' : b.badge === 'documented' ? 'Numbers from guides or measurements' : 'A model: the real cause or numbers are unknown'}>
    {b.idea ? 'new idea' : b.badge}
  </span>
);

const say = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? show(v) : v === undefined || v === null ? '–' : JSON.stringify(v));

export function Card({ id }: { id: string }) {
  const own = isOwn(id), [all, setAll] = useState(own), [sure, setSure] = useState(false);
  const pick = chosen.value.find((c) => c.id === id), base = pick?.own ?? reg.block(id), now = pick ? reg.resolve(pick) : base, on = pick !== undefined;
  const mixed = pick?.morph !== undefined && pick.morph.t > 0, free = on && !mixed;
  const edit = (path: string, v: unknown): void => { if (free) editBlock(id, { edits: { ...pick.edits, [path]: v } }); };
  const changed = on && (mixed || Object.keys(pick.edits ?? {}).length > 0), near = useMemo(() => (changed || own ? nearest(reg.data.blocks.filter((b) => b.id !== id || !own), now) : null), [pick, own]);
  const problems = own || changed ? checkBlock({ ...now, sources: ['-'] }) : [];
  /** Structural changes of a home-made block: first work the slider changes in, then change the list of rules. */
  const restructure = (f: (b: Block) => void): void => { const b = structuredClone(on ? reg.edited(pick) : base); f(b); keepBlock(b); if (on) editBlock(id, { edits: {} }); };
  const save = (): void => { if (!pick) return; const name = `My ${base.name.charAt(0).toLowerCase()}${base.name.slice(1)}`.replace(/^My my /, 'My '), b = copyOf(reg, pick, name); keepBlock(b); setStack(chosen.value.map((c) => (c.id === id ? { id: b.id, strength: 1 } : c))); openCard.value = b.id; tell('Saved under "My blocks". You can rename it here.'); };
  return (
    <aside class="side" aria-label={`Card: ${base.name}`}>
      <header>
        <button class="small quiet" onClick={() => (openCard.value = null)} aria-label="Back">←</button>
        {own ? <input class="grow title" type="text" aria-label="Name of your block" value={base.name} maxLength={60} onChange={(e) => { const name = e.currentTarget.value.trim(); if (name) restructure((b) => { b.name = name; }); }} /> : <h2>{base.name}</h2>}<Badge b={base} />
      </header>
      <div class="body">
        <p class="dim fine">{base.game}</p>
        {near && <p class="near" role="status">{near.text}</p>}
        {problems.length > 0 && <p class="problem" role="alert">{problems[0]}</p>}
        <p>{base.plain}</p>
        {base.how && <p><b>How:</b> {base.how}</p>}
        {base.why && <p class="dim"><b>Why it works:</b> {base.why}</p>}
        {base.note && <p class="dim fine">{base.note}</p>}
        <div class="row wrap">
          {on ? <button onClick={() => editBlock(id, { edits: {}, strength: 1, morph: undefined })}>Original values</button> : <button class="main" onClick={() => addBlock(id)}>Turn on</button>}
          {base.demo && <button onClick={() => openLab(id)}>Practice room</button>}
          {mode.value !== 'home' && on && <button class="quiet" onClick={restart}>Restart</button>}
          {on && <button class="quiet" onClick={save}>Save as my own</button>}
          {on && !own && <button class="quiet" onClick={() => { removeBlock(id); }}>Turn off</button>}
          {own && <button class="quiet" onClick={() => (sure ? forgetBlock(id) : setSure(true))}>{sure ? 'Really delete?' : 'Delete'}</button>}
        </div>
        {on && <Drag label="Strength" help="0 is off, 1 is the original, more exaggerates" x={pick.strength} lo={0} hi={3} text={show(pick.strength)} onDrag={(x) => editBlock(id, { strength: x })} />}
        {on && <Morph b={base} to={pick.morph?.to} t={pick.morph?.t ?? 0} set={(to, t) => editBlock(id, { morph: to ? { to, t } : undefined })} />}
        <div class="row"><h3 class="grow">Made of {now.rules.length} {now.rules.length === 1 ? 'rule' : 'rules'}</h3><button class="small quiet" onClick={() => setAll(!all)}>{all ? 'Only used sliders' : 'All sliders'}</button></div>
        {mixed && <p class="fine dim">These rules are the mix. Move the morph back to 0% to change sliders, or save it as your own block.</p>}
        {now.rules.map((r, i) => <Rule key={i} b={now} r={r} original={(mixed ? r : base.rules[i]) ?? r} i={i} all={all} on={free} edit={edit} cardId={id} own={own ? () => restructure((b) => { b.rules.splice(i, 1); }) : undefined} />)}
        {own && <label class="row">Add a rule<select class="grow" value="" onChange={(e) => { const f = e.currentTarget.value as FormId; e.currentTarget.value = ''; if (f) restructure((b) => { b.rules.push(emptyRule(f, b.rules.length + 1)); }); }}><option value="">Choose a form</option>{FORM_IDS.map((f) => <option key={f} value={f}>{FORMS[f].title}</option>)}</select></label>}
        {Object.entries(now.things ?? {}).map(([name, t]) => (
          <section class="rule" key={name}>
            <h3>Thrown thing: {name}</h3>
            {(['speed', 'up', 'inherits', 'gravity', 'bounce', 'fuse', 'arm', 'most'] as const).filter((k) => t[k] !== undefined).map((k) => <Value key={k} name={k} s={{ kind: 'number', neutral: 0, help: 'Launch setting', dim: k === 'speed' || k === 'up' ? 'speed' : 'any', range: [0, 100] }} v={t[k]} units={base.units} on={free} set={(v) => edit(`things.${name}.${k}`, v)} />)}
            {t.rules?.map((r, j) => <Rule key={j} b={base} r={r} original={r} i={j} all={all} on={free} cardId={id} edit={(p, v) => edit(`things.${name}.rules.${p}`, v)} />)}
          </section>
        ))}
        {(base.sources.length > 0 || base.links) && <div class="fine"><b>Sources</b>{[...base.sources, ...(base.links ?? [])].map((s) => <div key={s}><a href={s} target="_blank" rel="noreferrer">{s.replace(/^https?:\/\/(www\.)?/, '').slice(0, 58)}</a></div>)}</div>}
      </div>
    </aside>
  );
}

/** Slide this trick into another one. */
function Morph({ b, to, t, set }: { b: Block; to?: string; t: number; set: (to: string | undefined, t: number) => void }) {
  const kin = useMemo(() => { const forms = new Set(b.rules.map((r) => r.form)); return reg.data.blocks.filter((o) => o.id !== b.id && o.exclusive === b.exclusive && o.rules.some((r) => forms.has(r.form))).sort((x, y) => Number(y.family === b.family) - Number(x.family === b.family) || x.name.localeCompare(y.name)); }, [b]);
  const other = to && reg.has(to) ? reg.block(to) : null, jump = other ? switches(b, other) : [];
  if (kin.length === 0) return null;
  return (
    <div class="morph">
      <label class="row">Morph into<select class="grow" value={to ?? ''} onChange={(e) => set(e.currentTarget.value || undefined, 0)}><option value="">another trick</option>{kin.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.game})</option>)}</select></label>
      {other && <Drag label={`0% is this trick, 100% is "${other.name}"`} x={t} lo={0} hi={1} text={`${Math.round(t * 100)}%`} onDrag={(x) => set(other.id, Math.round(x * 100) / 100)} />}
      {jump.length > 0 && <p class="fine dim">Cannot blend and will switch halfway: {jump.join(', ')}.</p>}
    </div>
  );
}

function Rule({ b, r, original, i, all, on, edit, own, cardId }: { cardId: string; b: Block; r: RuleData; original: RuleData; i: number; all: boolean; on: boolean; edit: (path: string, v: unknown) => void; own?: () => void }) {
  const info = FORMS[r.form], [open, setOpen] = useState(false), kin = family(reg, b, r);
  const used = Object.entries(info.sliders).filter(([k]) => all || r[k] !== undefined), card = Object.entries(CARD).filter(([k]) => k !== 'tag' && (all || r[k] !== undefined));
  return (
    <section class="rule">
      <div class="row"><h3 class="grow" title={info.plain}>{info.title}</h3>{r.tag !== undefined && <span class="badge">{String(r.tag)}</span>}{own && <button class="small quiet" onClick={own} aria-label={`Remove ${info.title}`}>✕</button>}</div>
      <p class="fine dim">{info.plain}</p>
      {used.map(([k, s]) => k === 'parts' ? <Parts key={k} r={r} on={on} units={b.units} edit={(p, v) => edit(`${i}.parts.${p}`, v)} /> : (
        <Value key={k} name={k} s={s} v={r[k]} original={original[k]} units={b.units} on={on} set={(v) => edit(`${i}.${k}`, v)} at={marks(reg, r.form, r.tag, k)} pin={(x) => { wheel.value = { id: cardId, path: `${i}.${k}`, ...x }; tell(`The mouse wheel now turns "${x.label}" while you play`); }} />))}
      {card.map(([k, s]) => <Value key={k} name={k} s={s} v={r[k]} original={original[k]} units={b.units} on={on} set={(v) => edit(`${i}.${k}`, v)} />)}
      <button class="small quiet" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Formula and relatives'}</button>
      {kin.length > 1 && <button class="small quiet" onClick={() => { familyOf.value = { form: r.form, tag: String(r.tag ?? r.form) }; openCard.value = null; panel.value = 'family'; }}>Compare {kin.length + 1} tricks</button>}
      {open && <><div class="formula">{info.formula}</div>{kin.length > 0 && <div class="chips">{kin.slice(0, 24).map((o) => <button class="small" key={o.id} onClick={() => { openCard.value = o.id; panel.value = 'stack'; }}>{o.name}</button>)}</div>}</>}
    </section>
  );
}
function Parts({ r, on, units, edit }: { r: RuleData; on: boolean; units?: Record<string, number>; edit: (path: string, v: unknown) => void }) {
  const list = (r.parts ?? []) as Record<string, unknown>[];
  return <>{list.map((p, i) => <div key={i} class="list"><span class="fine">Direction: {say(p.axis)}</span>{(['keep', 'add', 'floor', 'ceiling'] as const).filter((k) => p[k] !== undefined).map((k) => <Value key={k} name={k} s={FORMS.kick.sliders[k]!} v={p[k]} units={units} on={on} set={(v) => edit(`${i}.${k}`, v)} />)}</div>)}</>;
}

/** Lists of events and conditions are typed, separated by commas. Mistakes are refused and explained. */
const EDITABLE = new Set(['when', 'if', 'then', 'refill', 'reset', 'name']);
function TextList({ name, title, help, v, set }: { name: string; title: string; help: string; v: unknown; set: (v: unknown) => void }) {
  const text = Array.isArray(v) ? v.map((x) => (Array.isArray(x) ? x.join(' or ') : String(x))).join(', ') : String(v ?? '');
  const put = (t: string): void => {
    const parts = t.split(',').map((x) => x.trim()).filter(Boolean), value = name === 'name' ? t.trim() : name === 'if' ? parts.map((x) => (x.includes(' or ') ? x.split(' or ') : x)) : parts.length === 1 ? parts[0] : parts;
    const bad = name === 'name' ? [] : checkRule({ form: 'kick', [name]: value });
    if (bad.length) tell(bad[0]!); else set(value);
  };
  return <div class="slider"><label title={help}>{title}</label><input type="text" class="wide" value={text} title={help} onChange={(e) => put(e.currentTarget.value)} /></div>;
}

interface ValueProps { name: string; s: Slider; v: unknown; original?: unknown; units?: Record<string, number>; on: boolean; set: (v: unknown) => void; at?: ReturnType<typeof marks>; pin?: (x: { lo: number; hi: number; label: string; unit?: string }) => void }
/** One slider. Plain numbers can be dragged; choices are lists; anything else is typed as a formula. */
function Value({ name, s, v, original, units, on, set, at = [], pin }: ValueProps) {
  const title = name.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, (c) => c.toUpperCase());
  if (s.kind === 'choice') return <div class="slider"><label title={s.help}>{title}</label><select disabled={!on} value={String(v ?? s.neutral)} onChange={(e) => set(e.currentTarget.value)}>{s.choices!.map((c) => <option key={c}>{c}</option>)}</select></div>;
  if (s.kind === 'flag') return <div class="slider"><label title={s.help}>{title}</label><input type="checkbox" disabled={!on} checked={Boolean(v ?? s.neutral)} onChange={(e) => set(e.currentTarget.checked)} /></div>;
  if (s.kind === 'direction') return <DirectionValue title={title} help={s.help} v={v ?? s.neutral ?? ''} on={on} set={set} />;
  if (on && EDITABLE.has(name)) return <TextList name={name} title={title} help={s.help} v={v} set={set} />;
  if (s.kind !== 'number') return v === undefined ? null : <div class="slider"><label title={s.help}>{title}</label><span class="fine">{Array.isArray(v) && v.every((x) => typeof x === 'string') ? v.join(', ') : say(v)}</span></div>;
  const p = asPlain(v ?? s.neutral, units), first = asPlain(original ?? v ?? s.neutral, units);
  const text = <input class="value" type="text" disabled={!on} aria-label={`${title} value`} value={say(v ?? s.neutral)} title={s.help} onChange={(e) => { const x = e.currentTarget.value.trim(); set(/^-?\d*\.?\d+$/.test(x) ? Number(x) : x); }} />;
  if (!p) return <Formula title={title} help={s.help} v={v} original={original} on={on} set={set} text={text} />;
  const [lo, hi] = rangeOf(s, first ?? p), unit = unitOf(s, p), step = (hi - lo) / 400, near = at.filter((m) => m.x / p.size >= lo && m.x / p.size <= hi);
  return (
    <div class="slider">
      <label title={s.help}>{title} <span class="dim">{unit}</span>{on && pin && <button class="pin" title="Turn this with the mouse wheel while playing" aria-label={`Put ${title} on the mouse wheel`} onClick={(e) => { e.preventDefault(); pin({ lo, hi, label: title, ...(p.unit ? { unit: p.unit } : {}) }); }}>wheel</button>}</label>{text}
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
