/**
 * Shared pieces for the second versions of the tricks in results/validation/sheets/b.
 *
 * Local: the sheet type, vectors, a reader for the measured value, a box sweep in the style of the
 * Quake engines, the ground/air rules that id Tech and Source games share, and the comfortable walking of the sheets' README.
 * Global: each <id>.ts plays one sheet with the original rules, written again from the published source
 * without looking at Movementum's own rules. All vectors use the sheet's axes: x right, y up, forward at yaw 0 = -z.
 */

export type V3 = [number, number, number];
export interface Box {
  at: V3;
  size: V3;
  yaw?: number;
  pitch?: number;
  roll?: number;
  zone?: boolean;
  tags?: string[];
  friction?: number; // factor on the ground friction, 1 if absent
  motion?: { by: V3; every: number; shape: string };
}
export interface Input { keys: string[]; yaw: number; pitch: number; ticks: number }
export interface Sheet {
  id: string;
  units: { w?: number; t?: number; v?: number };
  tick: number;
  seconds: number;
  start: { position: V3; velocity: V3; yaw: number; pitch: number };
  room: Box[];
  measured: string;
  counts: string;
  facts?: string; // what the run takes for granted
  inputs: Input[];
}
export interface Result { value: number; trace: number[] }

/** Size of one Quake, Half-Life or Source unit in metres (sheets' README). */
export const U = 0.025;

// ---------------------------------------------------------------- vectors
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const flat = (a: V3): number => Math.hypot(a[0], a[2]);
export const unit = (a: V3): V3 => { const l = len(a); return l > 0 ? scale(a, 1 / l) : [0, 0, 0]; };
/** a + k*b */
export const ma = (a: V3, k: number, b: V3): V3 => add(a, scale(b, k));

const RAD = Math.PI / 180;
/** Horizontal forward and right of a yaw in degrees (sheets' README). */
export const flatForward = (yaw: number): V3 => [-Math.sin(yaw * RAD), 0, -Math.cos(yaw * RAD)];
export const flatRight = (yaw: number): V3 => [Math.cos(yaw * RAD), 0, -Math.sin(yaw * RAD)];
/** View direction; positive pitch looks up (sheets' README). */
export const viewForward = (yaw: number, pitch: number): V3 => {
  const f = flatForward(yaw), c = Math.cos(pitch * RAD);
  return [f[0] * c, Math.sin(pitch * RAD), f[2] * c];
};

// ---------------------------------------------------------------- inputs and measuring
/** One entry per tick. */
export const everyTick = (s: Sheet): Input[] => s.inputs.flatMap(i => Array.from({ length: i.ticks }, () => i));

/** Wished direction of the movement keys on the ground plane, length 1 or 0. */
export const keyDirection = (i: Input): V3 => {
  const has = (k: string) => (i.keys.includes(k) ? 1 : 0);
  return unit(add(scale(flatForward(i.yaw), has("forward") - has("back")), scale(flatRight(i.yaw), has("right") - has("left"))));
};

/** The value that counts, from the values read after every tick ("counts" of the sheet). */
export const result = (s: Sheet, trace: number[]): Result => ({
  value: s.counts === "most" ? Math.max(...trace) : s.counts === "least" ? Math.min(...trace) : trace[trace.length - 1],
  trace,
});

// ---------------------------------------------------------------- sweep of an upright box against boxes
interface Plane { n: V3; d: number }
export type Brush = Plane[];
export interface Hull { mins: V3; maxs: V3 }
export interface Hit { fraction: number; end: V3; normal: V3; startSolid: boolean; allSolid: boolean }

/**
 * A room box as planes, lengths divided by `u`.
 * ASSUMPTION: a positive pitch lifts the end towards -z, as a positive view pitch looks up from forward (-z).
 */
export function brushOf(b: Box, u: number): Brush {
  const half = scale(b.size, 0.5 / u), at = scale(b.at, 1 / u), p = (b.pitch ?? 0) * RAD;
  const c = Math.cos(p), sn = Math.sin(p);
  // own axes of the box after the turn about x
  const axes: V3[] = [[1, 0, 0], [0, c, sn], [0, -sn, c]];
  const planes: Plane[] = [];
  axes.forEach((n, i) => {
    planes.push({ n, d: dot(n, at) + half[i] });
    planes.push({ n: scale(n, -1), d: -dot(n, at) + half[i] });
  });
  if (p !== 0) {
    // axis planes around a turned box, like the bevel planes of Quake's map compiler, so that a swept box meets its edges
    ([[0, 1, 0], [0, 0, 1]] as V3[]).forEach(n => {
      const reach = axes.reduce((r, a, i) => r + Math.abs(dot(a, n)) * half[i], 0);
      planes.push({ n, d: dot(n, at) + reach }, { n: scale(n, -1), d: -dot(n, at) + reach });
    });
  }
  return planes;
}

/** Distance of the box corner that lies deepest towards a plane. */
const support = (n: V3, h: Hull): number =>
  n.reduce((r, c, i) => r + c * (c < 0 ? h.maxs[i] : h.mins[i]), 0);

/**
 * Sweep of a box from a to b. Same method as CM_TraceThroughBrush in Quake III (qcommon/cm_trace.c):
 * clip the way against every plane and stop `eps` in front of the plane that is entered last.
 */
