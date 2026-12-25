// Second version of sheet `double-jump-cpm`: a jump onto a step and a second, stronger jump from it.
// Sources: game/bg_pmove.c, bg_slidemove.c and bg_promode.c of https://github.com/xzero450/revolution (CPM);
// https://github.com/pbrochart/oaunofficial (bg_promode.c) has the same settings.
import { play, q3Start, q3Tick, U, world, type Result, type Sheet } from './a-tools';

const CPM = {
  friction: 8, // pm_friction of pro mode, CPM_UpdateSettings in bg_promode.c
  secondJump: 100, // cpm_pm_jump_z, added when the last jump is less than 400 ms old, bg_pmove.c:366
};

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // The velocity is rounded to whole numbers after every tick (bg_pmove.c:2160; the sheet names the rule too). The
  // value depends on it: with 8 ms ticks 6.4 u/s of gravity become 6 and the jump gets higher. Without rounding it is
  // at most 45.6 u high, so the player runs into the side of the 48 u step.
  variants['velocity not rounded'] = jumpTwice(s, false).value;
  return jumpTwice(s, true);
}

function jumpTwice(s: Sheet, snap: boolean): Result {
  const room = world(s), p = q3Start(s);
  return play(s, k => {
    q3Tick(p, k, s.tick * 1000, room, { ...CPM, snap });
    return p.vel[2] * U;
  });
}
