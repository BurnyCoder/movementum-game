/**
 * Morphing slides one trick into another. Paired rules blend their numbers and turn their directions. Where a choice differs, or a rule has
 * no partner, the first fades out while the second fades in. Things that can only be on or off switch halfway: body, controls, tick rate,
 * thrown things, and rules that start an action or move you to another place, because those act fully at any strength above 0.
 */
import type { DirData } from '../forms/readings';
import { asPlain } from './sliders';
import { differences, pairRules, type Difference } from './pairs';
import type { Block, RuleData, ThingData, Units } from './schema';

/** Give the units of a block new names, so that two games with different units fit in one block. Text in [brackets] names readings and stays. */
export function renameUnits(b: Block, suffix = 'zz'): Block {
  const names = Object.keys(b.units ?? {});
  if (names.length === 0) return b;
  const word = new RegExp(`(?<![A-Za-z])(${names.join('|')})(?=\\d?(?![A-Za-z]))`, 'g');
  const text = (s: string): string => s.split(/(\[[^\]]*\])/).map((part) => (part.startsWith('[') ? part : part.replace(word, `$1${suffix}`))).join('');
  // Only values that can hold a formula are touched: names, events and choices keep their text. A unit can stand without a number, as in "[mem:turned] / t".
  const walk = (x: unknown, key: string): unknown => typeof x === 'string' ? (KEEP.has(key) ? x : text(x)) : Array.isArray(x) ? x.map((y) => walk(y, key)) : typeof x === 'object' && x !== null ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y, k)])) : x;
  return { ...b, ...(walk({ rules: b.rules, controls: b.controls, body: b.body, things: b.things }, '') as Block), units: Object.fromEntries(Object.entries(b.units!).map(([k, v]) => [`${k}${suffix}`, v])) };
}
const KEEP = new Set(['form', 'tag', 'name', 'when', 'then', 'refill', 'reset', 'slot', 'note', 'on', 'clock', 'each', 'look']);

/** The same rule at a share of its strength. */
export const fade = (r: RuleData, k: number): RuleData => ({ ...r, strength: r.strength === undefined || r.strength === 1 ? k : typeof r.strength === 'number' ? r.strength * k : `${k} * (${String(r.strength)})` });
/** Actions and places know no strength (src/forms/action.ts, place.ts), and half a thrown thing is still a thrown thing: these rules are there or not. */
const onOff = (r: RuleData): boolean => r.form === 'action' || r.form === 'place' || [r.then ?? []].flat().some((e) => String(e).startsWith('throw'));

function number(a: unknown, b: unknown, t: number, ua: Units, ub: Units): unknown {
  const p = asPlain(a, ua), q = asPlain(b, ub);
  return p && q ? p.x * p.size * (1 - t) + q.x * q.size * t : `${1 - t} * (${String(a)}) + ${t} * (${String(b)})`;
}
/** Turn one direction into another. A direction and its opposite turn around the vertical; everything else goes the short way. */
function turn(a: DirData, b: DirData, t: number): DirData {
  const base = (d: DirData): [DirData, number] | null => typeof d === 'string' ? (d.startsWith('-') ? [d.slice(1), 180] : [d, 0]) : 'of' in d && Object.keys(d).every((k) => k === 'of' || k === 'rotate') && /deg$/.test(String(d.rotate ?? '0 deg')) ? [d.of, parseFloat(String(d.rotate ?? 0))] : null;
  const p = base(a), q = base(b);
  if (p && q && JSON.stringify(p[0]) === JSON.stringify(q[0])) return { of: p[0], rotate: `${p[1] + (q[1] - p[1]) * t} deg` };
  return { blend: [[a, 1 - t], [b, t]] };
}

/** What differs between two partners when all of it can blend. Null when a partner is missing or the two can only take turns. */
function blending(x: RuleData | null, y: RuleData | null, ua: Units, ub: Units): Difference[] | null {
  const d = x && y && differences(x, y, ua, ub);
  return d && d.every((q) => q.blends) ? d : null;
}

/** The trick at share t of the way from a to b. At 0 and 1 the originals come back unchanged. */
export function morph(from: Block, to: Block, t: number): Block {
  if (t <= 0) return structuredClone(from);
  if (t >= 1) return structuredClone(to);
  const clash = Object.entries(to.units ?? {}).some(([k, v]) => from.units?.[k] !== undefined && from.units[k] !== v), a = structuredClone(from), b = clash ? renameUnits(structuredClone(to)) : structuredClone(to), ua = a.units ?? {}, ub = b.units ?? {};
  const rules: RuleData[] = [];
  for (const p of pairRules(a, b)) {
    const x = p.a === null ? null : a.rules[p.a]!, y = p.b === null ? null : b.rules[p.b]!, diff = blending(x, y, ua, ub);
    if (diff) {
      const r: RuleData = { ...(t < 0.5 ? x! : y!) };
      for (const d of diff) r[d.key] = typeof d.a === 'object' || typeof d.b === 'object' || (typeof d.a === 'string' && typeof d.b === 'string' && !/[\d[]/.test(d.a + d.b)) ? turn(d.a as DirData, d.b as DirData, t) : number(d.a, d.b, t, ua, ub);
      rules.push(r);
    } else {
      if (x && (t < 0.5 || !onOff(x))) rules.push(fade(x, 1 - t));
      if (y && (t >= 0.5 || !onOff(y))) rules.push(fade(y, t));
    }
  }
  const replaces: Record<string, number> = {}, share = (f: number | undefined, k: number): number => 1 - (1 - (f ?? 1)) * k;
  for (const k of new Set([...Object.keys(a.replaces ?? {}), ...Object.keys(b.replaces ?? {})])) replaces[k] = share(a.replaces?.[k], 1 - t) + share(b.replaces?.[k], t) - 1;
  const half = t < 0.5 ? a : b, things: Record<string, ThingData> = half.things ?? {};
  return {
    id: `${from.id}~${to.id}`, name: `${from.name} → ${to.name}, ${Math.round(t * 100)}%`, game: from.game === to.game ? from.game : `${from.game} → ${to.game}`, family: from.family, badge: 'model', sources: [...new Set([...from.sources, ...to.sources])],
    plain: `${Math.round(t * 100)}% of the way from "${from.name}" to "${to.name}".`, units: { ...ua, ...ub }, rules,
    ...(half.controls ? { controls: half.controls } : {}), ...(half.body ? { body: half.body } : {}), ...(Object.keys(things).length ? { things } : {}), ...(half.rate ? { rate: half.rate } : {}), ...(Object.keys(replaces).length ? { replaces } : {}), ...(half.exclusive ? { exclusive: half.exclusive } : {}),
  };
}
/** What cannot blend and will switch in the middle, in words, for the card. */
export function switches(a: Block, b: Block): string[] {
  const out: string[] = [];
  if (JSON.stringify(a.body) !== JSON.stringify(b.body)) out.push('body');
  if (JSON.stringify(a.controls) !== JSON.stringify(b.controls)) out.push('controls');
  if (a.rate !== b.rate) out.push('ticks per second');
  if (JSON.stringify(a.things) !== JSON.stringify(b.things)) out.push('thrown things');
  const taking = pairRules(a, b).map((p) => [p.a === null ? null : a.rules[p.a]!, p.b === null ? null : b.rules[p.b]!] as const).filter(([x, y]) => !blending(x, y, a.units ?? {}, b.units ?? {})).flat();
  if (taking.some((r) => r?.form === 'action')) out.push('actions');
  if (taking.some((r) => r?.form === 'place')) out.push('moves to another place');
  return out;
}
