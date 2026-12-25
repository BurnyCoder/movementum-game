// Shared tools for the second versions of sheet folder `a`.
//
// These files check another simulation, so nothing here is taken from this project: every rule was
// read in the published source that is named beside it and written again. Sources:
//   HL   = https://github.com/ValveSoftware/halflife            (pm_shared/pm_shared.c)
//   Q3   = https://github.com/ioquake/ioq3                      (code/game/bg_pmove.c, code/qcommon/cm_trace.c)
//   CPM  = https://github.com/xzero450/revolution               (game/bg_pmove.c, bg_slidemove.c, bg_promode.c)
//   SDK  = https://github.com/ValveSoftware/source-sdk-2013     (src/game/shared/gamemovement.cpp)
//
// All games here are computed in their own units ("u" = 0.025 m, sheets/README.md) with z up. The
// sheet has y up and looks along -z at yaw 0, so game x = -z, game y = -x, game z = y. With that turn
// the yaw of the sheet is the yaw of the Quake family, and only the sign of the pitch differs.

export type V = [number, number, number];

export interface Box {
  at: V;
  size: V;
  yaw?: number;
  pitch?: number;
  roll?: number;
  zone?: boolean;
  tags?: string[];
}
export interface Input { ticks: number; keys: string[]; yaw: number; pitch: number }
export interface Sheet {
  id: string;
  units: { w?: number; t?: number };
  tick: number;
  seconds: number;
  start: { position: V; velocity: V; yaw: number; pitch: number };
  room: Box[];
  inputs: Input[];
  measured: string;
  counts: string;
}
export interface Result { value: number; trace: number[] }
/** What the player does in one tick; `n` counts from 1. */
export interface Tick { n: number; keys: Set<string>; yaw: number; pitch: number }

/** Metres in one Quake, Half-Life or Source unit (sheets/README.md). */
export const U = 0.025;

// ---------------------------------------------------------------- playing a sheet

/** Plays every tick, collects what `step` measures, and picks the value that the sheet counts. */
export function play(sheet: Sheet, step: (k: Tick) => number): Result {
  const trace: number[] = [];
  for (const { ticks, keys, yaw, pitch } of sheet.inputs) {
    const held = new Set(keys);
    for (let i = 0; i < ticks; i++) trace.push(step({ n: trace.length + 1, keys: held, yaw, pitch }));
  }
  const value = sheet.counts === 'most' ? Math.max(...trace)
    : sheet.counts === 'least' ? Math.min(...trace)
    : trace[trace.length - 1];
  return { value, trace };
}

// ---------------------------------------------------------------- vectors

export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V): number => Math.hypot(a[0], a[1], a[2]);
export const flat = (a: V): number => Math.hypot(a[0], a[1]); // horizontal length when z is up
/** Direction of a vector; the zero vector stays zero, like VectorNormalize. */
export const unit = (a: V): V => { const l = len(a); return l > 0 ? mul(a, 1 / l) : [0, 0, 0]; };

/** Sheet metres (or m/s) to game units with z up. */
export const toGame = (p: V): V => [-p[2] / U, -p[0] / U, p[1] / U];

/** Where the eyes point: forward, right and up of a view without roll (HL/Q3 AngleVectors). */
export function view(yaw: number, pitchUp: number): { forward: V; right: V; up: V } {
  const y = yaw * Math.PI / 180, p = pitchUp * Math.PI / 180;
  const forward: V = [Math.cos(p) * Math.cos(y), Math.cos(p) * Math.sin(y), Math.sin(p)];
  const right: V = [Math.sin(y), -Math.cos(y), 0];
  return { forward, right, up: cross(right, forward) };
}

/** Flat unit direction of the pressed movement keys, zero without keys. */
export function wishDirection(k: Tick): V {
  const { forward, right } = view(k.yaw, 0);
  const f = Number(k.keys.has('forward')) - Number(k.keys.has('back'));
  const r = Number(k.keys.has('right')) - Number(k.keys.has('left'));
  return unit(add(mul(forward, f), mul(right, r)));
}

// ---------------------------------------------------------------- rules that all Quake descendants share

