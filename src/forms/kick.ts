/**
 * Kick: a change at one moment. For each listed direction: new = clamp(keep x old + add, floor, ceiling).
 * A jump that replaces upward speed is keep 0; one that adds to it is keep 1. Examples of both: Quake 3 PM_CheckJump sets
 * (https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c), QuakeWorld JumpButton adds
 * (https://github.com/id-Software/Quake/blob/master/QW/client/pmove.c).
 * The strength works on the outcome, not on its parts: a kick that leaves the speed as it is does so at every strength. Above 1 a gain grows by equal
 * steps and a loss goes on by equal shares: twice "keep half" keeps a quarter. A kick that sets a speed anew in every step has a fixed goal instead and
 * holds k times that speed, because going past it and back would swing. A floor or ceiling that holds a kick back, or that slows you, stays where it is;
 * one that pushes you is a kick itself: twice "at least 5 m/s upwards" takes you twice as far from the speed you had, but not past the limit on the other side.
 */
import { dot, len, mad, mul, sub, type Vec } from '../sim/vec';
import type { Ctx, Rule } from './context';
import { blended } from './settings';

/** Does a floor or ceiling push you, and not only hold back what the kick does anyway or slow you down? */
const pushes = (old: number, free: number, want: number): boolean =>
  want !== free && !(want * old >= 0 && Math.abs(want) < Math.abs(old)) && ((want - old) * (free - old) <= 0 || Math.abs(want - old) > Math.abs(free - old));

export function kick(c: Ctx, r: Rule, k: number): void {
  const b = c.b, before = b.v;
  let v = b.v;
  for (const p of r.parts) {
    const a = p.axis(c), old = dot(v, a);
    const keep = p.keep(c), free = keep * old + p.add(c), low = p.floor(c), high = p.ceiling(c), within = (x: number): number => Math.min(high, Math.max(low, x)), want = within(free);
    if (k <= 1) v = mad(v, a, (want - old) * k);
    else if (p.sets && keep === 0) v = mad(v, a, within(free * k) - old);
    else v = mad(v, a, (!pushes(old, free, want) ? within(blended(old, free, k)) : want > free ? Math.min(high, blended(old, want, k)) : Math.max(low, blended(old, want, k))) - old);
  }
  let dv = sub(v, before);
  const largest = r.n.largest!(c), size = len(dv);
  if (size > largest) dv = mul(dv, largest / size);
  give(c, r, dv);
  // A weak rule also has a weak limit: if you were faster than it before, you come only a little closer. But nobody gets past it by a weak kick.
  const total = r.n.total!(c), now = len(b.v), was = len(before), most = k < 1 && was > total ? was + (total - was) * k : total;
  if (now > most) b.v = mul(b.v, most / now);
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
