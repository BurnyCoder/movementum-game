/**
 * Flip after driving off an edge (Rocket League). Source: https://github.com/ZealanL/RocketSim (src/Sim/Car/Car.cpp, src/RLConst.h,
 * src/Sim/btVehicleRL, src/Sim/CarConfig.cpp). The timer of 1.25 s that ends the flip only runs after a jump (_UpdateDoubleJumpOrFlip
 * 684-782), so a car that has left the ground without jumping still has its flip three seconds later.
 *
 * ASSUMPTION: 1 uu = 1 cm; Octane; "forward" is throttle 1 and pitch down 1 as on a keyboard; the car stays level, so "forward" of the flip is -z.
 * ASSUMPTION: a wheel holds until its axle is over the edge; the sheet's position is the origin of the car.
 */
import { everyTick, flat, result, type Result, type Sheet, type V3 } from "./b-tools";

const UU = 0.01;
// Coasting: brake 0.15 * 180 * (14.25 + 1/3) (RLConst.h:85, 88), * mass / 3 per wheel (calcFrictionImpulses 308) / mass 180
const COAST_PER_WHEEL = (0.15 * 180 * (14.25 + 1 / 3)) / 3; // 131.25 uu/s2, so 525 with four wheels
const AXLES = [51.25, 51.25, -33.75, -33.75]; // front and rear wheels before the origin, uu, CarConfig.cpp (Octane)
const AIR_THROTTLE = 200 / 3; // THROTTLE_AIR_ACCEL, RLConst.h:92
const FLIP = 500; // FLIP_INITIAL_VEL_SCALE, RLConst.h:109; forwards it does not depend on the speed (:112)
const DAMP = 0.35, DAMP_FROM = 0.15, DAMP_RISING_TO = 0.21, DAMP_TO = 0.65; // FLIP_Z_DAMP_120, _START, _END, FLIP_TORQUE_TIME, RLConst.h:102-105
const MAX_SPEED = 2300, GRAVITY = 650; // RLConst.h:53 and 12
const FLIP_WINDOW = 1.25; // DOUBLEJUMP_MAX_DELAY, RLConst.h:99

function play(s: Sheet, axles: number[]): Result {
  const edge = (s.room[0].at[2] - s.room[0].size[2] / 2) / UU, dt = s.tick, trace: number[] = [];
  let z = s.start.position[2] / UU, v = -s.start.velocity[2] / UU, up = 0, sinceJump = 0, jumped = false, flipped = false, flipTime = 0, before = false;
  for (const i of everyTick(s)) {
    const press = i.keys.includes("jump") && !before, throttle = i.keys.includes("forward") ? 1 : 0;
    before = i.keys.includes("jump");
    const wheels = axles.filter(a => z - a > edge).length;
    if (wheels > 0) {
      if (!throttle) v -= COAST_PER_WHEEL * wheels * dt;
      sinceJump = 0; jumped = flipped = false;
    } else {
      v += AIR_THROTTLE * throttle * dt; // end of _UpdateAirTorque
      sinceJump = jumped ? sinceJump + dt : 0;
      if (press && !flipped && sinceJump < FLIP_WINDOW && throttle) { v += FLIP; flipped = true; flipTime = 0; }
      if (flipped) {
        flipTime += dt; // 776-782: the flip takes the up and down speed away, at first only while falling or for a short time
        if (flipTime <= DAMP_TO && flipTime >= DAMP_FROM && (up < 0 || flipTime < DAMP_RISING_TO)) up *= Math.pow(1 - DAMP, dt * 120);
      }
      up -= GRAVITY * dt; // the physics step comes after all of this
    }
    const total = Math.hypot(v, up); // _FinishPhysicsTick 190-203: the cap holds for the whole speed, falling included
    if (total > MAX_SPEED) { v *= MAX_SPEED / total; up *= MAX_SPEED / total; }
    z -= v * dt;
    trace.push(flat([0, 0, v * UU] as V3));
  }
  return result(s, trace);
}

export const run = (s: Sheet): Result => play(s, AXLES);
export const variants = (s: Sheet): Record<string, number> => ({
  "all four wheels hold until the middle of the car is over the edge": play(s, [0, 0, 0, 0]).value,
  "no coasting brake": play(s, []).value,
});
