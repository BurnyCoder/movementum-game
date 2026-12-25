// Second version of sheet `tm-air-gas`: a flying Stadium car with the gas held.
// Sources: physics/bugs/coast-drag.md of https://github.com/cheatoskar/trackmania-internals , and the port it
// names, https://github.com/Skycrafter-dev/ForeverValidator (compute_corpus_forces.cpp:135-190 gravity and air
// drag, dyna_core.cpp:229-271 one Euler step, physics_step.cpp:20-31 number of steps in a tick).
import { add, len, mul, play, type Result, type Sheet, type V } from './a-tools';

const GRAVITY = 10; // m/s^2, field (0, -10, 0), replay_simulation_definition.cpp:60
const AIR_DRAG = 0.1; // force per m/s while no wheel touches the ground (linearFluidFriction), also in the note
const TOP_SPEED = 1000 / 3.6; // the cap of ClampLinearSpeed
const STEP_LENGTH = 0.3; // metres the car may travel in one step

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // With gas ApplyFrictionForces gives no force at all (the brake of 1.0 + 0.30 v exists only without gas).
  // What is left is the air drag, a force that is divided by the mass of the car.
  // ASSUMPTION: the mass is 800, the only number for it in the source (replay_vehicle_tuning_definition.cpp:31);
  // the real one is in the game's files. This agrees with the note: "holding gas in the air keeps the speed".
  // The speeds in its table (359 to 363 km/h and 909 to 839 km/h) leave room for about 0 to 0.03 per second of
  // drag, and exclude the 0.1 per second that a mass of 1 would give.
  variants['mass 1: air drag of 0.1 per second'] = fly(s, 1).value;
  return fly(s, 800);
}

function fly(s: Sheet, mass: number): Result {
  let height = s.start.position[1];
  let v: V = s.start.velocity; // this sheet needs no other units: x right, y up, z back, in metres
  return play(s, k => {
    if (!k.keys.has('forward')) throw new Error('coasting is not part of this version');
    const steps = Math.trunc(s.tick * len(v) / STEP_LENGTH) + 1, dt = s.tick / steps;
    for (let i = 0; i < steps; i++) {
      height += v[1] * dt;
      v = add(v, mul(add([0, -GRAVITY, 0], mul(v, -AIR_DRAG / mass)), dt));
      v = mul(v, Math.min(1, TOP_SPEED / len(v)));
    }
    if (height < 1) throw new Error('the car reached the ground');
    return Math.hypot(v[0], v[2]);
  });
}
