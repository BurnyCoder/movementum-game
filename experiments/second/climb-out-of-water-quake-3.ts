/**
 * Climb out of water (Quake III Arena). Source: https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c
 * and bg_slidemove.c. Order of a frame (PmoveSingle 1836): water level, ground, timers, one kind of move, ground, water level, velocity rounded.
 * A swimmer who is in the water up to the waist, with a wall 30 u ahead that is free 20 u over the middle, is thrown out of the
 * water: 200 forward, 350 up, no control until falling again (PM_CheckWaterJump 400, PM_WaterJumpMove 452).
 *
 * ASSUMPTION: the water zone fills its box and the air above is empty; the feet are 24 u under the origin (playerMins).
 */
import { U, accelerate, add, brushOf, cross, dot, everyTick, flat, flatForward, inside, keyDirection, len, ma, result, scale, sweep, unit, viewForward, type Hit, type Hull, type Input, type Result, type Sheet, type V3 } from "./b-tools";

const SPEED = 320, GRAVITY = 800; // g_speed, g_gravity, g_main.c:142-143
const HULL: Hull = { mins: [-15, -24, -15], maxs: [15, 32, 15] }; // playerMins, playerMaxs, g_client.c:27-28
const VIEW = 26, MINS = -24; // DEFAULT_VIEWHEIGHT, MINS_Z, bg_public.h:49-50
const EPS = 0.125; // SURFACE_CLIP_EPSILON, cm_local.h:134
const STOP = 100, SWIM = 0.5; // pm_stopspeed, pm_swimScale, bg_pmove.c:34-36
const ACCEL = 10, AIR_ACCEL = 1, WATER_ACCEL = 4, FRICTION = 6, WATER_FRICTION = 1; // bg_pmove.c, movement parameters
const STEP = 18, OVER = 1.001, WALKABLE = 0.7; // bg_local.h
const JUMP_AHEAD = 200, JUMP_UP = 350, JUMP_TIME = 2; // PM_CheckWaterJump 433-437

/** PM_ClipVelocity: pushes a little off the plane. */
const slide = (v: V3, n: V3): V3 => { const b = dot(v, n); return ma(v, -(b < 0 ? b * OVER : b / OVER), n); };

