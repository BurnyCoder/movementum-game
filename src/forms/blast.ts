/**
 * Blast: a push away from a point. push = direction x min(largest, damage(distance) x push per point x size factor) x after.
 * The order of limit and factors follows Team Fortress 2's published code (research/reports/explosives.md).
 */
import { sweep } from '../sim/collide';
import { add, len, mad, mul, sub, unit, UP, vec, type Vec } from '../sim/vec';
import { pow } from '../sim/dmath';
import type { Ctx, Rule } from './context';
import { tame } from './formula';
import { give } from './kick';
import { blended } from './settings';

/** Distance to the nearest point of the body's box. */
function toSurface(b: Ctx['b'], from: Vec): number {
  const out = (x: number, lo: number, hi: number): number => Math.max(lo - x, 0, x - hi);
  return len(vec(out(from.x, b.p.x - b.half, b.p.x + b.half), out(from.y, b.p.y, b.p.y + b.height), out(from.z, b.p.z - b.half, b.p.z + b.half)));
}

/** Is there a free line from the blast to your middle, head or feet? Games test one or a few such lines, for example Quake's CanDamage. */
function seen(c: Ctx, from: Vec): boolean {
  const b = c.b, dot = 0.005;
  return [0.5, 0.95, 0.05].some((share) => { const way = sub(mad(b.p, UP, b.height * share), from); return sweep(c.P.grid, from, way, dot, dot).fraction > 0.999; });
}

export function blast(c: Ctx, r: Rule, k: number): void {
  const b = c.b, n = r.n, from = b.blastFrom, centre = mad(b.p, UP, b.height / 2);
  const toCentre = len(sub(centre, from)), toFeet = len(sub(b.p, from)), reach = n.reach!(c);
  const distance = b.blastDistance = r.s.measuredTo === 'centre' ? toCentre : r.s.measuredTo === 'feet' ? toFeet : r.s.measuredTo === 'your surface' ? toSurface(b, from) : Math.min(toCentre, toFeet);
  if (reach > 0 && (r.s.reachTo === 'your surface' ? toSurface(b, from) : distance) > reach) return;
  if (r.s.walls === 'block it' && !seen(c, from)) return;
  const strength = n.damage!(c) * (r.falloff ? r.falloff(c) : 1);
  const size = n.sizePower!(c) === 0 ? 1 : pow(b.full / b.height, n.sizePower!(c));
  const push = Math.min(n.largest!(c), Math.max(n.smallest!(c), strength * n.perPoint!(c) * size)) * n.after!(c);
  let dv = mul(unit(sub(add(centre, vec(0, n.aimOffset!(c), 0)), r.s.aimedFrom === 'where it hit' ? b.blastHit : from)), tame(push) * k);
  if (dv.y > n.largestUp!(c)) dv = vec(dv.x, n.largestUp!(c), dv.z);
  b.v = mul(b.v, blended(1, n.keep!(c), k));
  give(c, r, dv);
}
