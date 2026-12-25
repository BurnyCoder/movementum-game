/**
 * Wall strafe (Half-Life). Source: https://github.com/ValveSoftware/halflife/blob/master/pm_shared/pm_shared.c
 * Tick in the air (PM_PlayerMove 2954): half gravity (747), PM_AirMove 1417 = PM_AirAccelerate 1279 then PM_FlyMove 794, half gravity.
 * The wall takes away the speed into it, so the part along the wall can keep growing by up to 30 u/s of wished speed.
 */
import { U, accelerate, brushOf, everyTick, flat, flatRight, flyMove, result, scale, type Body, type Hull, type Result, type Sheet } from "./b-tools";

const GRAVITY = 800; // sv_gravity, ReHLDS engine/sv_phys.cpp:49 (https://github.com/rehlds/ReHLDS), the published rebuild of the engine
const AIR_ACCELERATE = 10; // sv_airaccelerate, ReHLDS engine/sv_main.cpp:127
const MAX_SPEED = 320; // sv_maxspeed, ReHLDS engine/sv_user.cpp:47
const SIDE_SPEED = 400; // cl_sidespeed, cl_dll/input.cpp:990
const AIR_CAP = 30; // PM_AirAccelerate 1291
const HULL: Hull = { mins: [-16, -36, -16], maxs: [16, 36, 16] }; // standing hull 0, 32 x 72 u; origin 36 u above the feet

export function run(s: Sheet): Result {
  const walls = s.room.map(b => brushOf(b, U)), trace: number[] = [];
  let b: Body = { p: scale(s.start.position, 1 / U), v: scale(s.start.velocity, 1 / U) };
  b.p[1] += 36;
  const half = (GRAVITY * s.tick) / 2;
  for (const i of everyTick(s)) {
    const wish = Math.min(SIDE_SPEED, MAX_SPEED); // 1446-1450
    b.v = [b.v[0], b.v[1] - half, b.v[2]];
    b.v = accelerate(b.v, flatRight(i.yaw), wish, AIR_ACCELERATE, s.tick, AIR_CAP);
    b = flyMove(b, s.tick, HULL, walls);
    b.v = [b.v[0], b.v[1] - half, b.v[2]];
    trace.push(flat(b.v) * U);
  }
  return result(s, trace);
}
