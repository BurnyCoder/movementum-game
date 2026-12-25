/** What the glitch finder breeds: a stack with changed sliders, together with the hands that play it. */
import type { Registry, Chosen } from '../rows/registry';
import { checkBlock, type Block, type RuleData } from '../rows/schema';
import { FORMS, type Slider } from '../forms/vocabulary';
import { asPlain, marks, unitOf, show } from '../rows/sliders';
import { exp } from '../sim/dmath';
import { change, keysUsed, randomPlan, type Plan } from './bot';
import type { Program } from '../forms/context';
import type { Stack } from '../rows/compile';

export interface Recipe { chosen: Chosen[]; plan: Plan }
/** What the finder may do besides trying other key presses. */
export interface Freedom { sliders: boolean; mix: boolean }
type Dice = () => number;
const pick = <T>(d: Dice, l: readonly T[]): T => l[Math.floor(d() * l.length)]!;
const MOST_BLOCKS = 6;

/** One slider of one rule of a block, with its place in the row ("0.limit", "2.parts.1.add"). */
export interface Spot { path: string; s: Slider; v: unknown; rule: RuleData; name: string }
export function spots(b: Block): Spot[] {
  const out: Spot[] = [];
  b.rules.forEach((r, i) => {
    for (const [k, s] of Object.entries(FORMS[r.form].sliders)) if (s.kind === 'number' || s.kind === 'choice' || s.kind === 'direction') out.push({ path: `${i}.${k}`, s, v: r[k], rule: r, name: k });
    (r.parts as Record<string, unknown>[] | undefined)?.forEach((p, j) => { for (const k of ['keep', 'add']) if (p[k] !== undefined) out.push({ path: `${i}.parts.${j}.${k}`, s: FORMS.kick.sliders[k]!, v: p[k], rule: r, name: k }); });
  });
  return out;
}
/** A formula written as "k * (rest)" and its two parts. */
const times = (v: string): [number, string] => { const m = /^(-?[\d.]+) \* \((.*)\)$/s.exec(v); return m ? [Number(m[1]), m[2]!] : [1, v]; };
const turned = (name: string, degrees: number): unknown => (degrees === 0 ? name : { of: name, rotate: `${degrees} deg` });
/** Another value for a slider: that of another trick, a bit more or less, the other way round, or anything in range. */
function other(d: Dice, reg: Registry, b: Block, t: Spot): unknown {
  const { s, v } = t;
  if (s.kind === 'choice') return pick(d, s.choices!.filter((c) => c !== (v ?? s.neutral)));
  if (s.kind === 'direction') {
    const name = typeof v === 'string' ? v : typeof v === 'object' && v !== null && typeof (v as { of?: unknown }).of === 'string' ? (v as { of: string }).of : null;
    return name === null || ['flat', 'speed', 'drive'].includes(name) ? pick(d, ['keys', 'travel', 'view', 'facing', '-travel', '-view']) : turned(name, Math.round(d() * 24 - 12) * 15);
  }
  const p = asPlain(v ?? s.neutral, b.units);
  if (!p) { // a formula keeps its shape and is taken so many times, like its slider on the card
    if (typeof v !== 'string' || /none$/.test(v)) return undefined;
    const [k, whole] = times(v), next = show(k * exp((d() - 0.5) * 2));
    return next === '1' ? whole : `${next} * (${whole})`;
  }
  const known = marks(reg, t.rule.form, t.rule.tag, t.name), dice = d(), [lo, hi] = s.range ?? [0, 10];
  const x = dice < 0.45 && known.length > 1 ? pick(d, known).x / p.size : dice < 0.8 && p.x !== 0 ? p.x * exp((d() - 0.5) * 2.4) : dice < 0.88 && p.x !== 0 ? -p.x : (lo + (hi - lo) * d()) / p.size;
  const short = Number(x.toPrecision(3));
  return p.unit ? `${short} ${p.unit}` : short;
}

/** Tricks that this body can use and that need nothing special around them. */
export const usable = (reg: Registry, body: string): Block[] => reg.data.blocks.filter((b) => !b.exclusive && !b.typedIn && !b.needs && (b.demo?.body ?? 'person') === body);

