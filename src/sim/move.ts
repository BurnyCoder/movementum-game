/**
 * Moving a body through the world and deciding whether it stands. Up to four contacts per step with a crease rule for two surfaces,
 * the scheme of Quake's slide move (PM_SlideMove, https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_slidemove.c, read, not copied).
 * What a contact does to your speed comes from the Hit response settings, never from here.
 */
import type { Ctx } from '../forms/context';
import { settings, type Settings } from '../forms/settings';
import type { Slot } from '../forms/vocabulary';
import { crease, overlaps, sweep, SKIN, type Solid } from './collide';
import { add, dot, flat, flatLen, len, mad, mix, mul, sub, unit, vec, UP, ZERO, type Vec } from './vec';

const own = (c: Ctx, s: Solid): boolean => c.b.id > 0 && c.P.pieces[s.piece]?.loose === c.b.id;
const passes = (c: Ctx) => (s: Solid): boolean => own(c, s) || c.b.ghostUntil > c.w.time;
const kindOf = (n: Vec, steepest: number): 'floor' | 'wall' | 'ceiling' => (n.y >= steepest ? 'floor' : n.y < -0.05 ? 'ceiling' : 'wall');

/** Look for solids the body overlaps and note the deepest one. */
export function stuckCheck(c: Ctx): void {
  const b = c.b, found = b.ghostUntil > c.w.time ? [] : overlaps(c.P.grid, b.p, b.half, b.height, passes(c));
  const deepest = found.reduce<(typeof found)[number] | null>((m, o) => (!m || o.depth > m.depth ? o : m), null);
  const was = b.stuck;
  b.stuck = deepest !== null && deepest.depth > SKIN * 1.5;
  b.depth = deepest?.depth ?? 0;
  if (b.stuck) { b.wayOut = deepest!.out; b.touched = deepest!.solid.id; }
  if (b.stuck && !was) { b.stuckSince = c.w.time; c.raise('stuck'); }
  if (!b.stuck && was) c.raise('unstuck');
}

/** Decide whether the body stands. */
export function groundCheck(c: Ctx, slot: Slot): void {
  const b = c.b, g = settings(c, 'ground', undefined, slot), was = b.standing;
  const forced = b.action && b.action.standing !== 'as measured' ? b.action.standing : g.s.counts!;
  const steepest = g.n.steepest!, reach = Math.max(g.n.probe!, g.n.snapDown!, SKIN * 3);
  let stands = false;
  const t = sweep(c.P.grid, b.p, vec(0, -reach, 0), b.half, b.height, passes(c));
  if (t.solid && t.normal.y >= steepest) {
    const n = t.normal, rel = sub(b.v, t.solid.velocity), away = rel.y * (1 - g.n.alongNormal!) + dot(rel, n) * g.n.alongNormal!;
    const far = t.fraction * reach;
    const near = far <= Math.max(g.n.probe!, SKIN * 3), snap = was && far <= g.n.snapDown! && !(b.v.y > 0 && b.keys !== b.keysBefore);
    const lifting = g.n.liftOff! === Infinity ? b.mem['#jumped'] === c.w.tick : away > g.n.liftOff!;
    if ((near || snap) && !lifting) {
      stands = true;
      if (snap && far > SKIN * 2) b.p = vec(b.p.x, b.p.y - far + SKIN, b.p.z);
      b.floorN = n; b.floorSolid = t.solid.id;
    }
  }
  if (!stands && g.n.snapUp! > 0) { // a floor above the feet counts too: be lifted onto it
    const up = mad(b.p, UP, g.n.snapUp!), d = sweep(c.P.grid, up, vec(0, -g.n.snapUp!, 0), b.half, b.height, passes(c));
    if (d.solid && !d.startsInside && d.normal.y >= steepest && d.fraction < 1) { b.p = mad(up, UP, -g.n.snapUp! * d.fraction); stands = true; b.floorN = d.normal; b.floorSolid = d.solid.id; }
  }
  if (forced === 'always') { stands = true; if (!t.solid) { b.floorN = UP; b.floorSolid = -1; } }
  if (forced === 'never') stands = false;
  b.standing = stands;
  if (stands) {
    if (!was) { b.impact = Math.max(b.impact, -b.v.y); b.groundSince = c.w.time; }
    if (g.f.wipeUp) b.v = vec(b.v.x, 0, b.v.z);
    if (!was) c.raise('land');
  } else if (was) leaveGround(c);
}
/** Leaving the ground remembers how the floor moved, so that the jump of this very tick can still take that speed along. */
export function leaveGround(c: Ctx): void {
  const floor = c.P.solids[c.b.floorSolid]?.velocity;
  if (floor && len(floor) > 0) { c.b.giver = floor; c.b.giverAt = c.w.time; }
  c.b.standing = false; c.b.airSince = c.w.time; c.b.peak = c.b.p.y; c.b.floorSolid = -1; c.raise('takeoff');
}

