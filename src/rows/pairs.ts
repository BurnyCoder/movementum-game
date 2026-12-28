/**
 * Compares two blocks rule by rule. Morphing, the live label and the family view all need to know which rule of one trick corresponds to
 * which rule of another, and how far apart their sliders are.
 */
import { CARD, FORMS, MOVERS, type Slider } from '../forms/vocabulary';
import { asPlain } from './sliders';
import type { Block, RuleData, Units } from './schema';

const CARD_NUMBERS = new Set(['strength', 'delay', 'lasts', 'spread', 'early', 'late', 'cooldown', 'every', 'repeat']);
const SCALAR_DIRECTIONS = new Set(['flat', 'speed', 'drive']);
export type Kind = 'number' | 'direction' | 'other';
/** What a setting of a rule is: a number that can blend, a direction that can turn, or a choice that can only switch. */
export function kindOf(form: RuleData['form'], key: string): Kind {
  const s = FORMS[form].sliders[key] as Slider | undefined;
  if (s?.kind === 'number' || CARD_NUMBERS.has(key)) return 'number';
  return s?.kind === 'direction' ? 'direction' : 'other';
}
/** The value a rule uses, also when the row leaves it out. */
export function valueOf(r: RuleData, key: string): unknown {
  if (r[key] !== undefined) return r[key];
  // An empty push direction means the measured one. Named, it can turn: that is how the hop cap becomes the back hop.
  if (r.form === 'pull' && key === 'push') { const m = r.measure ?? 'flat'; return m === 'flat' ? 'travel' : m === 'speed' ? 'motion' : m; }
  const s = (FORMS[r.form].sliders[key] ?? CARD[key]) as Slider | undefined;
  return key === 'strength' || key === 'repeat' ? 1 : (s?.neutral ?? (CARD_NUMBERS.has(key) ? 0 : undefined));
}
/** Two directions can turn into each other unless one of them is a plain measure such as "flat" (speed over ground), or the name of something that moves: both are no directions. */
const canTurn = (key: string, a: unknown, b: unknown): boolean => [a, b].every((x) => x != null && !SCALAR_DIRECTIONS.has(x as string) && !(key === 'relativeTo' && typeof x === 'string' && x in MOVERS));

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
export interface Difference { key: string; a: unknown; b: unknown; size: number; blends: boolean }
/** All settings in which two rules of one form differ. Numbers count by how far apart they are, at most 1; anything else counts 1. */
export function differences(a: RuleData, b: RuleData, ua: Units = {}, ub: Units = {}): Difference[] {
  const out: Difference[] = [];
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === 'form' || key === 'note' || key === 'tag') continue;
    const x = valueOf(a, key), y = valueOf(b, key), kind = kindOf(a.form, key);
    if (kind === 'number') {
      const p = asPlain(x, ua), q = asPlain(y, ub);
      if (p && q) {
        const m = p.x * p.size, n = q.x * q.size, most = Math.max(Math.abs(m), Math.abs(n));
        if (Math.abs(m - n) > 1e-9 * Math.max(1, most)) out.push({ key, a: x, b: y, size: Math.abs(m - n) / most, blends: true });
      } else if (!same(x, y) || (!same(ua, ub) && typeof x === 'string' && !/none$/.test(x))) out.push({ key, a: x, b: y, size: 1, blends: x !== undefined && y !== undefined && !/none$/.test(String(x)) && !/none$/.test(String(y)) }); // a value that is missing or endless has no middle
    } else if (!same(x, y)) out.push({ key, a: x, b: y, size: 1, blends: kind === 'direction' && canTurn(key, x, y) });
  }
  return out;
}
const total = (d: Difference[]): number => d.reduce((s, x) => s + Math.min(1, x.size), 0);

export interface Pair { a: number | null; b: number | null; cost: number }
/** Match rules of the same form, cheapest first. A shared tag makes a match much more likely. Rules without a partner stay alone. */
export function pairRules(a: Block, b: Block): Pair[] {
  const options: Pair[] = [];
  a.rules.forEach((r, i) => b.rules.forEach((q, j) => { if (r.form === q.form) options.push({ a: i, b: j, cost: total(differences(r, q, a.units, b.units)) + ((r.tag ?? r.form) === (q.tag ?? q.form) ? 0 : 3) }); }));
  options.sort((x, y) => x.cost - y.cost);
  const usedA = new Set<number>(), usedB = new Set<number>(), out: Pair[] = [];
  for (const o of options) if (!usedA.has(o.a!) && !usedB.has(o.b!)) { usedA.add(o.a!); usedB.add(o.b!); out.push(o); }
  a.rules.forEach((_, i) => { if (!usedA.has(i)) out.push({ a: i, b: null, cost: 4 }); });
  b.rules.forEach((_, j) => { if (!usedB.has(j)) out.push({ a: null, b: j, cost: 4 }); });
  return out.sort((x, y) => (x.a ?? 1e3 + x.b!) - (y.a ?? 1e3 + y.b!));
}
/** How far two blocks are apart: 0 means that they do the same. */
export const distance = (a: Block, b: Block): number => pairRules(a, b).reduce((s, p) => s + p.cost, 0) + OUTSIDE.filter((k) => !same(a[k], b[k])).length;
/** Parts of a block that are not rules. */
const OUTSIDE = ['controls', 'body', 'things', 'rate', 'replaces'] as const;
