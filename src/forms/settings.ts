/**
 * Ground check, Hit response and Clock are not pushes but settings that the solver reads. When several rules set the same value, the
 * later one wins, except for the two speeds of time, which multiply; strength blends numbers between the earlier value and the rule's own.
 */
import type { Ctx, Rule } from './context';
import { muted } from './mute';
import { FORMS, type Slot } from './vocabulary';

export interface Settings { n: Record<string, number>; s: Record<string, string>; f: Record<string, boolean> }

/** Shared and never changed: answer() copies it before the first rule writes. */
const NEUTRAL = Object.fromEntries((['ground', 'hit', 'clock'] as const).map((form) => {
  const out: Settings = { n: {}, s: {}, f: {} };
  for (const [name, s] of Object.entries(FORMS[form].sliders)) {
    if (s.kind === 'number') out.n[name] = s.neutral === 'none' ? Infinity : Number(s.neutral ?? 0);
    else if (s.kind === 'choice') out.s[name] = String(s.neutral);
    else if (s.kind === 'flag') out.f[name] = Boolean(s.neutral);
  }
  return [form, out];
})) as Record<'ground' | 'hit' | 'clock', Settings>;

const FACTORS = new Set(['moving', 'world']);

/** Is a settings rule in force right now? Ordinary ones while their conditions hold, event ones during their window. */
export function inForce(c: Ctx, r: Rule): boolean {
  const st = c.b.rules[r.index]!;
  if (!r.tick && (c.w.time > st.windowEnd || st.due.some((t) => t > c.w.time))) return false;
  return r.test(c);
}

/** The rules that can matter for one question, and the answers so far, by which of these rules are in force. */
export interface Question { rules: Rule[]; /** All values are plain numbers. */ fixed: boolean[]; answers: Map<number, Settings> }
function question(rules: Rule[], where?: string, slot?: Slot): Question {
  const l = rules.filter((r) => !(where && r.s.where !== 'any' && r.s.where !== where) && !(slot && !r.slots.has(slot)));
  return { rules: l, fixed: l.map((r) => [...r.given].every((name) => !(name in r.n) || r.n[name]!.fixed === true)), answers: new Map() };
}
export function settings(c: Ctx, form: 'ground' | 'hit' | 'clock', where?: string, slot?: Slot): Readonly<Settings> {
  const set = c.P.sets[c.b.set]!, known = set.questions[form], name = where ?? slot ?? '', base = NEUTRAL[form];
  let q = known.get(name) as Question | undefined;
  if (!q) known.set(name, q = question(set.settings[form], where, slot));
  // Nearly always the same few rules are in force with plain numbers. Then the answer is one that was worked out before.
  let force = 0, simple = q.rules.length <= 30;
  for (let i = 0; i < q.rules.length; i++) {
    const r = q.rules[i]!, k = r.k(c) * muted(c.b, r.tag);
    if (k === 0 || !inForce(c, r)) continue;
    force |= 1 << i;
    if (k !== 1 || !q.fixed[i]) simple = false;
  }
  if (!simple) return answer(c, q.rules, base);
  if (force === 0) return base;
  let a = q.answers.get(force);
  if (!a) q.answers.set(force, a = answer(c, q.rules, base));
  return a;
}
/** Writes the values of all rules in force over each other, in stack order. */
function answer(c: Ctx, rules: Rule[], base: Settings): Settings {
  const out = { n: { ...base.n }, s: { ...base.s }, f: { ...base.f } };
  for (const r of rules) {
    const k = r.k(c) * muted(c.b, r.tag);
    if (k === 0 || !inForce(c, r)) continue;
    for (const name of r.given) {
      if (name in out.n) { const x = r.n[name]!(c), old = out.n[name]!; out.n[name] = FACTORS.has(name) ? old * (1 + (x - 1) * k) : k === 1 || !Number.isFinite(x) || !Number.isFinite(old) ? x : old + (x - old) * k; }
      else if (name in out.s) out.s[name] = r.s[name]!;
      else if (name in out.f) out.f[name] = r.f[name]!;
    }
  }
  return out;
}
