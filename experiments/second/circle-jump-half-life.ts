// Second version of sheet `circle-jump-half-life`: running on the ground while the view turns.
// Source: pm_shared.c of https://github.com/ValveSoftware/halflife (order of a tick: PM_PlayerMove :2954).
// The run never jumps, so only friction (:1202) and ground acceleration (:990, :1034) act.
import { flat, halfLifeTick, hlStart, play, U, world, type Result, type Sheet } from './a-tools';

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // ASSUMPTION: forward was already held before the run, so the first tick counts the key in full.
  // The game client gives a key pressed in this very frame half its weight (hldoc player.rst, "0.5 in the first frame").
  variants['first tick of the key counts half'] = playWith(s, 0.5).value;
  return playWith(s, 1);
}

function playWith(s: Sheet, firstShare: number): Result {
  const room = world(s), p = hlStart(s);
  return play(s, k => {
    halfLifeTick(p, k, s.tick, room, k.n === 1 ? firstShare : 1);
    return flat(p.vel) * U;
  });
}