/** Change speed at a contact according to the Hit response settings. */
function respond(c: Ctx, n: Vec, solid: Solid, steepest: number, S: Settings): void {
  const b = c.b, old = b.v, rel = sub(b.v, solid.velocity), into = -dot(rel, n);
  const kind = kindOf(n, steepest);
  b.hitN = n; b.touched = solid.id; b.contacts++;
  if (kind === 'wall') { b.wallN = n; b.touchWall = true; } else if (kind === 'ceiling') b.touchCeiling = true;
  if (into > 0) {
    const way = S.n.upward! > 0 ? unit(mix(n, UP, S.n.upward!)) : n;
    let v = mad(old, way, S.n.bounce! * into);
    if (S.n.lossAlong! > 0) { const t = mad(v, n, -dot(v, n)), s = len(t); if (s > 0) v = mad(v, t, -Math.min(s, S.n.lossAlong! * into) / s); }
    if (S.n.givenBack! > 0) { // Quake 3 stretches the clipped speed back to its old length; "old way" 1 restores the old velocity instead
      const l = len(v), stretched = l > 1e-9 ? mul(v, len(old) / l) : v;
      v = mix(v, mix(stretched, old, S.n.oldWay!), S.n.givenBack!);
    }
    b.v = v;
    b.impact = into; b.lost = Math.max(0, len(old) - len(v));
    if (dot(b.carry, n) < 0) b.carry = mad(b.carry, n, -dot(b.carry, n));
    if (b.id === 0) c.w.ledger['#contact'] = (c.w.ledger['#contact'] ?? 0) + len(v) - len(old);
  }
  c.raise('hit');
  c.raise(kind === 'wall' ? 'wall' : kind === 'ceiling' ? 'ceiling' : 'x:floor');
  bump(c, solid, n, into);
}

/** A loose thing that is hit gets its share of the momentum, as in an inelastic collision. */
function bump(c: Ctx, solid: Solid, n: Vec, into: number): void {
  const id = c.P.pieces[solid.piece]?.loose ?? -1, other = id >= 0 ? c.w.bodies.find((q) => q.id === id) : undefined;
  if (!other || into <= 0 || n.y > 0.7) return;
  other.v = mad(other.v, n, (-into * c.b.mass) / (c.b.mass + other.mass));
}

export function moveBody(c: Ctx, runSubstep: () => void): void {
  const b = c.b, whole = c.dt, clock = settings(c, 'clock'), steep = settings(c, 'ground').n.steepest!;
  const start = b.p;
  b.touchWall = b.touchCeiling = false; b.contacts = 0;
  const speed = len(add(b.v, b.carry)), byTravel = clock.n.travel! === Infinity ? 1 : Math.floor((speed * whole) / clock.n.travel!) + 1;
  const steps = Math.min(1000, Math.max(Math.round(clock.n.substeps!), byTravel));
  for (let i = 0; i < steps; i++) {
    c.dt = whole / steps;
    runSubstep();
    slide(c, c.dt * clock.n.moving!, steep);
  }
  c.dt = whole;
  const real = mul(sub(b.p, start), 1 / whole), S = settings(c, 'hit', 'any');
  b.moved = len(real); b.travelled += len(sub(b.p, start));
  if (S.n.readBack! > 0 && b.contacts > 0 || S.n.readBack! > 0 && b.stuck) b.v = mix(b.v, sub(real, b.carry), Math.min(1, S.n.readBack!));
  b.carry = ZERO;
  if (clock.n.gridSpeed! > 0) { const g = clock.n.gridSpeed!; b.v = vec(Math.round(b.v.x / g) * g, Math.round(b.v.y / g) * g, Math.round(b.v.z / g) * g); }
  if (clock.n.gridPlace! > 0) { const g = clock.n.gridPlace!; b.p = vec(Math.round(b.p.x / g) * g, b.p.y, Math.round(b.p.z / g) * g); }
  const big = clock.n.largestSpeed!;
  if (big !== Infinity) b.v = vec(hold(b.v.x, big, clock.s.beyond!), hold(b.v.y, big, clock.s.beyond!), hold(b.v.z, big, clock.s.beyond!));
}
/** A number that can only hold values up to a limit either stops there or wraps round to the other end, like a full counter. */
const hold = (x: number, big: number, beyond: string): number => (beyond === 'wrap' ? x - 2 * big * Math.floor((x + big) / (2 * big)) : Math.max(-big, Math.min(big, x)));

