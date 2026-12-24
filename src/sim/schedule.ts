/**
 * One tick of the world: movers, then thrown things, then each body goes through the named slots in order.
 * Rules never call each other; they raise events, and rules that listen run at once or in their own slot.
 */
import type { Ctx, Program, Rule } from '../forms/context';
import { action, endAction, endBeside, fitHeight, muted } from '../forms/action';
import { blast } from '../forms/blast';
import { carry } from '../forms/carry';
import { kick } from '../forms/kick';
import { memory } from '../forms/memory';
import { place } from '../forms/place';
import { pull } from '../forms/pull';
import { forwardOf } from '../forms/readings';
import { settings } from '../forms/settings';
import { spring } from '../forms/spring';
import { turn } from '../forms/turn';
import { KEYS, SLOTS, type Slot } from '../forms/vocabulary';
import { groundCheck, leaveGround, moveBody, stuckCheck } from './move';
import { launch, moveThings } from './things';
import { readControls } from './controls';
import { overlaps, pointInside } from './collide';
import { SPEED_LIMIT, type Body, type Input, type World } from './types';
import { add, dot, isFinite3, len, mad, mul, vec, UP, ZERO } from './vec';

const RUN: Partial<Record<Rule['form'], (c: Ctx, r: Rule, k: number) => void>> = { pull, kick, turn, memory, blast, spring, carry, place, action };
/** Rules may trigger rules, but only this many times per tick, so that a loop cannot hang the game. */
const MOST_EVENTS = 300;
let eventsLeft = MOST_EVENTS;

export function step(P: Program, w: World, input: Input): void {
  w.tick++; w.time += P.dt; w.events = [];
  const player = w.bodies[0]!, c0 = context(P, w, player);
  const clock = settings(c0, 'clock');
  w.pieceTime += P.dt * clock.n.world!;
  if (w.movers.length) P.pieces.forEach((piece) => {
    if (piece.mover < 0 || !piece.motion) return;
    const m = piece.motion(w.pieceTime), slow = clock.n.world!;
    w.movers[piece.mover] = { offset: m.offset, velocity: mul(m.velocity, slow) };
  });
  syncSolids(P, w);
  moveThings(P, w, P.dt * clock.n.world!);
  // Blasts set off from here on (an oldest sticky that has to go, for example) wait for the next tick, so that every body feels them once.
  const due = (w.due = w.blasts.length);
  for (const b of w.bodies) if (b.id > 0 && clock.n.world! > 0) runBody(P, w, b, { keys: 0, yaw: b.yaw, pitch: 0 });
  syncSolids(P, w);
  // Saved-up time: while the clock's "hold" conditions are true, ticks are banked; afterwards several are used at once.
  const seen = player.keys;
  player.keys = input.keys; // so that a key can hold the time and let it go again
  const holding = P.sets[0]!.settings.clock.find((r) => r.hold?.(c0));
  player.keys = seen;
  if (holding && clock.n.bank! > 0) { w.bank = Math.min(clock.n.bank!, w.bank + 1); return; }
  const runs = Math.min(w.bank + 1, Math.max(1, Math.round(clock.n.spend!)));
  w.bank += 1 - runs;
  for (let i = 0; i < runs; i++) runBody(P, w, player, input);
  w.blasts = w.blasts.slice(due);
}

export function context(P: Program, w: World, b: Body): Ctx {
  const c: Ctx = { P, w, b, dt: P.dt, raise: (name) => raise(c, name) };
  return c;
}

/** Solids of movers and loose things follow their state. */
export function syncSolids(P: Program, w: World): void {
  if (w.movers.length === 0 && w.bodies.length === 1) return;
  for (const piece of P.pieces) {
    if (piece.mover >= 0) for (const s of [...piece.solids, ...piece.zone]) { s.offset = w.movers[piece.mover]!.offset; s.velocity = add(w.movers[piece.mover]!.velocity, (piece.look.flow as typeof ZERO | undefined) ?? ZERO); }
    if (piece.loose >= 0) { const b = w.bodies.find((q) => q.id === piece.loose); if (b) for (const s of piece.solids) { s.offset = b.p; s.velocity = b.v; } }
  }
}