/** Ground friction: HL PM_Friction (pm_shared.c:1202), Q3 PM_Friction, SDK Friction (gamemovement.cpp:1611). */
export function friction(v: V, amount: number, stopSpeed: number, dt: number, tooSlow = 0.1): V {
  const speed = len(v);
  if (speed < tooSlow) return v;
  const drop = Math.max(speed, stopSpeed) * amount * dt;
  return mul(v, Math.max(0, speed - drop) / speed);
}

/**
 * Acceleration: HL PM_Accelerate (pm_shared.c:990), SDK Accelerate (:1821) and AirAccelerate (:1706). Speed is added only
 * until the part of the velocity along `dir` reaches `limit`; in the air HL and Source limit it to 30 u/s.
 */
export function accelerate(v: V, dir: V, wish: number, accel: number, dt: number, limit = wish): V {
  const room = limit - dot(v, dir);
  return room <= 0 ? v : add(v, mul(dir, Math.min(accel * dt * wish, room)));
}

// ---------------------------------------------------------------- the room and tracing a box through it

interface Plane { normal: V; distance: number }
export type World = Plane[][]; // one list of planes per convex brush
export interface Hull { mins: V; maxs: V }
export interface Trace { fraction: number; end: V; normal: V; startSolid: boolean; allSolid: boolean }

