/**
 * Grappling hook (Team Fortress 2). Sources: https://github.com/ValveSoftware/source-sdk-2013, src/game/shared/tf/tf_gamemovement.cpp
 * and tf_weapon_grapplinghook.cpp.
 * The hook flies straight; once it holds, GrapplingHookMove (342-478) sets the velocity anew at the start of every tick (ProcessMovement 323).
 * Then FullWalkMove (2622) runs with half of the gravity before and half after the move.
 *
 * ASSUMPTION: the hook leaves in the first tick; class with an eye height of 68 u and no carry or rune penalty (soldier).
 */
import { U, brushOf, everyTick, flatRight, flyMove, len, ma, result, scale, sub, sweep, unit, viewForward, type Body, type Hull, type Result, type Sheet, type V3 } from "./b-tools";

const PULL = 750; // tf_grapplinghook_move_speed, tf_gamemovement.cpp:63 (acceleration is off, :64)
const HOOK_SPEED = 1500, HOOK_RANGE = 2000; // tf_grapplinghook_projectile_speed, _max_distance, tf_weapon_grapplinghook.cpp:203-204
const MUZZLE = { forward: 23.5, right: -8, up: -3 }; // vecOffset, tf_weapon_grapplinghook.cpp:355
const GRAVITY = 800; // sv_gravity, movevars_shared.cpp
const EYE = 68; // TF_CLASS_SOLDIER, tf_gamerules.cpp:1390
const HULL: Hull = { mins: [-24, 0, -24], maxs: [24, 82, 24] }; // tf_gamerules.cpp:1371-1372, origin at the feet
const POINT: Hull = { mins: [0, 0, 0], maxs: [0, 0, 0] };

export function run(s: Sheet): Result {
  const walls = s.room.map(b => brushOf(b, U)), dt = s.tick, trace: number[] = [];
  let b: Body = { p: scale(s.start.position, 1 / U), v: scale(s.start.velocity, 1 / U) };
  let hook: V3 | null = null, way: V3 = [0, 0, 0], holds = false;
  for (const i of everyTick(s)) {
    if (!hook && i.keys.includes("use")) {
      // CTFWeaponBase::GetProjectileFireSetup: start beside the eye, aim at what the eye looks at
      const eye: V3 = [b.p[0], b.p[1] + EYE, b.p[2]], look = viewForward(i.yaw, i.pitch), right = flatRight(i.yaw);
      const up: V3 = unit([-look[0] * look[1], 1 - look[1] * look[1], -look[2] * look[1]]);
      const aim = sweep(eye, ma(eye, HOOK_RANGE, look), POINT, walls, 1 / 32).end;
      hook = ma(ma(ma(eye, MUZZLE.forward, look), MUZZLE.right, right), MUZZLE.up, up);
      way = unit(sub(aim, hook));
    }
    if (holds && hook) {
      const middle: V3 = [b.p[0], b.p[1] + 41, b.p[2]], to = sub(hook, middle), dist = len(to);
      b.v = dist > PULL * dt ? scale(to, PULL / dist) : scale(to, 1 / dt); // 445-457
      const near = len(sub(b.p, hook)) ** 2; // from the feet, 461
      if (near < 10000) b.v = scale(unit(b.v), PULL * Math.min(1, Math.max(0, (near - 6400) / 3600))); // 462-466
      b.v[1] -= (GRAVITY * dt) / 2;
      b = flyMove(b, dt, HULL, walls);
      b.v[1] -= (GRAVITY * dt) / 2;
    } // before that the player just stands on the floor
    if (hook && !holds) {
      const hit = sweep(hook, ma(hook, HOOK_SPEED * dt, way), POINT, walls, 1 / 32);
      hook = hit.end;
      holds = hit.fraction < 1; // HookTarget, tf_projectile_arrow.cpp:1411
    }
    trace.push(len(b.v) * U);
  }
  return result(s, trace);
}
