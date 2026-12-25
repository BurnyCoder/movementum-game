/**
 * Ground check, Hit response and Clock are not pushes but settings that the solver reads. When several rules set the same value, the
 * later one wins, except for the two speeds of time, which multiply; strength blends numbers between the earlier value and the rule's own.
 */
import { pow } from '../sim/dmath';
import { begin, reached } from '../sim/time';
import type { Ctx, Rule } from './context';
import { muted } from './mute';
import { ANSWERS, FORMS, type Slot } from './vocabulary';

export interface Settings { n: Record<string, number>; s: Record<string, string>; f: Record<string, boolean> }

/** Shared and never changed: answer() copies it before the first rule writes. */
const NEUTRAL = Object.fromEntries(ANSWERS.map((form) => {
  const out: Settings = { n: {}, s: {}, f: {} };
  for (const [name, s] of Object.entries(FORMS[form].sliders)) {
    if (s.kind === 'number') out.n[name] = s.neutral === 'none' ? Infinity : Number(s.neutral ?? 0);
    else if (s.kind === 'choice') out.s[name] = String(s.neutral);
    else if (s.kind === 'flag') out.f[name] = Boolean(s.neutral);
  }
  return [form, out];
})) as Record<'ground' | 'hit' | 'clock', Settings>;

const FACTORS = new Set(['moving', 'world']);
/** Places on the way from one direction or measure (0) to another (1). Beyond 1 they would point past the second one, so a strong rule stops there. */
const WAYS = new Set(['steepest', 'alongNormal', 'upward', 'oldWay']);

/**
 * From an earlier value to a rule's own one, at the strength k: 0 is the earlier value, 1 the rule's own, and more goes on the same way. Growing goes on
 * by the same steps. Shrinking goes on by the same share instead, so that twice "a quarter of the speed" is a sixteenth and never runs backwards.
 * Only a rule that itself turns a value round turns it round, and then harder. So nothing jumps where one of these cases meets the next.
 */
export function blended(old: number, x: number, k: number): number {
  if (k === 1) return x;
  if (k < 1) return old + (x - old) * k;
  if (old < 0) return -blended(-old, -x, k);
  return x < 0 ? x * k : x < old ? old * pow(x / old, k) : old + (x - old) * k;
}

/**
 * The time by which the spans of a rule are measured: the body's own, but for rules that hold, save or spend time the world's. Otherwise a rule that makes
 * you hold your time for a while would never end, because your own time stands still meanwhile. How far a step goes ("moving") is a matter of your own time.
 */
export const spanTime = (c: Ctx, r: Rule): number => (r.aboutTime && c.b.id === 0 ? c.w.time : c.now);

/**
 * Is a settings rule in force right now? Ordinary ones while their conditions hold, event ones during their time span. "ago" asks how things stood
 * that long ago: the speed of the world is asked for before a step begins, so the answer is that of the step before.
 */
export const inForce = (c: Ctx, r: Rule, ago: number): boolean => (r.tick || !reached(spanTime(c, r) - ago, c.b.rules[r.index]!.windowEnd)) && r.test(c);

/** The rules that can matter for one question, and the answers so far, by which of these rules are in force. */
export interface Question { rules: Rule[]; /** All values are plain numbers. */ fixed: boolean[]; answers: Map<number, Settings>; /** The rules in force right now, with their strengths. */ on: [Rule, number][] }
function question(rules: Rule[], where?: string, slot?: Slot): Question {
  const l = rules.filter((r) => !(where && r.s.where !== 'any' && r.s.where !== where) && !(slot && !r.slots.has(slot)));
  return { rules: l, fixed: l.map((r) => [...r.given].every((name) => !(name in r.n) || r.n[name]!.fixed === true)), answers: new Map(), on: [] };
}
export function settings(c: Ctx, form: 'ground' | 'hit' | 'clock', where?: string, slot?: Slot, ago = 0): Readonly<Settings> {
  const set = c.P.sets[c.b.set]!, known = set.questions[form], name = where ?? slot ?? '', base = NEUTRAL[form];
  let q = known.get(name) as Question | undefined;
  if (!q) known.set(name, q = question(set.settings[form], where, slot));
  // Nearly always the same few rules are in force with plain numbers. Then the answer is one that was worked out before.
  let force = 0, simple = q.rules.length <= 30;
  q.on.length = 0;
  for (let i = 0; i < q.rules.length; i++) {
    const r = q.rules[i]!, k = r.k(c) * muted(c.b, r.tag);
    if (!r.tick && ago === 0) begin(c.b.rules[r.index]!, spanTime(c, r));
    if (k === 0 || !inForce(c, r, ago)) continue;
    force |= 1 << i; q.on.push([r, k]);
    if (k !== 1 || !q.fixed[i]) simple = false;
  }
  if (!simple) return answer(c, q.on, base);
  if (force === 0) return base;
  let a = q.answers.get(force);
  if (!a) q.answers.set(force, a = answer(c, q.on, base));
  return a;
}
/** Writes the values of the rules in force over each other, in stack order. Their conditions are not asked again: one with [random] could say something else. */
function answer(c: Ctx, on: [Rule, number][], base: Settings): Settings {
  const out = { n: { ...base.n }, s: { ...base.s }, f: { ...base.f } };
  for (const [r, k] of on) {
    for (const name of r.given) {
      if (name in out.n) {
        const x = r.n[name]!(c), old = out.n[name]!, most = k > 1 && WAYS.has(name) ? Math.max(1, x) : Infinity;
        out.n[name] = FACTORS.has(name) ? old * Math.max(0, blended(1, x, k)) : Number.isFinite(x) && Number.isFinite(old) ? Math.min(most, blended(old, x, k)) : x;
      }
      else if (name in out.s) out.s[name] = r.s[name]!;
      else if (name in out.f) out.f[name] = r.f[name]!;
    }
  }
  return out;
}