/** The solid boxes of the room as convex brushes in game units (a zone is not solid). */
export function world(sheet: Sheet): World {
  return sheet.room.filter(b => !b.zone).map(b => {
    if (b.roll) throw new Error('no sheet of folder a rolls a box');
    const { forward, right, up } = view(b.yaw ?? 0, b.pitch ?? 0);
    const centre = toGame(b.at);
    const [w, h, l] = b.size.map(s => s / 2 / U); // width, height, length from the middle
    const sides: [V, number][] = [[forward, l], [right, w], [up, h]];
    // The world axes are added as bevels, as the map compilers do, so that a box slides over edges.
    for (const axis of [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as V[])
      sides.push([axis, l * Math.abs(dot(axis, forward)) + w * Math.abs(dot(axis, right)) + h * Math.abs(dot(axis, up))]);
    return sides.flatMap(([n, half]) => [
      { normal: n, distance: dot(n, centre) + half },
      { normal: mul(n, -1), distance: -dot(n, centre) + half },
    ]);
  });
}

/**
 * Moves a box from `from` to `to` and stops `epsilon` before the first brush.
 * Q3 CM_TraceThroughBrush (cm_trace.c:500-660) with SURFACE_CLIP_EPSILON 0.125; HL and Source use
 * DIST_EPSILON 0.03125. `near` is the end distance that still counts as "in front": epsilon in Q3, 0 in the others.
 */
export function trace(w: World, hull: Hull, from: V, to: V, epsilon: number, near = 0): Trace {
  const out: Trace = { fraction: 1, end: to, normal: [0, 0, 0], startSolid: false, allSolid: false };
  for (const brush of w) {
    let enter = -1, leave = 1, startsOut = false, getsOut = false, missed = false;
    let normal: V = [0, 0, 0];
    for (const p of brush) {
      // Push the plane out by the corner of the box that touches it first.
      const corner = p.normal.map((n, i) => n > 0 ? hull.mins[i] : hull.maxs[i]) as V;
      const distance = p.distance - dot(corner, p.normal);
      const d1 = dot(from, p.normal) - distance, d2 = dot(to, p.normal) - distance;
      if (d1 > 0) startsOut = true;
      if (d2 > 0) getsOut = true;
      if (d1 > 0 && ((near > 0 ? d2 >= near : d2 > 0) || d2 >= d1)) { missed = true; break; }
      if (d1 <= 0 && d2 <= 0) continue;
      if (d1 > d2) {
        const f = Math.max(0, (d1 - epsilon) / (d1 - d2));
        if (f > enter) { enter = f; normal = p.normal; }
      } else {
        leave = Math.min(leave, (d1 + epsilon) / (d1 - d2));
      }
    }
    if (missed) continue;
    if (!startsOut) {
      out.startSolid = true;
      if (!getsOut) { out.allSolid = true; out.fraction = 0; }
    } else if (enter < leave && enter > -1 && enter < out.fraction) {
      out.fraction = enter;
      out.normal = normal;
    }
  }
  if (out.fraction < 1) out.end = add(from, mul(sub(to, from), out.fraction));
  return out;
}

// ---------------------------------------------------------------- Half-Life walking and jumping

/** Defaults: ReHLDS engine/sv_phys.cpp:48-53, sv_user.cpp:46-48 (https://github.com/rehlds/ReHLDS). */
export const HL = {
  gravity: 800, friction: 4, stopSpeed: 100, accelerate: 10, maxSpeed: 320,
  forwardSpeed: 400, // cl_forwardspeed, HL cl_dll/input.cpp:988
  hull: { mins: [-16, -16, -36], maxs: [16, 16, 36] } as Hull, // pm_shared player_mins/maxs of hull 0
  epsilon: 0.03125, // DIST_EPSILON of the engine's hull trace
};
export interface HlPlayer { pos: V; vel: V; onGround: boolean; jumpHeld: boolean }

/** The origin of Half-Life is the middle of the 72 u tall box. */
export const hlStart = (s: Sheet): HlPlayer =>
  ({ pos: add(toGame(s.start.position), [0, 0, 36]), vel: toGame(s.start.velocity), onGround: false, jumpHeld: false });

/** PM_CatagorizePosition (pm_shared.c:1546): ground at most 2 u below, unless rising faster than 180 u/s. */
function hlFindGround(p: HlPlayer, w: World): void {
  const t = trace(w, HL.hull, p.pos, add(p.pos, [0, 0, -2]), HL.epsilon);
  p.onGround = p.vel[2] <= 180 && t.normal[2] >= 0.7;
  if (p.onGround && !t.startSolid) p.pos = t.end;
}

/**
 * One tick of PM_PlayerMove for MOVETYPE_WALK (pm_shared.c:2954). `keyShare` is the part of the tick that a
 * movement key counts for. No run of this folder walks into anything with these rules, so a blocked move is an error.
 */
export function halfLifeTick(p: HlPlayer, k: Tick, dt: number, w: World, keyShare = 1): void {
  hlFindGround(p, w);
  p.vel = add(p.vel, [0, 0, -HL.gravity * dt / 2]); // PM_AddCorrectGravity, :747
  if (k.keys.has('jump')) {
    if (p.onGround && !p.jumpHeld) { // PM_Jump, :2474; 45 u high
      p.onGround = false;
      p.vel = [p.vel[0], p.vel[1], Math.sqrt(2 * 800 * 45) - HL.gravity * dt / 2]; // PM_FixupGravityVelocity inside the jump
    }
    p.jumpHeld = true; // oldbuttons |= IN_JUMP, also in the air
  } else p.jumpHeld = false;

  // PM_CheckParamters (:2837) shortens the keys to maxspeed before anything else.
  const dir = wishDirection(k), wish = len(dir) * Math.min(HL.forwardSpeed * keyShare, HL.maxSpeed);
  if (p.onGround) {
    p.vel = friction([p.vel[0], p.vel[1], 0], HL.friction, HL.stopSpeed, dt); // edgefriction needs a drop ahead
    p.vel = accelerate(p.vel, dir, wish, HL.accelerate, dt); // PM_WalkMove :1034
  } else p.vel = accelerate(p.vel, dir, wish, 10, dt, Math.min(wish, 30)); // PM_AirAccelerate :1279, sv_airaccelerate 10 (ReHLDS sv_main.cpp:127)

  const t = trace(w, HL.hull, p.pos, add(p.pos, mul(p.vel, dt)), HL.epsilon);
  if (t.fraction < 1 && !(t.normal[2] > 0.7 && p.vel[2] < 0)) throw new Error('unexpected wall');
  p.pos = t.end;
  hlFindGround(p, w);
  p.vel = p.onGround ? [p.vel[0], p.vel[1], 0] : add(p.vel, [0, 0, -HL.gravity * dt / 2]); // :769, :3189-3195
}

// ---------------------------------------------------------------- Quake III and CPM walking without movement keys

/** bg_public.h: box 30 x 30 x 56 u around an origin 24 u above the feet. */
export const Q3_HULL: Hull = { mins: [-15, -15, -24], maxs: [15, 15, 32] };
export const Q3_GRAVITY = 800; // g_gravity; also DEFAULT_GRAVITY, bg_public.h:30
const Q3_EPSILON = 0.125; // SURFACE_CLIP_EPSILON
const OVERCLIP = 1.001; // bg_local.h:34
const STEP = 18; // bg_local.h:27

export interface Q3Rules {
  friction: number; // pm_friction
  secondJump: number; // cpm_pm_jump_z: extra speed of a jump within 400 ms after a jump, 0 in Quake III
  snap: boolean; // whole numbers for the velocity at the end of every tick, trap_SnapVector
}
export interface Q3Player {
  pos: V;
  vel: V;
  ground: V | null; // normal of the ground plane (pml.groundPlane)
  walking: boolean;
  onEntity: boolean; // groundEntityNum of the tick before
  jumpHeld: boolean; // PMF_JUMP_HELD
  jumpTimer: number; // STAT_JUMPTIME in ms
  timer: number; // pm_time in ms
  knocked: boolean; // PMF_TIME_KNOCKBACK
}
export const q3Start = (s: Sheet): Q3Player => ({
  pos: add(toGame(s.start.position), [0, 0, 24]), vel: toGame(s.start.velocity),
  ground: null, walking: false, onEntity: true, jumpHeld: false, jumpTimer: 0, timer: 0, knocked: false,
});

const q3Trace = (w: World, from: V, to: V): Trace => trace(w, Q3_HULL, from, to, Q3_EPSILON, Q3_EPSILON);

/** PM_ClipVelocity, CPM bg_pmove.c:126. */
function q3Clip(v: V, n: V): V {
  const into = dot(v, n);
  return sub(v, mul(n, into < 0 ? into * OVERCLIP : into / OVERCLIP));
}

/** PM_SlideMove, CPM bg_slidemove.c:25. Returns whether something was hit. */
function q3Slide(p: Q3Player, dt: number, w: World, gravity: boolean): boolean {
  let atEnd = p.vel;
  const primal: V = [p.vel[0], p.vel[1], p.vel[2] - (gravity ? Q3_GRAVITY * dt : 0)];
  if (gravity) { // move with the mean speed of the tick, keep the speed at its end
    atEnd = primal;
    p.vel = [p.vel[0], p.vel[1], (p.vel[2] + primal[2]) / 2];
    if (p.ground) p.vel = q3Clip(p.vel, p.ground);
  }
  const planes: V[] = p.ground ? [p.ground] : [];
  planes.push(unit(p.vel)); // never turn against the original direction
  let left = dt, bump = 0;
  for (; bump < 4; bump++) {
    const t = q3Trace(w, p.pos, add(p.pos, mul(p.vel, left)));
    if (t.allSolid) { p.vel = [p.vel[0], p.vel[1], 0]; return true; }
    if (t.fraction > 0) p.pos = t.end;
    if (t.fraction === 1) break;
    left -= left * t.fraction;
    if (planes.some(n => dot(n, t.normal) > 0.99)) { p.vel = add(p.vel, t.normal); continue; }
    planes.push(t.normal);
    // Turn along the first plane that the velocity enters, then along the crease with a second one.
    const i = planes.findIndex(n => dot(p.vel, n) < 0.1);
    if (i < 0) continue;
    let now = q3Clip(p.vel, planes[i]), end = q3Clip(atEnd, planes[i]);
    for (let j = 0; j < planes.length; j++) {
      if (j === i || dot(now, planes[j]) >= 0.1) continue;
      now = q3Clip(now, planes[j]);
      end = q3Clip(end, planes[j]);
      if (dot(now, planes[i]) >= 0) continue;
      const crease = unit(cross(planes[i], planes[j]));
      now = mul(crease, dot(crease, p.vel));
      end = mul(crease, dot(crease, atEnd));
      if (planes.some((n, m) => m !== i && m !== j && dot(now, n) < 0.1)) { p.vel = [0, 0, 0]; return true; }
    }
    p.vel = now;
    atEnd = end;
  }
  if (gravity) p.vel = atEnd;
  if (p.timer) p.vel = primal; // "don't change velocity if in a timer"
  return bump !== 0;
}

/** PM_StepSlideMove, CPM bg_slidemove.c:213: the same move again from 18 u higher if the first one was blocked. */
function q3StepSlide(p: Q3Player, dt: number, w: World, gravity: boolean): void {
  const startPos = p.pos, startVel = p.vel;
  if (!q3Slide(p, dt, w, gravity)) return;
  const below = q3Trace(w, startPos, add(startPos, [0, 0, -STEP]));
  if (p.vel[2] > 0 && (below.fraction === 1 || below.normal[2] < 0.7)) return; // never step while rising
  const above = q3Trace(w, startPos, add(startPos, [0, 0, STEP]));
  if (above.allSolid) return;
  p.pos = above.end;
  p.vel = startVel;
  q3Slide(p, dt, w, gravity);
  const down = q3Trace(w, p.pos, add(p.pos, [0, 0, startPos[2] - above.end[2]]));
  if (!down.allSolid) p.pos = down.end;
  if (down.fraction < 1) p.vel = q3Clip(p.vel, down.normal);
}

/** PM_GroundTrace, CPM bg_pmove.c:1144. `before` is the velocity at the start of the tick. */
function q3FindGround(p: Q3Player, w: World, before: V): void {
  const t = q3Trace(w, p.pos, add(p.pos, [0, 0, -0.25]));
  const kicked = p.vel[2] > 0 && dot(p.vel, t.normal) > 10;
  p.ground = t.fraction < 1 && !kicked ? t.normal : null;
  p.walking = p.ground !== null && t.normal[2] >= 0.7; // MIN_WALK_NORMAL
  if (p.walking && !p.onEntity && before[2] < -200) p.timer = 250; // PMF_TIME_LAND
  p.onEntity = p.walking;
}

/** Rounds like SnapVector of the engine: to the nearest whole number, halves to even. */
const nearest = (x: number): number => Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x);

