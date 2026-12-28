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
import { inForce, settings, spanTime } from '../forms/settings';
import { spring } from '../forms/spring';
import { turn } from '../forms/turn';
import { KEYS, SLOTS } from '../forms/vocabulary';
import { groundCheck, leaveGround, limitSpeed, moveBody, placeSolids, stuckCheck } from './move';
import { launch, moveThings } from './things';
import { readControls } from './controls';
import { overlaps, pointInside } from './collide';
import { begin, reached } from './time';
import { SPEED_LIMIT, type Body, type Input, type World } from './types';
import { add, dot, isFinite3, len, mad, mul, vec, UP, ZERO } from './vec';

const RUN: Partial<Record<Rule['form'], (c: Ctx, r: Rule, k: number) => void>> = { pull, kick, turn, memory, blast, spring, carry, place, action };
/** Rules may trigger rules, but only this many times per tick, so that a loop cannot hang the game. */
const MOST_EVENTS = 300;
/** A rule on its own clock may be faster than the tick; this is the most it is used in one. */
const MOST_USES = 100;
let eventsLeft = MOST_EVENTS;

export function step(P: Program, w: World, input: Input): void {
  w.tick++; w.time += P.dt; w.events = [];
  syncSolids(P, w); // a program can serve several worlds (look-ahead, rewind), so its solids may still stand where another one left them
  const player = w.bodies[0]!, c0 = context(P, w, player, P.dt, w.time); // the clock is asked about the world's time
  const clock = settings(c0, 'clock', undefined, undefined, P.dt), dt = P.dt * clock.n.world!; // dt is the step of everything but you
  w.pace = clock.n.world!; w.pieceTime += dt;
  for (const piece of P.moving) if (piece.motion) {
    const m = piece.motion(w.pieceTime);
    w.movers[piece.mover] = { offset: m.offset, velocity: mul(m.velocity, w.pace) };
  }
  syncSolids(P, w);
  moveThings(P, w, dt);
  // Blasts set off from here on (an oldest sticky that has to go, for example) wait for the next tick, so that every body feels them once.
  const due = (w.due = w.blasts.length);
  const loose = w.bodies.length > 1;
  if (loose && dt > 0) {
    syncSolids(P, w, w.pace); // loose things are slowed down themselves, so to them everything else moves at its true speed
    for (const b of w.bodies) if (b.id > 0) { runBody(P, w, b, { keys: 0, yaw: b.yaw, pitch: 0 }, dt, w.pieceTime); placeSolids(P, b, 1); } // the next one meets it where it is now
  }
  if (dt > 0 || !loose) felt(w, due, 'feltByThings');
  if (loose) syncSolids(P, w); // they have moved just now
  // Saved-up time: while the clock's "hold" conditions are true, ticks are banked; afterwards several are used at once.
  const seen = player.keys, clocks = P.sets[0]!.settings.clock, may = clocks.filter((r) => r.hold && r.k(c0) * muted(player, r.tag) !== 0 && inForce(c0, r, P.dt));
  player.keys = input.keys; // so that a key can hold the time and let it go again
  const holding = may.some((r) => r.hold!(c0)), most = Math.floor(clock.n.bank! + 1e-9); // only whole steps can be saved
  player.keys = seen;
  if (holding && most > 0) {
    for (const r of clocks) if (r.aboutTime && !r.tick) begin(player.rules[r.index]!, w.time); // the time of the world goes on, and so do the spans that are measured by it
    w.bank = Math.min(most, w.bank + 1);
    return;
  }
  const runs = Math.min(w.bank + 1, Math.max(1, Math.round(clock.n.spend!)));
  for (let i = 0; i < runs; i++) { w.yourTime += P.dt; runBody(P, w, player, input, P.dt, w.yourTime); if (i === 0) felt(w, due, 'feltByYou'); }
  w.bank += 1 - runs;
  w.blasts = w.blasts.filter((q) => !(q.feltByYou && q.feltByThings));
}
/** Marks the blasts of this tick, so that saved-up time does not push you once per saved tick. Copies share blasts, so they are replaced, not changed. */
function felt(w: World, due: number, by: 'feltByYou' | 'feltByThings'): void { w.blasts = w.blasts.map((q, i) => (i < due && !q[by] ? { ...q, [by]: true } : q)); }

/** "step" is how long this body's step is, "now" the time on its own clock. */
export function context(P: Program, w: World, b: Body, step = P.dt, now = b.id > 0 ? w.pieceTime : w.yourTime): Ctx {
  const c: Ctx = { P, w, b, dt: step, step, now, raise: (name) => raise(c, name) };
  return c;
}

/**
 * Solids of movers, conveyors and loose things follow their state. Their speeds are the ones that somebody sees whose own time runs at the pace
 * "seenAt": yours is 1, so to you they are slowed down with everything else.
 */
