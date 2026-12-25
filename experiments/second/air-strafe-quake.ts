/**
 * Air strafe (Quake). Source: https://github.com/id-Software/Quake (WinQuake/sv_user.c, sv_phys.c, cl_input.c).
 * One server frame: SV_ClientThink -> SV_AirMove (sv_user.c 317-371), then SV_Physics_Client adds gravity and moves (sv_phys.c 1059).
 * The room is empty for the whole run, so gravity (all of it before the move, sv_phys.c 371) never changes the flat speed.
 */
import { U, accelerate, everyTick, flat, flatRight, ma, result, scale, type Result, type Sheet, type V3 } from "./b-tools";

const GRAVITY = 800; // sv_gravity, sv_phys.c:43
const ACCELERATE = 10; // sv_accelerate, sv_user.c:168; Quake has no separate value for the air
const MAX_SPEED = 320; // sv_maxspeed, sv_user.c:167
const AIR_CAP = 30; // the wished speed counts as at most 30 when the free room is worked out, SV_AirAccelerate sv_user.c:204-226
const SIDE_SPEED = 350; // cl_sidespeed, cl_input.c:215

export function run(s: Sheet): Result {
  let v: V3 = scale(s.start.velocity, 1 / U), p: V3 = scale(s.start.position, 1 / U);
  const trace: number[] = [];
  for (const i of everyTick(s)) {
    const wish = Math.min(SIDE_SPEED, MAX_SPEED); // SV_AirMove 351-354 cuts the wished speed to sv_maxspeed
    // no friction in the air; the acceleration step uses the full wished speed, only the free room uses the cap of 30
    v = accelerate(v, flatRight(i.yaw), wish, ACCELERATE, s.tick, Math.min(wish, AIR_CAP));
    v = [v[0], v[1] - GRAVITY * s.tick, v[2]];
    p = ma(p, s.tick, v);
    trace.push(flat(v) * U);
  }
  return result(s, trace);
}
