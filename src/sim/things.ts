/** Thrown and placed things: rockets, grenades, stickies, balls. They fly as small boxes and queue a blast when one of their triggers happens. */
import type { Ctx, Program } from '../forms/context';
import { sweep } from './collide';
import { reached } from './time';
import type { Projectile, World } from './types';
import { add, dot, len, mad, mul, unit, vec, UP, ZERO, sub } from './vec';

export function launch(c: Ctx, index: number): void {
  const T = c.P.things[index], b = c.b, w = c.w;
  if (!T) return;
  const mine = w.projectiles.filter((q) => q.thing === index && q.owner === b.id);
  if (mine.length >= T.most) {
    if (T.tooMany === 'new one refused') return;
    if (T.tooMany === 'oldest goes off') explode(c.P, w, mine[0]!, ZERO, -1);
    w.projectiles = w.projectiles.filter((q) => q !== mine[0]);
  }
  const aim = unit(T.aim(c)), v = add(add(mul(aim, T.speed(c)), mul(UP, T.up(c))), mul(b.v, T.inherits(c)));
  const p = add(mad(b.p, UP, T.from(c) * b.height), mul(aim, T.half));
  // The head start is flown, not skipped: a surface in the way stops the thing there, and it hits that surface in its first step.
  const ahead = mul(v, T.prestep(c)), free = len(ahead) > 0 ? sweep(c.P.grid, sub(p, vec(0, T.half, 0)), ahead, T.half, T.half * 2).fraction : 1;
  w.projectiles.push({ id: w.nextId++, thing: index, owner: b.id, p: mad(p, ahead, free), v, born: w.pieceTime, fuseAt: w.pieceTime + T.fuse(c), stuckTo: -1, grip: ZERO, fire: false, strength: b.mem['charge'] ?? 0 });
  if (w.projectiles.length > 200) w.projectiles.shift();
  c.raise('throw');
}

function explode(P: Program, w: World, q: Projectile, normal: { x: number; y: number; z: number }, direct: number): void {
  const T = P.things[q.thing]!, lift = T.rules.find((r) => r.form === 'blast')?.n.lift;
  w.blasts.push({ p: lift ? mad(q.p, normal, lift({ P, w, b: w.bodies[0]!, dt: P.dt, step: P.dt, now: w.yourTime, raise: () => undefined })) : q.p, hit: q.p, thing: q.thing, owner: q.owner, strength: q.strength, direct, feltByYou: false, feltByThings: false });
  w.events.push({ name: 'boom', body: -1, p: q.p });
}

/** dt is the step of everything but you: in slow motion things fly slower and their fuses burn slower. */
export function moveThings(P: Program, w: World, dt: number): void {
  // Things move after the bodies of a step. That is done here at the start of the next one, so their time is still that of the step before.
  const left: Projectile[] = [], now = w.pieceTime - dt;
  for (const q of w.projectiles) {
    const T = P.things[q.thing]!, armed = reached(now, q.born + T.arm);
    if (T.goesOff.has('fuse') && reached(now, q.fuseAt)) { explode(P, w, q, UP, -1); continue; }
    if (q.fire && armed && T.goesOff.has('button')) { explode(P, w, q, UP, -1); continue; }
    q.fire = q.fire && T.goesOff.has('button');
    if (q.stuckTo >= 0) { q.p = add(P.solids[q.stuckTo]!.offset, q.grip); left.push(q); continue; }
    if (T.engine !== 0 && reached(now, q.born + T.engineAfter)) { const s = len(q.v), next = Math.max(0, T.engine > 0 ? Math.max(s, Math.min(T.topSpeed, s + T.engine * dt)) : s + T.engine * dt); if (s > 1e-6) q.v = mul(q.v, next / s); }
    if (T.gravity !== 0) q.v = vec(q.v.x, q.v.y - T.gravity * dt, q.v.z);
    let time = dt, gone = false;
    for (let i = 0; i < 4 && time > 1e-9; i++) {
      const t = sweep(P.grid, sub(q.p, vec(0, T.half, 0)), mul(q.v, time), T.half, T.half * 2);
      q.p = mad(q.p, q.v, time * t.fraction);
      if (!t.solid) break;
      time *= 1 - t.fraction;
      if (T.goesOff.has('contact') && armed) { explode(P, w, q, t.normal, P.pieces[t.solid.piece]?.loose ?? -1); gone = true; break; }
      if (T.sticks) { q.stuckTo = t.solid.id; q.grip = sub(q.p, t.solid.offset); q.v = ZERO; break; }
      const into = dot(q.v, t.normal);
      q.v = mad(q.v, t.normal, -(1 + T.bounce) * into);
      q.v = mul(q.v, Math.max(0, 1 - T.friction));
      if (len(q.v) < 0.02) q.v = ZERO;
      if (T.goesOff.has('rest') && len(q.v) < 0.5) { explode(P, w, q, t.normal, -1); gone = true; break; }
    }
    if (!gone && q.p.y > P.floorY - 50 && w.pieceTime - q.born < 60) left.push(q);
  }
  w.projectiles = left;
}
