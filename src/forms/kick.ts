/**
 * Kick: a change at one moment. For each listed direction: new = clamp(keep x old + add, floor, ceiling).
 * A jump that replaces upward speed is keep 0; one that adds to it is keep 1. Examples of both: Quake 3 PM_CheckJump sets
 * (https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c), QuakeWorld JumpButton adds
 * (https://github.com/id-Software/Quake/blob/master/QW/client/pmove.c).
 * The strength works on the outcome, not on its parts: a kick that leaves the speed as it is does so at every strength. Above 1 a gain grows by equal
 * steps and a loss goes on by equal shares: twice "keep half" keeps a quarter. Two kinds of kicks have a fixed goal instead: one that sets a speed anew in
 * every step holds k times that speed (going past it and back would swing), and one that is only a limit stops at the limit.
 */
import { dot, len, mad, mul, sub, type Vec } from '../sim/vec';
import type { Ctx, Rule } from './context';
import { blended } from './settings';

export function kick(c: Ctx, r: Rule, k: number): void {
  const b = c.b, before = b.v;
  let v = b.v;
  for (const p of r.parts) {
    const a = p.axis(c), old = dot(v, a);
    const keep = p.keep(c), more = p.add(c), free = keep * old + more, want = Math.min(p.ceiling(c), Math.max(p.floor(c), free));
    let change = (want - old) * k;
    if (k > 1) {
      if (keep === 1 && more === 0 && Math.abs(want) < Math.abs(old)) change = want - old;
      else if (p.sets && keep === 0 && want === free) change = want * k - old;
      else change = blended(old, want, k) - old;
    }
    v = mad(v, a, change);
  }
  let dv = sub(v, before);
  const largest = r.n.largest!(c), size = len(dv);
  if (size > largest) dv = mul(dv, largest / size);
  give(c, r, dv);
  const total = r.n.total!(c), now = len(b.v);
  if (now > total) b.v = mul(b.v, k < 1 ? 1 + (total / now - 1) * k : total / now); // a weak rule also has a weak limit
  const share = r.n.other!(c), other = share > 0 ? looseThing(c, b.standing ? b.floorSolid : -1) ?? looseThing(c, b.touched) : undefined;
  if (other) other.v = mad(other.v, dv, (-share * b.mass) / other.mass);
}

/** The loose body a solid belongs to, if any. */
const looseThing = (c: Ctx, solid: number): Ctx['b'] | undefined => (solid < 0 ? undefined : c.w.bodies.find((o) => c.P.pieces[c.P.solids[solid]!.piece]?.loose === o.id));

/** Hand over a change now, or in equal parts over the rule's spread time. */
export function give(c: Ctx, r: Rule, dv: Vec): void {
  const over = r.spread(c);
  if (over <= c.step) c.b.v = mad(c.b.v, dv, 1);
  else { const ticks = Math.round(over / c.step); c.b.payments.push({ dv: mul(dv, 1 / ticks), step: c.step, left: ticks, source: r.key }); }
}