export function syncSolids(P: Program, w: World, seenAt = 1): void {
  const pace = w.pace / seenAt;
  for (const piece of P.moving) {
    const flow = mul((piece.look.flow as typeof ZERO | undefined) ?? ZERO, pace), m = w.movers[piece.mover];
    if (piece.loose < 0) for (const s of [...piece.solids, ...piece.zone]) { if (m) s.offset = m.offset; s.velocity = m ? add(mul(m.velocity, 1 / seenAt), flow) : flow; }
  }
  for (const b of w.bodies) if (b.id > 0) placeSolids(P, b, pace);
}

function runBody(P: Program, w: World, b: Body, input: Input, dt: number, now: number): void {
  const c = context(P, w, b, dt, now);
  eventsLeft = MOST_EVENTS;
  if (b.id > 0) limitSpeed(c, '#contact'); // whatever pushed it, a loose thing has the same largest speed as you
  b.p0 = b.p; b.v0 = b.v; b.carry = ZERO; b.impact = 0; b.lost = 0;
  if (P.memory > 0) { b.past.push(b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z); if (b.past.length > 6 * P.memory) b.past.splice(0, b.past.length - 6 * P.memory); }
  const rules = P.sets[b.set]!;
  for (let i = 0; i < SLOTS.length; i++) {
    const slot = SLOTS[i]!;
    if (slot === 'input') { readControls(c, input); rebuild(c); keyEvents(c); if (reached(dt, now)) zones(c); /* the first step of all: a run may start inside a zone, for example in water */ }
    if (slot === 'timers') timers(c);
    if (slot === 'blast') blasts(c);
    if (slot === 'stuck') stuckCheck(c);
    if (slot === 'ground' || slot === 'landing') groundCheck(c, slot);
    if (slot === 'before move') { payments(c); rebuild(c); }
    if (slot === 'move') { moveBody(c, () => { for (const r of rules.substep) attempt(c, r); }); if (P.lock) { b.p = vec(b.p.x, b.p.y, 0); b.v = vec(b.v.x, b.v.y, 0); } }
    if (slot === 'after move') { zones(c); if (P.signed) b.drive = dot(b.v, forwardOf(b.face)); }
    for (const r of rules.tick[i]!) attempt(c, r);
  }
  if (!b.standing) b.highest = Math.max(b.highest, b.p.y);
  b.tilt += b.tiltRate * dt;
  safety(c);
}

/** Bodies that store one signed speed get their flat velocity rebuilt from it when they turn and just before moving. */
function rebuild(c: Ctx): void {
  if (!c.P.signed || c.b.id > 0) return;
  const f = forwardOf(c.b.face);
  c.b.v = vec(f.x * c.b.drive, c.b.v.y, f.z * c.b.drive);
}

/** After a change to such a body: a new speed along its way or a new way decides its velocity, a push decides its speed along the way. */
function follow(c: Ctx, old: Body['v'], drive: number, face: number): void {
  const b = c.b;
  if (!c.P.signed || b.id > 0) return;
  if (b.drive !== drive || b.face !== face) rebuild(c); else if (b.v !== old) b.drive = dot(b.v, forwardOf(b.face));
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
    if (reached(c.now, x.since + x.longest)) endBeside(c, name);
    else for (const [tag, f] of c.P.sets[c.b.set]!.all[x.rule]?.mutes ?? []) x.mutes[tag] = f(c);
  }
  if (a && reached(c.now, a.since + a.longest)) { endAction(c); return; }
  if (a) for (const [tag, f] of c.P.sets[c.b.set]!.all.find((r) => r.index === a.rule)?.mutes ?? []) a.mutes[tag] = f(c);
  fitHeight(c);
}
/** Each blast passes through all blast rules of its thing, then the body hears about it. */
function blasts(c: Ctx): void {
  for (const q of c.w.blasts.slice(0, c.w.due)) {
    const T = c.P.things[q.thing]!, b = c.b;
    if (b.id === 0 ? q.feltByYou : q.feltByThings) continue;
    b.blastFrom = q.p; b.blastHit = q.hit; b.blastSource = q.thing;
    b.blastDistance = q.direct === b.id ? 0 : len(mad(q.p, b.p, -1));
    if (len(mad(mad(b.p, UP, b.height / 2), q.p, -1)) > T.reach(c) + b.height) continue;
    b.mem['blast strength'] = q.strength;
    const before = len(b.v), was = b.v;
    for (const r of T.rules) if ((r.target === 'both' || (r.target === 'self') === (q.owner === b.id)) && r.test(c)) { const old = b.v, drive = b.drive, face = b.face, k = r.k(c) * muted(b, r.tag); if (k !== 0) RUN[r.form]?.(c, r, k); follow(c, old, drive, face); }
    credit(c, T.key, before);
    if (b.v !== was) c.raise('blast');
  }
}
function payments(c: Ctx): void {
  const b = c.b;
  if (!b.payments.length) return;
  const parts = (p: Body['payments'][0]): number => Math.min(p.left, c.step / p.step); // the clock of a thing may run slower or faster by now
  for (const p of b.payments) { const old = b.v; b.v = mad(b.v, p.dv, parts(p)); follow(c, old, b.drive, b.face); credit(c, p.source, len(old)); }
  b.payments = b.payments.flatMap((p) => { const left = p.left - parts(p); return left > 1e-9 ? [{ ...p, left }] : []; });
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
  const b = c.b, now = c.now;
  b.seen[name] = now;
  if (b.id === 0) c.w.events.push({ name, body: b.id, p: b.p });
  // A jump uses up the grace time ("late") of every waiting press, otherwise a second tap would jump again from the same take-off.
  if (name === 'jump') { b.mem['#jumped'] = c.now; if (b.standing) leaveGround(c); for (const st of b.rules) st.okAt = -1e5; }
  if (name.startsWith('throw:')) launch(c, Number(name.slice(6)));
  if (name.startsWith('x:fire#')) for (const q of c.w.projectiles) if (q.owner === b.id && q.thing === Number(name.slice(7))) q.fire = true;
  for (const r of c.P.sets[b.set]!.hearing(name)) {
    const st = b.rules[r.index]!;
    if (r.uses !== null && r.refill.includes(name)) st.usesLeft = r.uses;
    if (r.reset.includes(name)) { st.readyAt = 0; st.clock = 0; }
    if (r.tick || !r.on.includes(name)) continue;
    if (r.piece >= 0 && !name.includes('#') && !b.inside.includes(r.piece)) continue;
    st.window = r.lasts(c);
    if (!RUN[r.form] && st.window <= 0) continue; // a setting that lasts no time is never asked for
    if (!r.atOnce) st.due.push(spanTime(c, r) + r.delay(c));
    else if (r.test(c)) fire(c, r);
  }
}

