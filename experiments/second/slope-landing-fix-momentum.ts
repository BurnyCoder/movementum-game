/**
 * Slope landing fix (Momentum Mod). Source: https://github.com/momentum-mod/game, mp/src/game/shared/momentum/mom_gamemovement.cpp.
 * Falling on a slope, the speed into the plane is taken away before the vertical speed is set to zero, so part of the fall
 * always becomes speed downhill: in the slide of the landing tick itself (TryPlayerMove 2393) or by sv_slope_fix when the
 * ground check finds the floor first (CategorizePosition 1845-1862).
 *
 * ASSUMPTION: positive pitch lifts the end towards -z (see b-tools), so this floor falls towards -z.
 * ASSUMPTION: the settings of the base game mode (mom_system_gamemode.cpp:48-58): friction 4, stop speed 75.
 */
import { U, brushOf, clip, dot, everyTick, flat, groundFriction, ma, result, scale, sweep, type Hull, type Result, type Sheet, type V3 } from "./b-tools";

const GRAVITY = 800, FRICTION = 4, STOP_SPEED = 75; // mom_system_gamemode.cpp:48-58
const GROUND_REACH = 1; // sv_considered_on_ground, same place
const JUMPING = 140; // NON_JUMP_VELOCITY, mom_gamemovement.cpp:37
const WALKABLE = 0.7, STEP = 18, EPS = 1 / 32;
const HULL: Hull = { mins: [-16, 0, -16], maxs: [16, 72, 16] }; // the height does not matter here

function play(s: Sheet, slopeFix: boolean): Result {
  const floor = s.room.map(b => brushOf(b, U)), dt = s.tick, half = (GRAVITY * dt) / 2, trace: number[] = [];
  const to = (p: V3, q: V3) => sweep(p, q, HULL, floor, EPS);
  let p = scale(s.start.position, 1 / U), v = scale(s.start.velocity, 1 / U), ground = false;
  for (let n = everyTick(s).length; n > 0; n--) {
    v = [v[0], v[1] - half, v[2]]; // StartGravity
    if (ground) {
      v = groundFriction([v[0], 0, v[2]], FRICTION, STOP_SPEED, dt); // Friction 745
      if (flat(v) < 1) v = [0, 0, 0]; // WalkMove
      // level step, then StayOnGround: up a little and down a step height onto the slope
      p = to(p, ma(p, dt, v)).end;
      const down = to(p, ma(p, STEP, [0, -1, 0]));
      if (down.fraction > 0 && down.fraction < 1 && down.normal[1] >= WALKABLE) p = down.end;
    } else {
      // TryPlayerMove: on a walkable plane exactly the speed into it goes, and the rest of the tick runs along the slope
      let left = dt;
      for (let bump = 0; bump < 4 && left > 0; bump++) {
        const hit = to(p, ma(p, left, v));
        p = hit.end;
        if (hit.fraction === 1) break;
        left *= 1 - hit.fraction;
        v = clip(v, hit.normal);
        const still = dot(v, hit.normal);
        if (still < 0) v = ma(v, -still, hit.normal); // ClipVelocity's second look
      }
    }
    // CategorizePosition 1669
    const below = to(p, ma(p, GROUND_REACH, [0, -1, 0]));
    if (v[1] > JUMPING || below.fraction === 1 || below.normal[1] < WALKABLE) ground = false;
    else if (!ground) {
      const next = clip([v[0], v[1] - half, v[2]], below.normal);
      if (next[1] <= JUMPING) {
        if (slopeFix && flat(next) > flat(v)) v = next;
        ground = true;
      }
    }
    v = [v[0], ground ? 0 : v[1] - half, v[2]]; // FinishGravity; no vertical speed on the ground
    trace.push(flat(v) * U);
  }
  return result(s, trace);
}

export const run = (s: Sheet): Result => play(s, true);
export const variants = (s: Sheet): Record<string, number> => ({ "sv_slope_fix 0": play(s, false).value });
