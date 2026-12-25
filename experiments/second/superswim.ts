// Second version of sheet `superswim`: turning the stick back and forth while swimming backwards.
// Source: https://github.com/zeldaret/tww : setSpeedAndAngleSwim (d_a_player_swim.inc:19), setNormalSpeedF
// (d_a_player_main.cpp:2299), daPy_HIO_swim_c0 (d_a_player_HIO_data.inc) and cLib_addCalc (c_lib.cpp:22).
// Speeds here are in the game's units (w of the sheet) per frame, angles in degrees like the yaw of the sheet.
import { play, type Result, type Sheet } from './a-tools';

// daPy_HIO_swim_c0::m, by offset
const MAX_SPEED = 18; // 0x0C
const EASE = 0.02, MAX_STEP = 2, MIN_STEP = 0.5; // 0x18, 0x1C, 0x20: slowing down without the stick
const STICK_POWER = 3; // the 3.0f in setSpeedAndAngleSwim
const BACKWARD = 0x6000 * 360 / 0x10000; // getDirectionFromAngle, d_a_player_main.cpp:2276: more than 135 degrees is "backward"

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // ASSUMPTION: Link is swimming already. Entering the water would keep 75 % of the speed (changeSwimProc).
  variants['enters the water at the start'] = swim(s, 0.75).value;
  return swim(s, 1);
}

function swim(s: Sheet, kept: number): Result {
  const perFrame = s.units.t! / s.units.w!; // m/s to units per frame
  const turned = s.start.yaw * Math.PI / 180;
  const [x, , z] = s.start.velocity;
  // mNormalSpeed is signed along the facing direction, so moving away from it is negative.
  let speed = (-x * Math.sin(turned) - z * Math.cos(turned)) * perFrame * kept;
  let facing = s.start.yaw;

  return play(s, k => {
    // ASSUMPTION: a key is the full stick, and the camera keeps looking along the yaw of the sheet.
    const stick = Number(k.keys.has('forward')) - Number(k.keys.has('back'));
    let push = 0;
    if (stick !== 0) {
      const wanted = stick > 0 ? k.yaw : k.yaw + 180;
      const turn = Math.abs(((wanted - facing) % 360 + 540) % 360 - 180);
      if (turn !== 0 && turn <= BACKWARD) throw new Error('slow turns are not part of this version');
      facing = wanted; // a backward stick turns Link at once
      push = STICK_POWER * Math.cos(turn * Math.PI / 180); // so half a turn pushes with -3
    }
    const target = MAX_SPEED * stick * stick;
    if (target < speed) throw new Error('faster than swimming forward is not part of this version');
    if (push !== 0) speed = Math.min(speed + push, target); // there is no limit for negative speed
    else speed = approach(speed, target);
    return speed / perFrame;
  });
}

/** cLib_addCalc: a part of the way to the target, at least MIN_STEP and at most MAX_STEP, never past it. */
function approach(value: number, target: number): number {
  const gap = target - value;
  const step = Math.min(MAX_STEP, Math.max(MIN_STEP, Math.abs(gap) * EASE));
  return Math.abs(gap) <= step ? target : value + Math.sign(gap) * step;
}
