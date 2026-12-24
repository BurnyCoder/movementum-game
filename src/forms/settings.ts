/**
 * Ground check, Hit response and Clock are not pushes but settings that the solver reads. When several rules set the same value, the
 * later one wins, except for the two speeds of time, which multiply; strength blends numbers between the earlier value and the rule's own.
 */
import type { Ctx, Rule } from './context';
import { muted } from './mute';
import { FORMS, type Slot } from './vocabulary';

export interface Settings { n: Record<string, number>; s: Record<string, string>; f: Record<string, boolean> }

/** Shared and never changed: settings() copies it before the first rule writes. */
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

export function settings(c: Ctx, form: 'ground' | 'hit' | 'clock', where?: string, slot?: Slot): Readonly<Settings> {
  const base = NEUTRAL[form];
  let out = base;
  for (const r of c.P.sets[c.b.set]!.settings[form]) {
    if ((where && r.s.where !== 'any' && r.s.where !== where) || (slot && !r.slots.has(slot))) continue;
    const k = r.k(c) * muted(c.b, r.tag);
    if (k === 0 || !inForce(c, r)) continue;
    if (out === base) out = { n: { ...base.n }, s: { ...base.s }, f: { ...base.f } };
    for (const name of r.given) {
      if (name in out.n) { const x = r.n[name]!(c), old = out.n[name]!; out.n[name] = FACTORS.has(name) ? old * (1 + (x - 1) * k) : k === 1 || !Number.isFinite(x) || !Number.isFinite(old) ? x : old + (x - old) * k; }
      else if (name in out.s) out.s[name] = r.s[name]!;
      else if (name in out.f) out.f[name] = r.f[name]!;
    }
  }
  return out;
}
