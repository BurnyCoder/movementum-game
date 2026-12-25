/**
 * Moving a body through the world and deciding whether it stands. Up to five contacts per step (four in end-point mode) with a crease rule for two surfaces,
 * the scheme of Quake's slide move (PM_SlideMove, https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_slidemove.c, read, not copied).
 * What a contact does to your speed comes from the Hit response settings, never from here.
 */
import type { Ctx, Program } from '../forms/context';
import { settings, type Settings } from '../forms/settings';
import type { Slot } from '../forms/vocabulary';
import { crease, overlaps, sweep, SKIN, type Solid } from './collide';
import { begin, reached } from './time';
import { SPEED_LIMIT, type Body } from './types';
import { add, dot, flat, flatLen, len, mad, mix, mul, sub, unit, vec, UP, ZERO, type Vec } from './vec';

const own = (c: Ctx, s: Solid): boolean => c.b.id > 0 && c.P.pieces[s.piece]?.loose === c.b.id;
/** Which solids the body moves through right now: its own, and those that a Place rule told it to ignore for a while. */
const passes = (c: Ctx): ((s: Solid) => boolean) => (settings(c, 'hit', 'any').s.collide === 'nothing' ? () => true : (s) => own(c, s) || (!reached(c.now, c.b.ghostUntil) && (c.b.ghostPiece < 0 || s.piece === c.b.ghostPiece)));
const kindOf = (n: Vec, steepest: number): 'floor' | 'wall' | 'ceiling' => (n.y >= steepest ? 'floor' : n.y < -0.05 ? 'ceiling' : 'wall');

/** Look for solids the body overlaps and note the deepest one. */
export function stuckCheck(c: Ctx): void {
  const b = c.b, found = overlaps(c.P.grid, b.p, b.half, b.height, passes(c));
  const deepest = found.reduce<(typeof found)[number] | null>((m, o) => (!m || o.depth > m.depth ? o : m), null);
  const was = b.stuck;
  b.stuck = deepest !== null && deepest.depth > SKIN * 1.5;
  b.depth = deepest?.depth ?? 0;
  if (b.stuck) { b.wayOut = deepest!.out; b.touched = deepest!.solid.id; }
  if (b.stuck && !was) {
    b.stuckSince = c.now; c.raise('stuck');
    if (len(deepest!.solid.velocity) > 0) touch(c, deepest!.out, deepest!.solid, settings(c, 'ground').n.steepest!); // it ran into you, not you into it
  }
  if (!b.stuck && was) c.raise('unstuck');
}

