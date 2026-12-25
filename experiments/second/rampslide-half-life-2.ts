// Second version of sheet `rampslide-half-life-2`: sliding up a 20 degree ramp too fast to stand on it.
// Source: src/game/shared/gamemovement.cpp of https://github.com/ValveSoftware/source-sdk-2013 :
// FullWalkMove :2024, TryPlayerMove :2559, ClipVelocity :3191, CategorizePosition :3868 (rising faster than
// 140 u/s is never "on the ground", so there is no friction). The rules are in a-tools.ts.
import { flat, play, sourceTick, toGame, U, world, type Result, type Sheet, type SourcePlayer } from './a-tools';

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // ASSUMPTION: sv_wallbug keeps its default 0 of the published source (:56), which pushes a sliding player
  // 1/32 u/s off the plane. With 1 the clipping is that of the engines before it.
  variants['sv_wallbug 1'] = slide(s, true).value;
  return slide(s, false);
}

function slide(s: Sheet, wallbug: boolean): Result {
  const room = world(s);
  const p: SourcePlayer = { pos: toGame(s.start.position), vel: toGame(s.start.velocity), onGround: false, ducked: false };
  return play(s, () => {
    sourceTick(p, s.tick, room, wallbug);
    return flat(p.vel) * U;
  });
}