export function sweep(a: V3, b: V3, hull: Hull, brushes: Brush[], eps: number): Hit {
  const hit: Hit = { fraction: 1, end: b, normal: [0, 0, 0], startSolid: false, allSolid: false };
  for (const brush of brushes) {
    let enter = -1, leave = 1, startsOut = false, getsOut = false, side: V3 | null = null, misses = false;
    for (const { n, d } of brush) {
      const dist = d - support(n, hull), d1 = dot(a, n) - dist, d2 = dot(b, n) - dist;
      if (d2 > 0) getsOut = true;
      if (d1 > 0) startsOut = true;
      if (d1 > 0 && (d2 >= eps || d2 >= d1)) { misses = true; break; } // stays in front of this side
      if (d1 <= 0 && d2 <= 0) continue; // stays behind this side
      if (d1 > d2) {
        const f = Math.max(0, (d1 - eps) / (d1 - d2));
        if (f > enter) { enter = f; side = n; }
      } else leave = Math.min(leave, Math.min(1, (d1 + eps) / (d1 - d2)));
    }
    if (misses) continue;
    if (!startsOut) {
      hit.startSolid = true;
      if (!getsOut) { hit.allSolid = true; hit.fraction = 0; }
      continue;
    }
    if (enter < leave && enter > -1 && enter < hit.fraction && side) {
      hit.fraction = enter;
      hit.normal = side;
    }
  }
  hit.end = ma(a, hit.fraction, sub(b, a));
  return hit;
}

/** Is the point inside a box of the room? */
export const inside = (p: V3, b: Box, u: number): boolean => brushOf(b, u).every(({ n, d }) => dot(n, p) <= d);

// ---------------------------------------------------------------- rules shared by Quake, Half-Life and Source
/** Velocity after sliding off a plane (PM_ClipVelocity, Half-Life pm_shared.c; ClipVelocity, Source gamemovement.cpp). */
export const clip = (v: V3, n: V3, over = 1): V3 => ma(v, -dot(v, n) * over, n);

/** Horizontal ground friction: loses max(speed, stopspeed) * friction * dt (PM_Friction, SV_UserFriction). */
export function groundFriction(v: V3, friction: number, stopSpeed: number, dt: number, still = 0.1): V3 {
  const speed = flat(v);
  if (speed <= still) return v; // Half-Life and Source leave speeds under 0.1 u/s alone
  const left = Math.max(0, speed - Math.max(speed, stopSpeed) * friction * dt) / speed;
  return [v[0] * left, v[1], v[2] * left];
}

/** Adds speed along `dir` until the part along it is `cap`; at most accel * wish * dt (SV_Accelerate, SV_AirAccelerate). */
export function accelerate(v: V3, dir: V3, wish: number, accel: number, dt: number, cap = wish): V3 {
  const room = cap - dot(v, dir);
  return room <= 0 ? v : ma(v, Math.min(room, accel * wish * dt), dir);
}

// ---------------------------------------------------------------- comfortable walking (sheets' README, own rules of the project)
export const COMFY = { gravity: 20, walk: 7, sprint: 10, crouch: 3, jump: 6.8, friction: 6, slow: 2, ground: 12, air: 3 };

/** Speed after one tick on the ground: friction first, then acceleration along the keys (order of Quake's walking). */
export function comfyGround(v: V3, i: Input, dt: number, frictionScale = 1): V3 {
  const wish = i.keys.includes("crouch") ? COMFY.crouch : i.keys.includes("sprint") ? COMFY.sprint : COMFY.walk;
  const slowed = groundFriction(v, COMFY.friction * frictionScale, COMFY.slow, dt, 0);
  const dir = keyDirection(i);
  return len(dir) > 0 ? accelerate(slowed, dir, wish, COMFY.ground, dt) : slowed;
}

// ---------------------------------------------------------------- flying and sliding along what is in the way (Half-Life, Source)
export interface Body { p: V3; v: V3 }

/**
 * PM_FlyMove (Half-Life pm_shared.c 794) and TryPlayerMove (Source gamemovement.cpp) for somebody in the air:
 * move, stop at the first plane, remove the speed into it, spend the rest of the tick along it; at most four times.
 */
export function flyMove(b: Body, dt: number, hull: Hull, brushes: Brush[], eps = 1 / 32): Body {
  let { p, v } = b, left = dt, moved = 0, planes: V3[] = [], original = v;
  const first = v;
  for (let bump = 0; bump < 4 && len(v) > 0; bump++) {
    const hit = sweep(p, ma(p, left, v), hull, brushes, eps);
    if (hit.allSolid) return { p, v: [0, 0, 0] };
    moved += hit.fraction;
    if (hit.fraction > 0) { p = hit.end; original = v; planes = []; }
    if (hit.fraction === 1) break;
    left -= left * hit.fraction;
    planes.push(hit.normal);
    if (planes.length === 1) { v = original = clip(original, hit.normal); continue; } // first plane: 875-893
    // several planes at once: one that satisfies all, or along the crease of two (896-940)
    const free = planes.map(n => clip(original, n)).find((w, i) => planes.every((n, j) => j === i || dot(w, n) >= 0));
    if (free) v = free;
    else if (planes.length === 2) { const d = cross(planes[0], planes[1]); v = scale(d, dot(d, v)); }
    else { v = [0, 0, 0]; break; }
    if (dot(v, first) <= 0) { v = [0, 0, 0]; break; }
  }
  return { p, v: moved === 0 ? [0, 0, 0] : v }; // "Don't stick", 957
}