/** One PmoveSingle (CPM bg_pmove.c:1919, ioq3 bg_pmove.c:1836; both are the same here) for a player who presses at most jump. */
export function q3Tick(p: Q3Player, k: Tick, msec: number, w: World, rules: Q3Rules): void {
  if (len(wishDirection(k))) throw new Error('movement keys are not part of this version');
  const dt = msec * 0.001, before = p.vel, jump = k.keys.has('jump');
  if (!jump) p.jumpHeld = false;
  q3FindGround(p, w, before);
  p.timer = Math.max(0, p.timer - msec); // PM_DropTimers
  if (!p.timer) p.knocked = false;
  if (p.jumpTimer > 0) p.jumpTimer -= msec; // CPM :2103, before the move

  if (p.walking && jump && !p.jumpHeld) { // PM_CheckJump :340
    p.jumpHeld = true;
    p.ground = null;
    p.walking = p.onEntity = false;
    p.vel = [p.vel[0], p.vel[1], 270 + (p.jumpTimer > 0 ? rules.secondJump : 0)]; // JUMP_VELOCITY 270
    p.jumpTimer = 400;
  }
  if (p.walking) { // PM_WalkMove :705
    const speed = flat(p.vel);
    if (speed < 1) p.vel = [0, 0, p.vel[2]];
    else if (!p.knocked) p.vel = mul(p.vel, Math.max(0, speed - Math.max(100, speed) * rules.friction * dt) / speed);
    if (p.knocked) p.vel = add(p.vel, [0, 0, -Q3_GRAVITY * dt]);
    p.vel = mul(unit(q3Clip(p.vel, p.ground!)), len(p.vel)); // slopes do not cost speed
    if (p.vel[0] || p.vel[1]) q3StepSlide(p, dt, w, false);
  } else { // PM_AirMove :591; no friction and no keys
    if (flat(p.vel) < 1 && len(p.vel) < 1) p.vel = [0, 0, p.vel[2]]; // PM_Friction :166
    if (p.ground) p.vel = q3Clip(p.vel, p.ground);
    q3StepSlide(p, dt, w, true);
  }
  q3FindGround(p, w, before);
  if (rules.snap) p.vel = p.vel.map(nearest) as V; // :2160
}

