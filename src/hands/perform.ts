/**
 * Hands: a description of what the player does, as data. The same description drives demos in the lab, assists, and the tests that prove a trick works.
 * Steps run in order. Each step holds keys, taps keys, points the view, and ends after a time or when a condition holds.
 */
import type { Ctx, Program } from '../forms/context';
import { parse } from '../forms/formula';
import { direction, fact, history, keyBit, reading, yawOf, type DirData } from '../forms/readings';
import type { Key } from '../forms/vocabulary';
import { num } from '../rows/compile';
import type { Units, Value } from '../rows/schema';
import { wrapAngle } from '../sim/dmath';
import { context, step } from '../sim/schedule';
import { quantize } from '../sim/replay';
import { copyWorld } from '../sim/snapshot';
import type { Input, World } from '../sim/types';
import { flatLen, len } from '../sim/vec';

export interface HandStep {
  hold?: Key[];
  /** Press and release again and again, this many ticks apart. */
  tap?: Key[]; tapEvery?: number;
  /** Hold these keys only while a condition is true. */
  when?: { if: string; hold: Key[] }[];
  view?: DirData; turn?: Value; pitch?: Value;
  /** Try these view turns (degrees) and key choices each tick, one tick ahead, and keep the one that gives the most of a reading. */
  seek?: { turns: number[]; keys?: Key[][]; best?: 'speed' | 'flat speed' };
  for?: number; until?: string;
}
export interface Hands { steps: HandStep[]; loop?: number }

export class Performer {
  private at = 0; private since = 0; private ticks = 0; private views = new Map<HandStep, (c: Ctx) => number>();
  constructor(private hands: Hands, private units: Units = {}) {}
  private holds(text: string, c: Ctx): boolean { return /[<>=]/.test(text) ? parse(text, { reading, history }, this.units)(c) !== 0 : fact(text)(c); }

  /** Decide and play one tick. */
  run(P: Program, w: World): Input { const i = quantize(this.next(P, w)); step(P, w, i); return i; }

  next(P: Program, w: World): Input {
    const c = context(P, w, w.bodies[0]!), b = c.b;
    let s = this.hands.steps[this.at]!;
    const over = (x: HandStep): boolean => (x.for !== undefined && w.time - this.since >= x.for - 1e-9) || (x.until !== undefined && this.holds(x.until, c));
    for (let i = 0; i < this.hands.steps.length && over(s); i++) {
      this.at++; this.since = w.time;
      if (this.at >= this.hands.steps.length) this.at = this.hands.loop ?? this.hands.steps.length - 1;
      s = this.hands.steps[this.at]!;
    }
    this.ticks++;
    let keys = 0;
    for (const k of s.hold ?? []) keys |= keyBit(k);
    if (s.tap && Math.floor(this.ticks / (s.tapEvery ?? 1)) % 2 === 0) for (const k of s.tap) keys |= keyBit(k);
    for (const x of s.when ?? []) if (this.holds(x.if, c)) for (const k of x.hold) keys |= keyBit(k);
    let yaw = b.yaw;
    if (s.view !== undefined || s.turn !== undefined) {
      let f = this.views.get(s);
      if (!f) { const d = s.view === undefined ? null : direction(s.view, (x) => num(x, this.units)), t = num(s.turn, this.units); this.views.set(s, f = (x) => (d ? (len(d(x)) > 0 ? yawOf(d(x)) : x.b.yaw) : x.b.yaw) + t(x)); }
      yaw = wrapAngle(f(c));
    }
    const pitch = s.pitch === undefined ? b.pitch : num(s.pitch, this.units)(c);
    if (!s.seek) return { keys, yaw, pitch };
    let best: Input = { keys, yaw, pitch }, most = -Infinity;
    for (const choice of s.seek.keys ?? [[]]) for (const t of s.seek.turns) {
      const input = { keys: keys | choice.reduce((m, k) => m | keyBit(k), 0), yaw: wrapAngle(yaw + (t * Math.PI) / 180), pitch }, v = copyWorld(w);
      step(P, v, input);
      const q = v.bodies[0]!, x = s.seek.best === 'speed' ? len(q.v) : flatLen(q.v);
      if (x > most + 1e-9) { most = x; best = input; }
    }
    return best;
  }
}

/** Run a program with these hands and collect chosen readings every tick. */
export function perform(P: Program, w: World, hands: Hands, seconds: number, watch: (w: World) => void = () => undefined, units: Units = {}): World {
  const h = new Performer(hands, units), ticks = Math.round(seconds / P.dt);
  for (let i = 0; i < ticks; i++) { step(P, w, h.next(P, w)); watch(w); }
  return w;
}
