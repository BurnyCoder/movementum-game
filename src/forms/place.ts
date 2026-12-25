/**
 * Move to a place: be somewhere else in one step. Covers portals, respawn-like jumps, being pushed through a floor and swapping with a thrown thing.
 * The search (directions tried in order, a step at a time, with "stay there" on failure) generalizes the unstuck search of
 * Valve's crouched-load code (research/reports/engine-exploits.md).
 */
import { overlaps, sweep } from '../sim/collide';
import { cross, dot, len, mad, mul, unit, vec, UP, add, type Vec } from '../sim/vec';
import type { Ctx, Rule } from './context';
import { forwardOf, rightOf } from './readings';

export function place(c: Ctx, r: Rule): void {
  const b = c.b, n = r.n;
  const free = (p: Vec): boolean => overlaps(c.P.grid, p, b.half, b.height).length === 0;
  if (r.s.what !== 'you') { put(c, r); return; }
  switch (r.s.to) {
    case 'last place': b.p = b.p0; break;
    case 'anchor': if (!b.anchor) return; b.p = b.anchor; break;
    case 'saved': if (!b.saved) return; b.p = b.saved; break;
    case 'aim': { const t = aim(c, r); if (!t) return; b.p = t.at; break; }
    case 'nowhere': return;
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
        if (d !== r.search[r.search.length - 1]) b.p = from; // only the last direction may leave you where the search ended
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
  if (c.P.signed && b.id === 0) b.drive = dot(v, forwardOf(b.face)); // a body that stores one speed along its front stores the new one
  if (n.throughFor!(c) > 0) { b.ghostUntil = c.now + n.throughFor!(c); b.ghostPiece = r.s.through === 'what you touch' ? c.P.solids[b.standing ? b.floorSolid : b.touched]?.piece ?? -1 : -1; }
  c.raise('place');
}

/** First surface in the chosen direction, seen from the eyes. The end point keeps your body's distance from the surface. */
function aim(c: Ctx, r: Rule): { at: Vec; hit: Vec; piece: number } | null {
  const b = c.b, d = r.d.direction!(c), eye = mad(b.p, UP, b.height * 0.85), far = r.n.furthest!(c);
  const t = sweep(c.P.grid, eye, mul(d, far), 0.01, 0.02, (s) => c.P.pieces[s.piece]?.loose === b.id && b.id > 0);
  if (!t.solid || t.startsInside) return null;
  return { at: mad(b.p, d, far * t.fraction), hit: mad(eye, d, far * t.fraction), piece: t.solid.piece };
}

/** Put an anchor, a remembered spot or a loose thing somewhere, or let go of it. */
function put(c: Ctx, r: Rule): void {
  const b = c.b, thing = r.s.what, to = r.s.to;
  if (to === 'nowhere') { if (thing === 'anchor') b.anchor = null; else if (thing === 'held thing') b.held = -1; else b.saved = null; return; }
  if (thing === 'held thing') { const t = aim(c, r), id = t ? c.P.pieces[t.piece]!.loose : -1; if (id > 0) b.held = c.w.bodies.findIndex((q) => q.id === id); return; }
  let at: Vec | null = b.p;
  if (to === 'aim') at = aim(c, r)?.hit ?? null;
  else if (to === 'thrown') at = [...c.w.projectiles].reverse().find((x) => x.owner === b.id)?.p ?? null;
  else if (to === 'saved') at = b.saved;
  else if (to === 'anchor') at = b.anchor;
  else if (to === 'last place') at = b.p0;
  else if (to === 'exit') at = c.P.pieces[exitFrom(c, r)]?.exit?.at ?? null;
  if (!at) return;
  if (r.offset) at = mad(at, r.offset.dir(c), r.offset.length(c));
  if (thing === 'anchor') b.anchor = at; else b.saved = at;
}

const exitWay = (c: Ctx): Vec => { for (const i of c.b.inside) { const e = c.P.pieces[i]!.exit; if (e) return forwardOf(e.yaw); } return UP; };

/** The piece whose exit counts: the one the rule belongs to, or the first one you are in that has an exit. */
const exitFrom = (c: Ctx, r: Rule): number => (r.piece >= 0 ? r.piece : c.b.inside.find((j) => c.P.pieces[j]!.exit) ?? -1);

/**
 * Go to the exit of the piece you are in. "turned" 1 maps speed into the entrance to speed out of the exit. The front of the entrance is the side
 * you come from (or look from, when you stand still), because a zone can be entered from both sides.
 */
function through(c: Ctx, r: Rule): boolean {
  const b = c.b, piece = c.P.pieces[exitFrom(c, r)];
  if (!piece?.exit) return false;
  const e = piece.exit, t = Math.min(1, r.n.turned!(c));
  if (t > 0) {
    const own = Number(piece.look.yaw ?? 0), tilt = Number(piece.look.pitch ?? 0), front = forwardOf(own, tilt), going = dot(b.v, front);
    const back = going > 0 || (going === 0 && dot(forwardOf(b.yaw, b.pitch), front) > 0);
    const inYaw = back ? own + Math.PI : own, inN = forwardOf(inYaw, back ? -tilt : tilt), outN = forwardOf(e.yaw, Number(piece.look.exitPitch ?? 0));
    const inR = rightOf(inYaw), outR = rightOf(e.yaw), inU = cross(inR, inN), outU = cross(outR, outN);
    const turned = add(add(mul(outN, -dot(b.v, inN)), mul(outR, -dot(b.v, inR))), mul(outU, dot(b.v, inU)));
    b.v = add(mul(b.v, 1 - t), mul(turned, t));
    const by = t * (e.yaw - inYaw + Math.PI);
    b.yaw += by; b.face += by; // bodies that store one driving speed go where they face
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