/** Do the conditions hold, or did they until a moment ago ("late")? */
function ready(c: Ctx, r: Rule): boolean {
  const st = c.b.rules[r.index]!, late = r.late(c);
  if (r.test(c)) { st.okAt = c.now; return true; }
  return late > 0 && reached(st.okAt + late, c.now);
}
/** A rule that acts all the time, or all through a time span: once per step, or as often as its own clock says. Several slots share the step between them. */
function goOn(c: Ctx, r: Rule, usable: boolean): void {
  const st = c.b.rules[r.index]!, every = r.every(c), dt = c.dt;
  if (every <= 0) { if (usable) fire(c, r); return; }
  st.clock += dt / r.slots.size; c.dt = every;
  for (let i = 0; reached(st.clock, every); i++) {
    if (i === MOST_USES) { st.clock = 0; break; }
    st.clock -= every;
    if (i === 0 ? usable : ready(c, r)) fire(c, r);
  }
  c.dt = dt;
}

/** Should this rule run in this slot now? Ordinary rules: yes, on their own clock. Event rules: while due or inside their window. */
function attempt(c: Ctx, r: Rule): void {
  if (r.waits && settings(c, 'clock').n.moving! <= 0) return; // it is not used up, and what is due stays due
  const st = c.b.rules[r.index]!, now = c.now, usable = ready(c, r);
  if (r.tick) { goOn(c, r, usable); return; }
  const over = reached(now, st.windowEnd);
  if (begin(st, now) && over) st.clock = Math.max(0, r.every(c) - c.dt / r.slots.size); // so that the first use comes at once
  if (!reached(now, st.windowEnd)) { goOn(c, r, usable); return; }
  if (r.lasts(c) > 0) return;
  const early = r.early(c), waiting: number[] = [];
  let done = false;
  for (const t of st.due) {
    if (!reached(now, t)) waiting.push(t);
    else if (!done && usable) { done = true; fire(c, r); }
    else if (!usable && !reached(now, t + early)) waiting.push(t);
  }
  st.due = waiting;
}

/** Run a rule for real: check uses, cooldown and mutes, apply it, keep the books, raise what follows. */
function fire(c: Ctx, r: Rule): void {
  const b = c.b, st = b.rules[r.index]!, run = RUN[r.form];
  if (!run || !reached(c.now, st.readyAt) || st.usesLeft <= 0) return;
  const k = r.k(c) * muted(b, r.tag);
  if (k === 0) return;
  const before = len(b.v), old = b.v, drive = b.drive, face = b.face, owed = b.payments.length, count = Math.min(500, Math.max(1, Math.round(r.repeat(c))));
  const was = r.keepIf ? r.keepIf[0](c) : 0;
  for (let i = 0; i < count; i++) run(c, r, k);
  follow(c, old, drive, face);
  if (r.keepIf) {
    const now = b.v;
    for (const p of b.payments.slice(owed)) b.v = mad(b.v, p.dv, p.left); // judged by the whole change, also when it is paid out over time
    const after = r.keepIf[0](c);
    b.v = now;
    if (r.keepIf[1] === 'up' ? after < was : after > was) { b.v = old; b.drive = drive; b.face = face; b.payments = b.payments.slice(0, owed); return; }
  }
  if (!isFinite3(b.v)) b.v = old;
  limitSpeed(c, r.key);
  credit(c, r.key, before);
  st.readyAt = c.now + r.cooldown(c);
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