function runBody(P: Program, w: World, b: Body, input: Input): void {
  const c = context(P, w, b);
  eventsLeft = MOST_EVENTS;
  b.p0 = b.p; b.v0 = b.v; b.carry = ZERO; b.impact = 0; b.lost = 0;
  if (P.memory > 0) { b.past.push(b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z); if (b.past.length > 6 * P.memory) b.past.splice(0, b.past.length - 6 * P.memory); }
  for (const slot of SLOTS) {
    if (slot === 'input') { readControls(c, input); rebuild(c); keyEvents(c); }
    if (slot === 'timers') timers(c);
    if (slot === 'blast') blasts(c);
    if (slot === 'stuck') stuckCheck(c);
    if (slot === 'ground' || slot === 'landing') groundCheck(c, slot);
    if (slot === 'before move') { payments(c); rebuild(c); }
    if (slot === 'move') { moveBody(c, () => runSlot(c, 'move', 'substep')); if (P.lock) { b.p = vec(b.p.x, b.p.y, 0); b.v = vec(b.v.x, b.v.y, 0); } }
    if (slot === 'after move') { zones(c); if (P.signed) b.drive = dot(b.v, forwardOf(b.face)); }
    runSlot(c, slot, 'tick');
  }
  if (!b.standing) b.highest = Math.max(b.highest, b.p.y);
  b.tilt += b.tiltRate * P.dt;
  safety(c);
}

/** Bodies that store one signed speed get their flat velocity rebuilt from it when they turn and just before moving. */
function rebuild(c: Ctx): void {
  if (!c.P.signed || c.b.id > 0) return;
  const f = forwardOf(c.b.face);
  c.b.v = vec(f.x * c.b.drive, c.b.v.y, f.z * c.b.drive);
}

function keyEvents(c: Ctx): void {
  const change = c.b.keys ^ c.b.keysBefore;
  if (change) KEYS.forEach((k, i) => {
    if (!(change & (1 << i))) return;
    const down = (c.b.keys & (1 << i)) !== 0;
    c.raise(`${down ? 'press' : 'release'}:${k}`);
    if (k === 'load' && down) c.raise('load');
    if (k === 'pause') c.raise(down ? 'pause' : 'resume');
  });
}
function timers(c: Ctx): void {
  const a = c.b.action;
  for (const [name, x] of Object.entries(c.b.also)) {
    if (c.w.time - x.since >= x.longest) endBeside(c, name);
    else for (const [tag, f] of c.P.sets[c.b.set]!.all[x.rule]?.mutes ?? []) x.mutes[tag] = f(c);
  }
  if (a && c.w.time - a.since >= a.longest) { endAction(c); return; }
  if (a) for (const [tag, f] of c.P.sets[c.b.set]!.all.find((r) => r.index === a.rule)?.mutes ?? []) a.mutes[tag] = f(c);
  fitHeight(c);
}
/** Each blast passes through all blast rules of its thing, then the body hears about it. */
function blasts(c: Ctx): void {
  for (const q of c.w.blasts.slice(0, c.w.due)) {
    const T = c.P.things[q.thing]!, b = c.b;
    b.blastFrom = q.p; b.blastHit = q.hit; b.blastSource = q.thing;
    b.blastDistance = q.direct === b.id ? 0 : len(mad(q.p, b.p, -1));
    if (len(mad(mad(b.p, UP, b.height / 2), q.p, -1)) > T.reach(c) + b.height) continue;
    b.mem['blast strength'] = q.strength;
    const before = len(b.v), was = b.v;
    for (const r of T.rules) if ((r.target !== 'self' || q.owner === b.id) && r.test(c)) RUN[r.form]?.(c, r, r.k(c));
    credit(c, T.key, before);
    if (b.v !== was) c.raise('blast');
  }
}
function payments(c: Ctx): void {
  const b = c.b;
  if (!b.payments.length) return;
  for (const p of b.payments) { const before = len(b.v); b.v = add(b.v, p.dv); credit(c, p.source, before); }
  b.payments = b.payments.flatMap((p) => (p.left > 1 ? [{ ...p, left: p.left - 1 }] : []));
}

