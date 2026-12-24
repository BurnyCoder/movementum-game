/**
 * Move to a place: be somewhere else in one step. Covers portals, respawn-like jumps, being pushed through a floor and swapping with a thrown thing.
 * The search (directions tried in order, a step at a time, with "stay there" on failure) generalizes the unstuck search of
 * Valve's crouched-load code (research/reports/engine-exploits.md).
 */
import { overlaps } from '../sim/collide';
import { cross, dot, len, mad, mul, unit, vec, UP, add, type Vec } from '../sim/vec';
import type { Ctx, Rule } from './context';
import { forwardOf, rightOf } from './readings';

export function place(c: Ctx, r: Rule): void {
  const b = c.b, n = r.n;
  const free = (p: Vec): boolean => overlaps(c.P.grid, p, b.half, b.height).length === 0;
  switch (r.s.to) {
    case 'last place': b.p = b.p0; break;
    case 'anchor': if (!b.anchor) return; b.p = b.anchor; break;
    case 'saved': if (!b.saved) { b.saved = b.p; return; } b.p = b.saved; break;
    case 'thrown': { if (!swap(c, r)) return; break; }
    case 'exit': { if (!through(c, r)) return; break; }
    case 'search': {
      if (free(b.p)) return;
      const step = Math.max(0.005, n.step!(c)), most = n.furthest!(c), start = b.p;
      let done = false;
      for (const d of r.search) {
        const from = b.p, dir = d(c), tries = Math.min(4000, Math.floor(most / step + 1e-9));
        for (let i = 1; i <= tries && !done; i++) { b.p = mad(from, dir, step * i); done = free(b.p); }
        if (done) break;
        if (r.s.onFail === 'go back') b.p = from;
      }
      if (!done && r.s.onFail === 'go back') { b.p = start; return; }
      break;
    }
  }
  if (r.offset) b.p = mad(b.p, r.offset.dir(c), r.offset.length(c));
  let v = mul(b.v, n.keep!(c));
  const s = len(v), low = n.smallest!(c), high = n.largest!(c);
  if (s > high) v = mul(v, high / s); else if (s < low) v = mul(s > 1e-9 ? unit(v) : r.s.to === 'exit' ? exitWay(c) : forwardOf(b.yaw), low);
  b.v = v;
  if (n.throughFor!(c) > 0) b.ghostUntil = c.w.time + n.throughFor!(c);
  c.raise('place');
}

const exitWay = (c: Ctx): Vec => { for (const i of c.b.inside) { const e = c.P.pieces[i]!.exit; if (e) return forwardOf(e.yaw); } return UP; };

/** Go to the exit of the piece you are in. "turned" 1 maps speed into the entrance to speed out of the exit. */
function through(c: Ctx, r: Rule): boolean {
  const b = c.b, i = r.piece >= 0 ? r.piece : b.inside.find((j) => c.P.pieces[j]!.exit) ?? -1, piece = c.P.pieces[i];
  if (!piece?.exit) return false;
  const e = piece.exit, t = Math.min(1, r.n.turned!(c));
  if (t > 0) {
    const inYaw = Number(piece.look.yaw ?? 0), inN = forwardOf(inYaw, Number(piece.look.pitch ?? 0)), outN = forwardOf(e.yaw, Number(piece.look.exitPitch ?? 0));
    const inR = rightOf(inYaw), outR = rightOf(e.yaw), inU = cross(inR, inN), outU = cross(outR, outN);
    const turned = add(add(mul(outN, -dot(b.v, inN)), mul(outR, -dot(b.v, inR))), mul(outU, dot(b.v, inU)));
    b.v = add(mul(b.v, 1 - t), mul(turned, t));
    b.yaw += t * (e.yaw - inYaw + Math.PI);
  }
  b.p = vec(e.at.x, e.at.y, e.at.z);
  return true;
}

/** Go to your thrown thing, trade places with it, or take over its speed. */
function swap(c: Ctx, r: Rule): boolean {
  const b = c.b, q = [...c.w.projectiles].reverse().find((x) => x.owner === b.id);
  if (!q) return false;
  const mine = b.p, speed = b.v;
  b.p = mad(q.p, UP, -b.height / 2);
  if (r.s.give === 'take its speed') { b.v = q.v; q.v = speed; }
  if (r.s.give === 'nothing') c.w.projectiles = c.w.projectiles.filter((x) => x !== q);
  else q.p = mad(mine, UP, b.height / 2);
  return true;
}
