// Second version of sheet `prestrafe-simplekz`: turning on the ground raises the maximum speed.
// Sources: addons/sourcemod/scripting/gokz-mode-simplekz.sp of https://github.com/KZGlobalTeam/gokz (CalcPrestrafeVelMod :438,
// convars :39-65), movementapi.sp of https://github.com/danzayau/MovementAPI (UpdateTurning :202), and the ground move
// of gamemovement.cpp (WalkMove :1894, Friction :1611) of https://github.com/ValveSoftware/source-sdk-2013 .
import { accelerate, flat, friction, len, mul, play, toGame, U, wishDirection, type Result, type Sheet } from './a-tools';

const NORMAL_SPEED = 250; // SPEED_NORMAL, gokz.inc:41
const FASTEST_TURN = 0.703125; // PS_MAX_REWARD_TURN_RATE, degrees per tick
const TURN_DECAY = 0.015625; // PS_MAX_TURN_RATE_DECREMENT, degrees per tick
const MAX_BONUS = 26.54321; // PS_SPEED_MAX
const REWARD = 0.35; // PS_SPEED_INCREMENT per tick
const GRACE = 3; // PS_GRACE_TICKS
const ACCELERATE = 6.5, FRICTION = 5.2; // sv_accelerate, sv_friction of the mode
const STOP_SPEED = 80; // ASSUMPTION: default sv_stopspeed of CS:GO, not set by the mode; no effect above 80 u/s

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // The plugin compares the yaw of the new command with the eye angles that it stored in the same hook one command
  // earlier (:181 and :474). That hook runs before the game copies the command into the eye angles (player.cpp:3792;
  // extensions/sdktools/vnatives.cpp:876 of SourceMod reads those), so the stored yaw is two commands old and a steady
  // turn counts double. ASSUMPTION: CS:GO keeps the order of the 2013 engine there.
  // The comment beside the constant ("degrees per tick") and the wiki of the mode ("90 degrees per second or faster")
  // suggest that its author wanted the turn of one tick.
  variants['turn of one tick'] = prestrafe(s, 1, true).value;
  // The ground move of 2013 lets a turning player run faster than the maximum speed. CS:GO does not: the wiki
  // (https://github.com/KZGlobalTeam/gokz/wiki/SimpleKZ) calls 250 u/s "the normal speed cap" and 276.54 u/s "the
  // maximum speed you can reach". ASSUMPTION: the game cuts the speed right after the acceleration.
  variants['speed not capped, as in the 2013 engine'] = prestrafe(s, 2, false).value;
  return prestrafe(s, 2, true);
}

function prestrafe(s: Sheet, ticksCompared: number, capped: boolean): Result {
  let vel = toGame(s.start.velocity);
  // ASSUMPTION: no bonus yet, and the keys and the view were the same before the run.
  let bonus = 0, factor = 1, turnRate = 0, idle = 0, turnedLeft = false;
  const yaws = [s.start.yaw, s.start.yaw, s.start.yaw]; // of the commands before this one, newest first

  /** CalcPrestrafeVelMod for a player on the ground. */
  function updateBonus(yaw: number): void {
    idle++;
    const speed = flat(vel);
    if (speed < 1e-6) { bonus = turnRate = 0; factor = 1; return; }
    const own = Math.min(NORMAL_SPEED, speed / factor); // speed without the bonus
    const share = own / NORMAL_SPEED;
    const last = yaws[0] - yaws[1]; // "turning" is set after a tick, for the tick that is over
    let next = bonus;
    if (last !== 0) {
      if ((last > 0) !== turnedLeft) { next = turnRate = 0; factor = 1; }
      turnedLeft = last > 0;
      const ticks = idle <= GRACE ? idle : 1; // a turn after a short pause counts for the pause too
      const rate = Math.min(FASTEST_TURN, Math.abs(yaw - yaws[ticksCompared - 1]) / ticks);
      turnRate = Math.max(rate, turnRate - TURN_DECAY * ticks);
      next += REWARD * Math.min(1, turnRate / FASTEST_TURN) * share * ticks;
      idle = 0;
    } else if (idle > GRACE) turnRate = Math.max(0, turnRate - TURN_DECAY);
    bonus = Math.min(next, MAX_BONUS * share * Math.min(1, turnRate / FASTEST_TURN));
    factor = 1 + bonus / own;
  }

  return play(s, k => {
    updateBonus(k.yaw);
    const maxSpeed = NORMAL_SPEED * factor; // DHooks_OnGetPlayerMaxSpeed, :187
    vel = friction(vel, FRICTION, STOP_SPEED, s.tick);
    const dir = wishDirection(k); // the keys ask for more than the maximum speed, so WalkMove cuts to it
    vel = accelerate(vel, dir, len(dir) * maxSpeed, ACCELERATE, s.tick);
    if (capped) vel = mul(vel, Math.min(1, maxSpeed / flat(vel)));
    yaws.unshift(k.yaw);
    return len(mul(vel, U));
  });
}
