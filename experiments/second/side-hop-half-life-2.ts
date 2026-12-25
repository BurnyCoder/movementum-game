// Second version of sheet `side-hop-half-life-2`: jumping while looking away from the way of travel.
// Source: src/game/shared/gamemovement.cpp of https://github.com/ValveSoftware/source-sdk-2013 :
// CheckJumpButton :2353, FinishDuck :4291; the cause is described at https://wiki.sourceruns.org/en/Source/Accelerated_Hop .
import { add, flat, HL2_GRAVITY, mul, play, sourceFindGround, sourceTick, toGame, U, view, world,
  type Result, type Sheet, type SourcePlayer } from './a-tools';

const MAX_SPEED = 190; // hl2_normspeed, src/game/server/hl2/hl2_player.cpp:87
const JUMP_SPEED = 160; // flMul of the Half-Life 2 build
const DUCK_BOOST = 0.1; // flSpeedBoostPerc of a ducked player

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // ASSUMPTION: the player stands at the start and presses crouch on the first tick. Ducking in the air pulls
  // the feet up by 36 u, so the first landing comes later than for a player who is ducked already.
  // A player counts as landed while still up to 2 u above the floor and jumps from there (also in the versions of
  // 2006 and 2007, github.com/alliedmodders/hl2sdk), so the time between two jumps is 35 or 36 ticks.
  variants['ducked before the run'] = hop(s, true).value;
  return hop(s, false);
}

function hop(s: Sheet, ducked: boolean): Result {
  const room = world(s);
  const p: SourcePlayer = { pos: toGame(s.start.position), vel: toGame(s.start.velocity), onGround: false, ducked };
  return play(s, k => {
    // ASSUMPTION: single player with the suit on and not sprinting.
    if (k.keys.has('crouch') && !p.ducked) { // Duck() runs before the move; in the air it finishes at once
      p.ducked = true;
      p.pos = add(p.pos, [0, 0, 72 - 36]);
      sourceFindGround(p, room);
    }
    sourceTick(p, s.tick, room, false, () => {
      // ASSUMPTION: auto-hop (the sheet lists it under "alsoOn") means that a held jump key counts again on every landing.
      if (!p.onGround || !k.keys.has('jump')) return;
      p.onGround = false;
      p.vel = [p.vel[0], p.vel[1], JUMP_SPEED]; // set, not added, while ducking
      // The bonus along the view is meant to stop at 110 % of the maximum speed. Without a forward key it is 0
      // minus everything above that: the "brake" pushes opposite to the view, wherever the player moves.
      const bonus = -Math.max(0, flat(p.vel) - MAX_SPEED * (1 + DUCK_BOOST));
      p.vel = add(p.vel, mul(view(k.yaw, 0).forward, bonus));
      p.vel = add(p.vel, [0, 0, -HL2_GRAVITY * s.tick / 2]); // the jump calls FinishGravity a first time, :2497
    });
    return flat(p.vel) * U;
  });
}