/** Decide whether the body stands. */
export function groundCheck(c: Ctx, slot: Slot): void {
  const b = c.b, g = settings(c, 'ground', undefined, slot), was = b.standing;
  const forced = b.action && b.action.standing !== 'as measured' ? b.action.standing : g.s.counts!;
  const steepest = g.n.steepest!, reach = Math.max(g.n.probe!, g.n.snapDown!, SKIN * 3);
  let stands = false;
  // The probe starts a hair above the feet, so that a body that sinks into its floor by a rounding error still finds it.
  const hair = SKIN * 2, t = sweep(c.P.grid, mad(b.p, UP, hair), vec(0, -reach - hair, 0), b.half, b.height, passes(c));
  if (t.solid && t.normal.y >= steepest) {
    const n = t.normal, rel = sub(b.v, t.solid.velocity), away = rel.y * (1 - g.n.alongNormal!) + dot(rel, n) * g.n.alongNormal!;
    const far = Math.max(0, t.fraction * (reach + hair) - hair);
    const near = far <= Math.max(g.n.probe!, SKIN * 3), snap = was && far <= g.n.snapDown!;
    const lifting = g.n.liftOff! === Infinity ? b.mem['#jumped'] === c.now : away > g.n.liftOff!;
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
  if (forced === 'always' && b.mem['#jumped'] !== c.now) { // even then a jump of this very step takes you off the ground
    stands = true; if (!t.solid) { b.floorN = UP; b.floorSolid = -1; } }
  if (forced === 'never') stands = false;
  b.standing = stands;
  if (stands) {
    if (!was) { b.impact = Math.max(b.impact, -b.v.y); b.groundSince = c.now; }
    if (g.f.wipeUp) b.v = vec(b.v.x, 0, b.v.z);
    if (!was) c.raise('land');
  } else if (was) leaveGround(c);
}
/** Leaving the ground remembers how the floor moved, so that the jump of this very tick can still take that speed along. */
export function leaveGround(c: Ctx): void {
  const floor = c.P.solids[c.b.floorSolid]?.velocity;
  if (floor && len(floor) > 0) { c.b.giver = floor; c.b.giverAt = c.now; }
  c.b.standing = false; c.b.airSince = c.now; c.b.highest = c.b.p.y; c.b.floorSolid = -1; c.raise('takeoff');
}

/** Remember a contact and tell the rules. */
function touch(c: Ctx, n: Vec, solid: Solid, steepest: number): void {
  const b = c.b, kind = kindOf(n, steepest);
  b.hitN = n; b.touched = solid.id; b.contacts++;
  if (kind === 'wall') { b.wallN = n; b.touchWall = true; } else if (kind === 'ceiling') b.touchCeiling = true;
  tell(c, 'hit'); tell(c, kind === 'wall' ? 'wall' : kind === 'ceiling' ? 'ceiling' : 'x:floor');
}
/** Your own speed, put aside while your time stands still and only what carries you moves you. The rules that a contact starts see this speed and may change it. */
let aside: Vec | null = null;
function tell(c: Ctx, name: string): void {
  const own = aside, moving = c.b.v;
  if (own) { c.b.v = own; aside = null; }
  c.raise(name);
  if (own) { aside = c.b.v; c.b.v = moving; }
}

/** Keep your speed below the largest one allowed, and remember what reached it first, to show it to you. */
export function limitSpeed(c: Ctx, source: string): void {
  const speed = len(c.b.v);
  if (speed > SPEED_LIMIT) { c.b.v = mul(c.b.v, SPEED_LIMIT / speed); c.w.runaway ??= source; }
}

/** The solids of a loose thing are where it is and as fast as it looks to somebody who sees it at this pace. */
export function placeSolids(P: Program, b: Body, pace: number): void {
  for (const piece of P.moving) if (piece.loose === b.id) for (const s of piece.solids) { s.offset = b.p; s.velocity = mul(b.v, pace); }
}

/** Change speed at a contact according to the Hit response settings. */
function respond(c: Ctx, n: Vec, solid: Solid, steepest: number, S: Settings): void {
  const b = c.b, old = b.v, rel = sub(b.v, solid.velocity), into = -dot(rel, n), other = looseThing(c, solid, n);
  if (into > 0) {
    const way = S.n.upward! > 0 ? unit(mix(n, UP, S.n.upward!)) : n;
    let v = mad(old, way, (S.n.bounce! * into) / Math.max(0.05, dot(way, n))); // divided, so that a push that leans upwards still clears the surface
    if (S.n.lossAlong! > 0) { const t = mad(v, n, -dot(v, n)), s = len(t); if (s > 0) v = mad(v, t, -Math.min(s, S.n.lossAlong! * into) / s); }
    if (S.n.givenBack! > 0) { // Quake 3 stretches the clipped speed back to its old length; the share that keeps its old way is paid at the end of the move
      const l = len(v), stretched = l > 1e-9 ? mul(v, len(old) / l) : v;
      v = mix(v, stretched, S.n.givenBack! * (1 - S.n.oldWay!));
      owed = Math.max(owed, S.n.givenBack! * S.n.oldWay!);
    }
    // Up to here the surface did not give way. Between two loose things both do, each by the share of the other's mass, so that their momentum stays the same.
    if (other && b.id > 0) v = mix(old, v, other.mass / (b.mass + other.mass));
    b.v = v;
    limitSpeed(c, '#contact'); // many contacts in one step may each make you faster
    v = b.v;
    b.impact = into; b.lost = Math.max(0, len(old) - len(v));
    if (dot(b.carry, n) < 0) b.carry = mad(b.carry, n, -dot(b.carry, n));
    if (b.id === 0 && !aside) c.w.ledger['#contact'] = (c.w.ledger['#contact'] ?? 0) + len(v) - len(old); // a speed that is put aside comes back unchanged
    if (other) bump(c, other, b.id > 0 ? mul(sub(old, v), b.mass / other.mass) : mul(n, (-into * b.mass) / (b.mass + other.mass)));
  } else { // only what carries you goes into the surface: it takes you along it
    const press = dot(add(rel, b.carry), n);
    if (press < 0) b.carry = mad(b.carry, n, -press);
  }
  touch(c, n, solid, steepest);
}
/** Share of the speed from before the move that a wall gives back when the move is over (PM_SlideMove restores "primal_velocity" there). */
let owed = 0;

/** The loose thing that a solid belongs to, if it gives way. One that carries you from below does not. */
function looseThing(c: Ctx, solid: Solid, n: Vec): Body | undefined {
  const id = c.P.pieces[solid.piece]?.loose ?? -1;
  return id >= 0 && n.y <= 0.7 ? c.w.bodies.find((q) => q.id === id) : undefined;
}
/**
 * A loose thing that is hit gets its share of the momentum, as in an inelastic collision. (You yourself stop at it as at a wall: most games with crates do
 * that.) Its solids get the new speed at once, or the next contact of the same step, or of the next saved-up step, would push it from its old speed again.
 */
function bump(c: Ctx, other: Body, dv: Vec): void { other.v = add(other.v, dv); placeSolids(c.P, other, c.b.id > 0 ? 1 : c.w.pace); }

export function moveBody(c: Ctx, runSubstep: () => void): void {
  const b = c.b, whole = c.dt, clock = settings(c, 'clock'), steep = settings(c, 'ground').n.steepest!;
  const start = b.p, own = whole * clock.n.moving!; // the time your own motion gets
  b.touchWall = b.touchCeiling = false; b.contacts = 0;
  for (const r of c.P.sets[b.set]!.settings.hit) if (!r.tick) begin(b.rules[r.index]!, c.now); // or the time span for walls would wait for the first wall
  if (b.stuck) stuckCheck(c); // a push-out earlier in this tick may have freed you
  // What carries you does so at its own pace, however slowly you move yourself. While your own time stands still, only that moves you.
  const quicker = own > 0 ? whole / own : 1, still = own <= 0;
  b.carry = mul(b.carry, quicker);
  const speed = len(add(b.v, b.carry)), byTravel = clock.n.travel! === Infinity ? 1 : Math.floor((still ? len(b.carry) * whole : speed * own) / clock.n.travel!) + 1;
  const steps = Math.min(1000, Math.max(Math.round(clock.n.substeps!), byTravel));
  let carried = b.carry;
  for (let i = 0; i < steps; i++) {
    c.dt = whole / steps;
    b.carry = carried; // what a rule adds in one substep moves you in this one only
    runSubstep();
    const more = b.carry !== carried;
    if (more) b.carry = mad(carried, sub(b.carry, carried), quicker);
    const old = b.v; owed = 0;
    if (still && len(b.carry) > 0) { aside = b.v; b.v = ZERO; slide(c, whole / steps, whole, steep); b.v = aside; aside = null; owed = 0; }
    slide(c, own / steps, own, steep);
    if (owed > 0) { const s = len(b.v); b.v = mix(b.v, old, owed); limitSpeed(c, '#contact'); if (b.id === 0) c.w.ledger['#contact'] = (c.w.ledger['#contact'] ?? 0) + len(b.v) - s; }
    if (!more) carried = b.carry; // a surface may have taken a part of it
  }
  c.dt = whole;
  const real = mul(sub(b.p, start), 1 / whole), S = settings(c, 'hit', 'any');
  b.moved = len(real); b.travelled += len(sub(b.p, start));
  if (S.n.readBack! > 0 && own > 0 && (b.contacts > 0 || b.stuck)) b.v = mix(b.v, sub(mul(real, quicker), b.carry), Math.min(1, S.n.readBack!)); // your speed is what the move was in your own time
  b.carry = ZERO;
  if (clock.n.gridSpeed! > 0) { const g = clock.n.gridSpeed!, round = clock.s.gridWay === 'toward zero' ? Math.trunc : Math.round; b.v = vec(round(b.v.x / g) * g, round(b.v.y / g) * g, round(b.v.z / g) * g); }
  if (clock.n.gridPlace! > 0) { const g = clock.n.gridPlace!; b.p = vec(Math.round(b.p.x / g) * g, b.p.y, Math.round(b.p.z / g) * g); }
  const big = clock.n.largestSpeed!;
  if (big !== Infinity) b.v = vec(hold(b.v.x, big, clock.s.beyond!), hold(b.v.y, big, clock.s.beyond!), hold(b.v.z, big, clock.s.beyond!));
}
/** A number that can only hold values up to a limit either stops there or wraps round to the other end, like a full counter. */
const hold = (x: number, big: number, beyond: string): number => (beyond === 'wrap' ? x - 2 * big * Math.floor((x + big) / (2 * big)) : Math.max(-big, Math.min(big, x)));

/** One substep of the move. "tick" is the time of all of them together. */
function slide(c: Ctx, time: number, tick: number, steepest: number): void {
  const b = c.b, begin = b.p, skip = passes(c), full = time, planes: Vec[] = [];
  const any = settings(c, 'hit', 'any');
  if (b.stuck) {
    b.v = mul(b.v, any.n.whenStuck!);
    if (any.s.blocked === 'stay') return;
  }
  if (any.n.edgeDrop! !== Infinity && !floorBelow(c, mad(b.p, flat(add(b.v, b.carry)), time), any.n.edgeDrop!)) { b.v = vec(0, b.v.y, 0); b.carry = ZERO; tell(c, 'x:edge'); }
  if (any.f.restStill && b.standing && flatLen(b.v) < 1e-9 && flatLen(b.carry) < 1e-9) { // no move, but the floor still answers to a fall (PM_WalkMove clips first and returns then)
    const floor = c.P.solids[b.floorSolid];
    if (floor && dot(sub(b.v, floor.velocity), b.floorN) < -1e-6) respond(c, b.floorN, floor, steepest, settings(c, 'hit', 'floor'));
    return;
  }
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
    // A body that moves perfectly level (a walker whose upward speed is wiped on the ground) climbs slopes the same way, so that walking uphill does
    // not eat its speed. As in Source's StepMove, the upward speed is the one that sliding along the slope would give, so a fast run up a ramp still
    // throws you off its end. Bodies that gravity presses into the slope (cars, balls) slide on it instead: that is what pulls them downhill.
    if (b.standing && S.n.stepUp! > 0 && (kind === 'wall' || (kind === 'floor' && Math.abs(vel.y) < 1e-6)) && climbStep(c, mul(vel, rest), S.n.stepUp!, steepest, skip)) {
      if (kind === 'floor') { const before = len(b.v); b.v = vec(b.v.x, mad(b.v, t.normal, -dot(b.v, t.normal)).y, b.v.z); if (S.s.uphill === 'total speed kept') b.v = mul(unit(b.v), before); }
      return;
    }
    respond(c, t.normal, t.solid, steepest, S);
    if (S.s.blocked === 'stay') { b.p = begin; return; }
    time = S.s.slideUses === 'whole step' ? full : S.s.slideUses === 'whole tick' ? tick : rest;
    for (const m of planes) if (dot(m, t.normal) < 0.9999 && dot(add(b.v, b.carry), m) < -1e-9) { // two surfaces: only the way along both is left
      const along = crease(t.normal, m), keep = mul(along, dot(add(b.v, b.carry), along)), shut = planes.length > 1 && planes.some((q) => dot(keep, q) < -1e-9);
      b.v = shut ? ZERO : mul(along, dot(b.v, along)); // what carries you stays apart, so that it does not become your own speed
      b.carry = shut ? ZERO : mul(along, dot(b.carry, along));
    }
    if (S.n.bounce! < 1.05) planes.push(t.normal); // after a real bounce you are on your way out, so that surface no longer limits you
  }
}

/** Is there any floor at most this far below that place? */
const floorBelow = (c: Ctx, at: Vec, far: number): boolean => sweep(c.P.grid, mad(at, UP, SKIN * 2), vec(0, -far - SKIN * 4, 0), c.b.half, c.b.height, passes(c)).solid !== null;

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
