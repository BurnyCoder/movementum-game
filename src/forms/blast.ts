/**
 * Blast: a push away from a point. push = direction x min(largest, damage(distance) x push per point x size factor) x after.
 * The order of limit and factors follows Team Fortress 2's published code (research/reports/explosives.md).
 */
import { add, len, mad, mul, sub, unit, UP, vec, type Vec } from '../sim/vec';
import { pow } from '../sim/dmath';
import type { Ctx, Rule } from './context';
import { tame } from './formula';
import { give } from './kick';

/** Distance to the nearest point of the body's box. */
function toSurface(b: Ctx['b'], from: Vec): number {
  const out = (x: number, lo: number, hi: number): number => Math.max(lo - x, 0, x - hi);
  return len(vec(out(from.x, b.p.x - b.half, b.p.x + b.half), out(from.y, b.p.y, b.p.y + b.height), out(from.z, b.p.z - b.half, b.p.z + b.half)));
}

export function blast(c: Ctx, r: Rule, k: number): void {
  const b = c.b, n = r.n, from = b.blastFrom, centre = mad(b.p, UP, b.height / 2);
  const toCentre = len(sub(centre, from)), toFeet = len(sub(b.p, from)), reach = n.reach!(c);
  const distance = b.blastDistance = r.s.measuredTo === 'centre' ? toCentre : r.s.measuredTo === 'feet' ? toFeet : Math.min(toCentre, toFeet);
  if (reach > 0 && (r.s.reachTo === 'your surface' ? toSurface(b, from) : distance) > reach) return;
  const strength = n.damage!(c) * (r.falloff ? r.falloff(c) : 1);
  const size = n.sizePower!(c) === 0 ? 1 : pow(b.full / b.height, n.sizePower!(c));
  const push = Math.min(n.largest!(c), Math.max(n.smallest!(c), strength * n.perPoint!(c) * size)) * n.after!(c);
  let dv = mul(unit(sub(add(centre, vec(0, n.aimOffset!(c), 0)), from)), tame(push) * k);
  if (dv.y > n.largestUp!(c)) dv = vec(dv.x, n.largestUp!(c), dv.z);
  const keep = 1 + (n.keep!(c) - 1) * k;
  b.v = mul(b.v, keep);
  give(c, r, dv);
}