function slide(c: Ctx, time: number, steepest: number): void {
  const b = c.b, begin = b.p, skip = passes(c), full = time, planes: Vec[] = [];
  const any = settings(c, 'hit', 'any');
  if (b.stuck) {
    b.v = mul(b.v, any.n.whenStuck!);
    if (any.s.blocked === 'stay') return;
  }
  if (any.f.restStill && b.standing && flatLen(b.v) < 1e-9 && flatLen(b.carry) < 1e-9) return;
  if (any.s.collide === 'end point only') {
    b.p = mad(b.p, add(b.v, b.carry), time);
    for (let i = 0; i < 4; i++) {
      const o = overlaps(c.P.grid, b.p, b.half, b.height, skip).sort((p, q) => p.depth - q.depth)[0];
      if (!o || o.depth > b.half) break;
      const S = settings(c, 'hit', kindOf(o.out, steepest));
      b.p = S.s.blocked === 'stay' ? begin : mad(b.p, o.out, o.depth + SKIN);
      respond(c, o.out, o.solid, steepest, S);
      if (S.s.blocked === 'stay') return;
    }
    return;
  }
  for (let i = 0; i < 5 && time > 0; i++) {
    const vel = add(b.v, b.carry), d = mul(vel, time);
    if (len(d) < 1e-9) return;
    const t = sweep(c.P.grid, b.p, d, b.half, b.height, skip);
    if (t.fraction > 0) b.p = mad(b.p, d, t.fraction);
    if (!t.solid) return;
    const kind = kindOf(t.normal, steepest), S = settings(c, 'hit', kind), rest = time * (1 - t.fraction);
    if (kind === 'wall' && b.standing && S.n.stepUp! > 0 && climbStep(c, mul(vel, rest), S.n.stepUp!, steepest, skip)) return;
    respond(c, t.normal, t.solid, steepest, S);
    if (S.s.blocked === 'stay') { b.p = begin; return; }
    time = S.s.slideUses === 'whole step' ? full : rest;
    for (const m of planes) if (dot(add(b.v, b.carry), m) < -1e-9) { // two surfaces: only the way along both is left
      const along = crease(t.normal, m), v = add(b.v, b.carry), keep = mul(along, dot(v, along));
      b.v = planes.length > 1 && planes.some((q) => dot(keep, q) < -1e-9) ? ZERO : keep;
      b.carry = ZERO;
    }
    planes.push(t.normal);
  }
}

/** Climb a low ledge without a jump: up, forward, down. Kept only if it ends on ground you can stand on and gets further. */
function climbStep(c: Ctx, d: Vec, height: number, steepest: number, skip: (s: Solid) => boolean): boolean {
  const b = c.b, up = sweep(c.P.grid, b.p, vec(0, height, 0), b.half, b.height, skip), raised = mad(b.p, UP, height * up.fraction);
  const ahead = flat(d), f = sweep(c.P.grid, raised, ahead, b.half, b.height, skip);
  if (f.fraction * flatLen(ahead) < 1e-4) return false;
  const over = mad(raised, ahead, f.fraction), down = sweep(c.P.grid, over, vec(0, -height * up.fraction - SKIN, 0), b.half, b.height, skip);
  if (!down.solid || down.normal.y < steepest) return false;
  b.p = mad(over, UP, (-height * up.fraction - SKIN) * down.fraction);
  if (f.solid) respond(c, f.normal, f.solid, steepest, settings(c, 'hit', 'wall'));
  return true;
}