function play(s: Sheet, snap: boolean): Result {
  const dt = s.tick, solids = s.room.filter(b => !b.zone).map(b => brushOf(b, U)), water = s.room.filter(b => b.zone), trace: number[] = [];
  const to = (a: V3, b: V3): Hit => sweep(a, b, HULL, solids, EPS);
  const wet = (p: V3) => water.some(b => inside(p, b, U));
  const solid = (p: V3) => s.room.some(b => !b.zone && inside(p, b, U));
  let p = add(scale(s.start.position, 1 / U), [0, -MINS, 0]), v = scale(s.start.velocity, 1 / U);
  let level = 0, plane: V3 | null = null, walking = false, jumping = false, timer = 0;

  const waterLevel = () => { // PM_SetWaterLevel 1205: feet + 1, half way to the eyes, eyes
    const reach = VIEW - MINS;
    level = [1, reach / 2, reach].findIndex(h => !wet(add(p, [0, MINS + h, 0])));
    if (level < 0) level = 3;
  };
  const groundTrace = () => { // PM_GroundTrace 1107
    const hit = to(p, add(p, [0, -0.25, 0]));
    plane = null; walking = false;
    if (hit.fraction === 1 || (v[1] > 0 && dot(v, hit.normal) > 10)) return;
    plane = hit.normal;
    if (hit.normal[1] < WALKABLE) return;
    walking = true;
    if (jumping) { jumping = false; timer = 0; } // standing ends the water jump
  };

  /** PM_SlideMove; true if something was in the way. */
  const slideMove = (gravity: boolean): boolean => {
    let end = v, left = dt, bumps = 0, primal = v;
    if (gravity) {
      end = [v[0], v[1] - GRAVITY * dt, v[2]];
      v = [v[0], (v[1] + end[1]) / 2, v[2]];
      primal = [primal[0], end[1], primal[2]];
      if (plane) v = slide(v, plane);
    }
    const planes: V3[] = [...(plane ? [plane] : []), unit(v)];
    for (; bumps < 4; bumps++) {
      const hit = to(p, ma(p, left, v));
      if (hit.allSolid) { v = [v[0], 0, v[2]]; return true; }
      p = hit.end;
      if (hit.fraction === 1) break;
      left *= 1 - hit.fraction;
      if (planes.length >= 5) { v = [0, 0, 0]; return true; }
      if (planes.some(n => dot(hit.normal, n) > 0.99)) { v = add(v, hit.normal); continue; }
      planes.push(hit.normal);
      for (let i = 0; i < planes.length; i++) {
        if (dot(v, planes[i]) >= 0.1) continue;
        let w = slide(v, planes[i]), e = slide(end, planes[i]);
        for (let j = 0; j < planes.length; j++) {
          if (j === i || dot(w, planes[j]) >= 0.1) continue;
          w = slide(w, planes[j]); e = slide(e, planes[j]);
          if (dot(w, planes[i]) >= 0) continue;
          const crease = unit(cross(planes[i], planes[j]));
          w = scale(crease, dot(crease, v)); e = scale(crease, dot(crease, end));
          if (planes.some((n, k) => k !== i && k !== j && dot(w, n) < 0.1)) { v = [0, 0, 0]; return true; }
        }
        v = w; end = e;
        break;
      }
    }
    if (gravity) v = end;
    if (timer > 0) v = primal; // "don't change velocity if in a timer"
    return bumps !== 0;
  };

  const stepSlideMove = (gravity: boolean) => { // PM_StepSlideMove
    const p0 = p, v0 = v;
    if (!slideMove(gravity)) return;
    const down = to(p0, add(p0, [0, -STEP, 0]));
    if (v[1] > 0 && (down.fraction === 1 || down.normal[1] < WALKABLE)) return; // no step while going up
    const up = to(p0, add(p0, [0, STEP, 0]));
    if (up.allSolid) return;
    p = up.end; v = v0;
    slideMove(gravity);
    const back = to(p, add(p, [0, p0[1] - up.end[1], 0]));
    if (!back.allSolid) p = back.end;
    if (back.fraction < 1) v = slide(v, back.normal);
  };

  const friction = () => { // PM_Friction 172
    const speed = walking ? flat(v) : len(v);
    if (speed < 1) { v = [0, v[1], 0]; return; }
    let drop = 0;
    if (level <= 1 && walking) drop += Math.max(speed, STOP) * FRICTION * dt;
    drop += speed * WATER_FRICTION * level * dt;
    v = scale(v, Math.max(0, speed - drop) / speed);
  };

  const waterJump = () => { // PM_WaterJumpMove 452: gravity acts in the move and once more after it
    stepSlideMove(true);
    v = [v[0], v[1] - GRAVITY * dt, v[2]];
    if (v[1] < 0) { jumping = false; timer = 0; }
  };

  const swim = (i: Input) => { // PM_WaterMove 471
    const ahead = flatForward(i.yaw), spot = add(ma(p, 30, ahead), [0, 4, 0]), over = add(spot, [0, 16, 0]);
    if (timer === 0 && level === 2 && solid(spot) && !solid(over) && !wet(over)) {
      const ahead3 = scale(viewForward(i.yaw, i.pitch), JUMP_AHEAD);
      v = [ahead3[0], JUMP_UP, ahead3[2]];
      jumping = true; timer = JUMP_TIME;
      waterJump();
      return;
    }
    friction();
    const forward = Number(i.keys.includes("forward")) - Number(i.keys.includes("back"));
    const wish: V3 = forward ? scale(viewForward(i.yaw, i.pitch), forward * SPEED) : [0, -60, 0]; // without keys: sinking
    v = accelerate(v, unit(wish), Math.min(len(wish), SPEED * SWIM), WATER_ACCEL, dt);
    if (plane && dot(v, plane) < 0) { const speed = len(v); v = scale(unit(slide(v, plane)), speed); }
    slideMove(false);
  };

  for (const i of everyTick(s)) {
    const dir = keyDirection(i), wish = len(dir) * SPEED;
    waterLevel();
    groundTrace();
    if (timer > 0) { timer = Math.max(0, timer - dt); if (timer === 0) jumping = false; } // PM_DropTimers
    if (jumping) waterJump();
    else if (level > 1) swim(i);
    else if (walking && plane) { // PM_WalkMove
      friction();
      const most = level ? SPEED * (1 - (1 - SWIM) * (level / 3)) : SPEED; // wading, 760-768
      v = accelerate(v, dir, Math.min(wish, most), ACCEL, dt);
      const speed = len(v);
      v = slide(v, plane);
      v = scale(unit(v), speed);
      if (v[0] !== 0 || v[2] !== 0) stepSlideMove(false);
    } else { // PM_AirMove
      friction();
      v = accelerate(v, dir, wish, AIR_ACCEL, dt);
      if (plane) v = slide(v, plane);
      stepSlideMove(true);
    }
    groundTrace();
    waterLevel();
    if (snap) v = v.map(Math.round) as V3; // trap_SnapVector, end of PmoveSingle
    trace.push((p[1] + MINS) * U);
  }
  return result(s, trace);
}

export const run = (s: Sheet): Result => play(s, true);
export const variants = (s: Sheet): Record<string, number> => ({ "velocity not rounded to whole units": play(s, false).value });