/** One step of breeding. Broken results come back as null and are simply tried again. */
export function breed(d: Dice, reg: Registry, r: Recipe, free: Freedom, pool: Block[], P: Program, stack: Stack): Recipe | null {
  const keys = keysUsed(P, stack), plan = change(d, r.plan, keys), dice = d(), chosen = r.chosen.map((c) => ({ ...c }));
  if (dice < 0.45 || (!free.sliders && !free.mix)) return { chosen, plan };
  const movable = chosen.filter((c) => !reg.block(c.id).exclusive);
  if (free.mix && (dice < 0.65 || !free.sliders || movable.length === 0)) {
    const kind = d(), c = movable.length ? pick(d, movable) : null;
    if (kind < 0.5 && chosen.length < MOST_BLOCKS) { const b = pick(d, pool); if (chosen.some((x) => x.id === b.id)) return null; chosen.push({ id: b.id, strength: 1 }); }
    else if (kind < 0.7 && c && chosen.length > 2) chosen.splice(chosen.indexOf(c), 1);
    else if (c) { // cross two rows: part of the way to a trick that shares a form
      const forms = new Set(reg.block(c.id).rules.map((x) => x.form)), kin = pool.filter((b) => b.id !== c.id && b.rules.some((x) => forms.has(x.form)));
      if (kin.length === 0) return null;
      c.morph = { to: pick(d, kin).id, t: Math.round((0.15 + d() * 0.7) * 20) / 20 };
    } else return null;
    return { chosen, plan: d() < 0.3 ? randomPlan(d, keys) : plan };
  }
  // Mostly the tricks, sometimes the walking rules underneath.
  const c = movable.length && d() < 0.85 ? pick(d, movable) : pick(d, chosen), b = reg.edited(c), all = spots(b);
  const list = d() < 0.8 ? all.filter((s) => s.v !== undefined) : all;
  if (list.length === 0) return null;
  const spot = pick(d, list), v = other(d, reg, b, spot);
  if (v === undefined) return null;
  c.edits = { ...c.edits, [spot.path]: v };
  return checkBlock({ ...reg.edited(c), sources: ['-'] }).length ? null : { chosen, plan };
}

const words = (path: string): string => path.split('.').filter((x) => !/^\d+$/.test(x) && x !== 'parts').join(' ').replace(/([A-Z])/g, ' $1').toLowerCase();
const told = (v: unknown): string => (typeof v === 'object' && v !== null && 'of' in v ? `${String((v as { of: unknown }).of)} turned ${String((v as unknown as { rotate: unknown }).rotate).replace(' deg', '°')}` : String(v));
/** What was changed, in words. */
export function describe(reg: Registry, chosen: Chosen[], before: Chosen[]): string[] {
  const out: string[] = [];
  for (const c of chosen) {
    const b = reg.block(c.id), old = before.find((x) => x.id === c.id);
    if (!old) out.push(`with ${b.name}`);
    if (c.morph?.t) out.push(`${b.name} ${Math.round(c.morph.t * 100)}% toward ${reg.block(c.morph.to).name}`);
    for (const [path, v] of Object.entries(c.edits ?? {})) {
      if (JSON.stringify(old?.edits?.[path]) === JSON.stringify(v)) continue;
      const i = Number(path.split('.')[0]), was = path.split('.').slice(1).reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], b.rules[i]), s = FORMS[b.rules[i]!.form].sliders[words(path)], p = asPlain(was, b.units);
      if (typeof was === 'string' && typeof v === 'string' && times(v)[1] === times(was)[1] && !asPlain(was, b.units)) { out.push(`${b.name}, ${words(path)}: × ${show(times(v)[0] / times(was)[0])}`); continue; }
      out.push(`${b.name}, ${words(path)}: ${was === undefined ? 'unset' : told(was)}${p && !p.unit && s ? ` ${unitOf(s, p)}` : ''} → ${told(v)}`);
    }
  }
  for (const c of before) if (!chosen.some((x) => x.id === c.id)) out.push(`without ${reg.block(c.id).name}`);
  return out;
}