/** Which zones the body is inside of, and which solid pieces it touches. Raises enter and leave events with the pieces' tags. */
function zones(c: Ctx): void {
  const b = c.b, now: number[] = [];
  for (const i of c.P.zoned) if (c.P.pieces[i]!.zone.some((z) => meets(c, z))) now.push(i);
  for (const j of [b.floorSolid, b.contacts > 0 || b.stuck ? b.touched : -1]) if (j >= 0) { const i = c.P.solids[j]!.piece; if (!now.includes(i)) now.push(i); }
  const old = b.inside;
  for (const i of old) if (!now.includes(i)) { raisePiece(c, 'leave', i); }
  b.inside = now;
  for (const i of now) if (!old.includes(i)) raisePiece(c, 'enter', i);
}
const raisePiece = (c: Ctx, what: string, i: number): void => { c.raise(`${what}:#${i}`); for (const t of c.P.pieces[i]!.tags) c.raise(`${what}:${t}`); };
/** A zone counts when it holds the middle of the body or overlaps it. */
function meets(c: Ctx, z: Ctx['P']['solids'][number]): boolean {
  const b = c.b;
  if (b.p.x + b.half < z.min.x + z.offset.x || b.p.x - b.half > z.max.x + z.offset.x || b.p.y > z.max.y + z.offset.y || b.p.y + b.height < z.min.y + z.offset.y || b.p.z + b.half < z.min.z + z.offset.z || b.p.z - b.half > z.max.z + z.offset.z) return false;
  // The last height is the middle of the zone, so that thin layers are noticed too.
  const thin = Math.min(b.height, Math.max(0, (z.min.y + z.max.y) / 2 + z.offset.y - b.p.y));
  return [0.05 * b.height, 0.5 * b.height, 0.95 * b.height, thin].some((h) => pointInside(z, mad(b.p, UP, h)));
}

/** Tell every rule that listens. Rules without a wait run at once; the others keep a due time. */
export function raise(c: Ctx, name: string): void {
  if (eventsLeft-- <= 0) return;
  const b = c.b, now = c.w.time;
  b.seen[name] = now;
  if (b.id === 0) c.w.events.push({ name, body: b.id, p: b.p });
  // A jump uses up the grace time ("late") of every waiting press, otherwise a second tap would jump again from the same take-off.
  if (name === 'jump') { b.mem['#jumped'] = c.w.tick; if (b.standing) leaveGround(c); for (const st of b.rules) st.okAt = -1e5; }
  if (name.startsWith('throw:')) launch(c, Number(name.slice(6)));
  if (name.startsWith('x:fire#')) for (const q of c.w.projectiles) if (q.owner === b.id && q.thing === Number(name.slice(7))) q.fire = true;
  for (const r of c.P.sets[b.set]!.hearing(name)) {
    const st = b.rules[r.index]!;
    if (r.uses !== null && r.refill.includes(name)) st.usesLeft = r.uses;
    if (r.reset.includes(name)) { st.readyAt = 0; st.clock = 0; }
    if (r.tick || !r.on.includes(name)) continue;
    if (r.piece >= 0 && !name.includes('#') && !b.inside.includes(r.piece)) continue;
    const at = now + r.delay(c), lasts = r.lasts(c);
    if (lasts > 0) st.windowEnd = at + lasts;
    if (r.atOnce) { if (r.test(c)) fire(c, r); }
    else if (lasts === 0) st.due.push(at);
    else st.due = [at];
  }
}