// ---------------------------------------------------------------- Source (Half-Life 2) movement without movement keys

const SOURCE_EPSILON = 0.03125; // DIST_EPSILON
export const HL2_GRAVITY = 600; // sv_gravity of the Half-Life 2 build, movevars_shared.cpp:20
export interface SourcePlayer { pos: V; vel: V; onGround: boolean; ducked: boolean }
/** The origin of Source is at the feet; hulls from gamerules.cpp:47-55. */
export const sourceHull = (p: SourcePlayer): Hull => ({ mins: [-16, -16, 0], maxs: [16, 16, p.ducked ? 36 : 72] });

/**
 * ClipVelocity, gamemovement.cpp:3191. sv_wallbug 0 is the default of the published source (:56) and pushes
 * the velocity 1/32 u/s off the plane; sv_wallbug 1 is the rule of the older games.
 */
function sourceClip(v: V, n: V, wallbug: boolean): V {
  const into = -dot(v, n);
  const out = add(v, mul(n, wallbug ? into : Math.max(into, 0) + SOURCE_EPSILON));
  const still = dot(out, n);
  return still < 0 ? sub(out, mul(n, still)) : out;
}

/** TryPlayerMove, gamemovement.cpp:2559. */
function sourceSlide(p: SourcePlayer, dt: number, w: World, wallbug: boolean): void {
  const primal = p.vel, startSpeed = Math.max(1, len(primal));
  let original = p.vel, planes: V[] = [], left = dt, covered = 0;
  for (let bump = 0; bump < 4; bump++) {
    const reach = len(p.vel) * left;
    if (reach === 0) break;
    let end = add(p.pos, mul(p.vel, left));
    if (!wallbug && planes.length === 1) end = add(end, mul(planes[0], SOURCE_EPSILON));
    const t = trace(w, sourceHull(p), p.pos, end, SOURCE_EPSILON);
    let f = t.fraction;
    if (!wallbug && covered === 0 && f < 1 && reach >= SOURCE_EPSILON && f * reach < SOURCE_EPSILON) f = 0;
    covered += f;
    if (t.allSolid) { p.vel = [0, 0, 0]; return; }
    if (f * startSpeed > (wallbug ? 0 : SOURCE_EPSILON)) { p.pos = t.end; original = p.vel; planes = []; }
    if (f === 1) break;
    left -= left * f;
    if (!wallbug && !p.onGround && p.vel[2] < 0 && t.normal[2] >= 0.7 && flat(p.vel) < 1) { p.vel = [0, 0, 0]; break; }
    planes.push(t.normal);
    if (planes.length === 1 && !p.onGround) { // first hit in the air
      p.vel = original = sourceClip(original, planes[0], wallbug);
      continue;
    }
    const free = planes.map(n => sourceClip(original, n, wallbug))
      .find((v, i) => planes.every((n, j) => j === i || dot(v, n) >= 0));
    if (free) p.vel = free;
    else if (planes.length === 2) {
      const crease = unit(cross(planes[0], planes[1]));
      p.vel = mul(crease, dot(crease, p.vel));
    } else { p.vel = [0, 0, 0]; break; }
    if (dot(p.vel, primal) <= 0) { p.vel = [0, 0, 0]; break; }
  }
  if (covered === 0 && (wallbug || planes.length > 0)) p.vel = [0, 0, 0];
}

/** CategorizePosition, gamemovement.cpp:3868: ground at most 2 u below, unless rising faster than 140 u/s. */
export function sourceFindGround(p: SourcePlayer, w: World): void {
  const t = trace(w, sourceHull(p), p.pos, add(p.pos, [0, 0, -2]), SOURCE_EPSILON);
  p.onGround = p.vel[2] <= 140 && t.normal[2] >= 0.7;
}

/** FullWalkMove, gamemovement.cpp:2024, for a player who presses no movement keys. `jump` runs where the button is read. */
export function sourceTick(p: SourcePlayer, dt: number, w: World, wallbug = false, jump?: () => void): void {
  const half: V = [0, 0, -HL2_GRAVITY * dt / 2];
  p.vel = add(p.vel, half); // StartGravity
  jump?.();
  if (p.onGround) { // no run of this folder walks on the ground with the Half-Life 2 rules
    if (flat(p.vel) > 0) throw new Error('walking is not part of this version');
    p.vel = [0, 0, 0];
  } else sourceSlide(p, dt, w, wallbug); // AirMove :1752
  sourceFindGround(p, w);
  p.vel = p.onGround ? [p.vel[0], p.vel[1], 0] : add(p.vel, half); // FinishGravity
}
