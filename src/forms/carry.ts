/**
 * Carried along: take on something else's motion. Per direction: change = share x min(cap, giver's speed - already x your speed).
 * Either it only moves you while it lasts (Half-Life's basevelocity, https://github.com/ValveSoftware/halflife) or it becomes your own speed.
 */
import { add, dot, flat, flatLen, mul, unit, vec, len, sub, type Vec } from '../sim/vec';
import { reached } from '../sim/time';
import type { Ctx, Rule } from './context';
import { giverVelocity } from './readings';

export function carry(c: Ctx, r: Rule, k: number): void {
  const b = c.b, n = r.n, who = r.s.giver!;
  let g: Vec = who === 'zone' ? flowOf(c, r) : who === 'trail' ? trail(c, n.remembered!(c)) : giverVelocity(c, who);
  const keep = n.remembered!(c);
  if (len(g) > 0) { b.giver = g; b.giverAt = c.now; }
  else if (who !== 'trail' && keep > 0 && reached(b.giverAt + keep, c.now)) g = b.giver;
  if (len(g) === 0) return;
  const way = unit(flat(g)), already = n.already!(c);
  const sideways = n.sideways!(c) * k * Math.min(n.capSideways!(c), Math.max(0, flatLen(g) - already * Math.max(0, dot(flat(b.v), way))));
  const up = g.y > 0 ? n.up!(c) * k * Math.min(n.capUp!(c), Math.max(0, g.y - already * Math.max(0, b.v.y))) : n.down!(c) * k * g.y;
  const dv = add(mul(way, sideways), vec(0, up, 0));
  if (r.s.as === 'your speed') b.v = add(b.v, dv); else b.carry = add(b.carry, dv);
}
/** The stream of the zone this rule belongs to, or of any zone you are in, together with the motion of the zone itself. */
function flowOf(c: Ctx, r: Rule): Vec {
  const i = r.piece >= 0 ? r.piece : c.b.inside.find((j) => c.P.pieces[j]!.zone.some((z) => len(z.velocity) > 0)) ?? -1;
  return c.P.pieces[i]?.zone[0]?.velocity ?? vec();
}
/** How you moved when you were last at this spot, if that was within the given time (but not just now). */
function trail(c: Ctx, within: number): Vec {
  const h = c.b.past, last = h.length / 6 - 1, from = Math.max(0, last - Math.round(within / c.step)), skip = Math.round(0.25 / c.step);
  for (let i = last - skip; i >= from; i--) {
    const d = sub(vec(h[i * 6], h[i * 6 + 1], h[i * 6 + 2]), c.b.p);
    if (len(d) < c.b.half * 2.5) return mul(vec(h[i * 6 + 3], h[i * 6 + 4], h[i * 6 + 5]), 1 - (last - i) / Math.max(1, last - from));
  }
  return vec();
}