function runSlot(c: Ctx, slot: Slot, each: 'tick' | 'substep'): void {
  for (const r of c.P.sets[c.b.set]!.inSlot(slot, each)) attempt(c, r);
}

/** Should this rule run in this slot now? Ordinary rules: yes, on their own clock. Event rules: while due or inside their window. */
function attempt(c: Ctx, r: Rule): void {
  const st = c.b.rules[r.index]!, now = c.w.time, late = r.late(c);
  const ok = r.test(c);
  if (ok) st.okAt = now;
  const usable = ok || (late > 0 && now - st.okAt <= late);
  if (r.tick) {
    const every = r.every(c);
    if (every > 0) {
      st.clock += c.dt;
      if (st.clock < every - 1e-9) return;
      st.clock -= every;
      const dt = c.dt; c.dt = every;
      if (usable) fire(c, r);
      c.dt = dt;
    } else if (usable) fire(c, r);
    return;
  }
  if (st.windowEnd >= now && st.due.length && st.due[0]! <= now) { if (usable) fire(c, r); return; }
  if (r.lasts(c) > 0) return;
  const early = r.early(c), waiting: number[] = [];
  let done = false;
  for (const t of st.due) {
    if (t > now + 1e-9) waiting.push(t);
    else if (!done && usable) { done = true; fire(c, r); }
    else if (!usable && now - t < early) waiting.push(t);
  }
  st.due = waiting;
}

/** Run a rule for real: check uses, cooldown and mutes, apply it, keep the books, raise what follows. */
function fire(c: Ctx, r: Rule): void {
  const b = c.b, st = b.rules[r.index]!, run = RUN[r.form];
  if (!run || c.w.time < st.readyAt - 1e-9 || st.usesLeft <= 0) return;
  const k = r.k(c) * muted(b, r.tag);
  if (k === 0) return;
  const before = len(b.v), old = b.v, drive = b.drive, face = b.face, count = Math.min(500, Math.max(1, Math.round(r.repeat(c))));
  const was = r.keepIf ? r.keepIf[0](c) : 0;
  for (let i = 0; i < count; i++) run(c, r, k);
  if (c.P.signed && b.id === 0) { if (b.drive !== drive || b.face !== face) rebuild(c); else if (b.v !== old) b.drive = dot(b.v, forwardOf(b.face)); }
  if (r.keepIf && (r.keepIf[1] === 'up' ? r.keepIf[0](c) < was : r.keepIf[0](c) > was)) { b.v = old; return; }
  if (!isFinite3(b.v)) b.v = old;
  if (len(b.v) > SPEED_LIMIT) { b.v = mul(b.v, SPEED_LIMIT / len(b.v)); c.w.runaway ??= r.key; }
  credit(c, r.key, before);
  st.readyAt = c.w.time + r.cooldown(c);
  if (r.uses !== null) st.usesLeft--;
  for (const e of r.then) c.raise(e);
}
function credit(c: Ctx, key: string, before: number): void {
  if (c.b.id !== 0) return;
  const d = len(c.b.v) - before;
  if (d !== 0) c.w.ledger[key] = (c.w.ledger[key] ?? 0) + d;
}

/** Nothing may ever become infinite or undefined, whatever the sliders say. */
function safety(c: Ctx): void {
  const b = c.b;
  if (!isFinite3(b.v)) b.v = b.v0;
  if (!isFinite3(b.p)) { b.p = b.p0; b.v = ZERO; }
  if (!Number.isFinite(b.drive)) b.drive = 0;
  if (Math.abs(b.drive) > SPEED_LIMIT) b.drive = Math.sign(b.drive) * SPEED_LIMIT;
  if (!Number.isFinite(b.tilt) || !Number.isFinite(b.tiltRate)) b.tilt = b.tiltRate = 0;
  if (b.id === 0 && b.p.y < c.P.floorY) c.raise('x:void');
}
export { overlaps };
