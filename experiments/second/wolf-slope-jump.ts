/**
 * Wolf jump on a slope (Castlevania: Symphony of the Night).
 * Source: https://github.com/Xeeynamo/sotn-decomp/blob/master/src/dra/wolfForm.c, func_8012CCE4 (240-289).
 * A running wolf that jumps while it faces up a slope gets the upward speed |velocityX| + 3.5 pixels per frame instead of 3.5.
 *
 * ASSUMPTION: walking at 7 m/s (3.1 pixels per frame) counts as the wolf's run (step_s 2, D_800B0914 2; the run keeps at least 3).
 * ASSUMPTION: 20 degrees is a proper slope and not one with the flag TOUCHING_SLIGHT_SLOPE, for which the rule does not hold.
 * ASSUMPTION: the walking speed is horizontal, like velocityX in the game; the box stands on the slope from the start.
 */
import { COMFY, comfyGround, everyTick, flat, result, type Result, type Sheet, type V3 } from "./b-tools";

const JUMP = 3.5; // pixels per frame, line 241 (up is negative there)

function play(s: Sheet, rule: (horizontal: number, px: number) => number): Result {
  const px = s.units.w! / s.units.t!; // one pixel per frame in m/s
  const rise = Math.tan(((s.room[0].pitch ?? 0) * Math.PI) / 180); // positive pitch lifts the end towards -z
  let v: V3 = [...s.start.velocity], ground = true, before = false, height = 0; // height over the slope under the feet
  const trace: number[] = [], half = (COMFY.gravity * s.tick) / 2;
  for (const i of everyTick(s)) {
    const jump = i.keys.includes("jump") && !before;
    before = i.keys.includes("jump");
    if (ground) {
      const uphill = -v[2] * rise > 0;
      if (jump) { v = [v[0], uphill ? rule(flat(v), px) : JUMP * px, v[2]]; ground = false; }
      else v = comfyGround([v[0], 0, v[2]], i, s.tick);
    }
    if (!ground) {
      // in the air: 3 x wished speed, but the speed along the keys is already the wished one
      v[1] -= half;
      height += (v[1] + v[2] * rise) * s.tick;
      v[1] -= half;
      if (height <= 0) { height = 0; ground = true; v[1] = 0; }
    }
    trace.push(v[1]);
  }
  return result(s, trace);
}

export const run = (s: Sheet): Result => play(s, (h, px) => h + JUMP * px);
export const variants = (s: Sheet): Record<string, number> => ({
  "speed counted along the slope (7 cos 20)": play(s, (h, px) => h * Math.cos((s.room[0].pitch! * Math.PI) / 180) + JUMP * px).value,
  "20 degrees counts as a slight slope": play(s, (_, px) => JUMP * px).value,
  "comfortable jump of 6.8 m/s instead of 3.5 pixels": play(s, h => h + COMFY.jump).value,
});
