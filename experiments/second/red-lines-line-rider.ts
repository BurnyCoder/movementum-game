/**
 * Stacked red lines (Line Rider). Source: https://github.com/conundrumer/lr-core, src/line-engine and src/line-rider-engine/lines (AccLine.js, SolidLine.js).
 * A red line moves the point's previous position back by ACC = 0.1 pixel along the line whenever the point collides with it, once per
 * line and frame. Speed is position minus previous position, so every push adds 0.1 pixel per frame: w/t * 0.1 = 0.4 m/s here.
 * Lines on top of each other each give their own push; that is the trick. "facts" of the sheet: 100 lines, 0.001 pixel apart, no friction.
 *
 * Why every line of the stack pushes once per frame:
 * - a point that rests on the top line falls 0.175 pixel in a frame (GRAVITY, constants.js:2), deeper than the lowest line (0.099);
 * - a line only pushes a point that is below it (perpComp > 0, SolidLine.shouldCollide) and then lifts the point onto itself;
 * - lines are asked from the newest to the oldest (ClassicGrid.js, OrderedObjectArray('id', true)). If the newest is the lowest, the
 *   point climbs the stack line by line and gets every push (LineEngine._collideEntities);
 * - at the end it lies on the top line, so the other five of the six rounds of a frame (ITERATE, constants.js:1) add nothing.
 *
 * ASSUMPTION: the stack is drawn from top to bottom. Drawn the other way, the top line lifts the point over all others: one push.
 * ASSUMPTION: the person is touched while their box overlaps the zone, and the whole body gets the push of one point. In the game the
 *   sticks share it among the ten points of sled and rider (rider-data/index.json), four of which lie lowest (y = 5): variant.
 * ASSUMPTION: the push goes along the way of travel (-z); one tick of the sheet is one frame of Line Rider (both 0.025 s).
 */
import { COMFY, U, everyTick, flat, groundFriction, ma, result, type Result, type Sheet, type V3 } from "./b-tools";

const ACC = 0.1; // AccLine.js:6, pixels per frame per frame
const FALL = 0.175; // GRAVITY, constants.js:2, pixels per frame per frame
const LINES = 100, GAP = 0.001; // "facts" of the sheet: number of lines, pixels between them

/** Lines that a point falling onto the stack gets below in one frame; line k lies k * GAP under the top one. */
const reached = (lines: number) => Math.min(lines, Math.ceil(FALL / GAP));

function play(s: Sheet, pushes: number): Result {
  const w = s.units.w!, t = s.units.t!, zone = s.room.find(b => b.tags?.includes("red lines"))!;
  let p: V3 = [...s.start.position], v: V3 = [...s.start.velocity], frames = 0;
  const grip = s.room.find(b => !b.zone)?.friction ?? 1; // the floor of this sheet has 0
  const trace: number[] = [], dt = s.tick, half = (COMFY.gravity * dt) / 2;
  everyTick(s).forEach((_, tick) => {
    // comfortable walking without keys: free fall, then ground friction
    if (p[1] > 0) {
      v = [v[0], v[1] - half, v[2]];
      p = ma(p, dt, v);
      v = [v[0], v[1] - half, v[2]];
      if (p[1] <= 0) { p[1] = 0; v[1] = 0; }
    } else {
      v = groundFriction(v, COMFY.friction * grip, COMFY.slow, dt, 0);
      p = ma(p, dt, v);
    }
    // one Line Rider frame every t seconds
    const due = Math.floor(((tick + 1) * dt) / t + 1e-6);
    if (due > frames) {
      frames = due;
      const inside = Math.abs(p[0] - zone.at[0]) < zone.size[0] / 2 + 16 * U && Math.abs(p[2] - zone.at[2]) < zone.size[2] / 2 + 16 * U
        && p[1] < zone.at[1] + zone.size[1] / 2 && p[1] + 72 * U > zone.at[1] - zone.size[1] / 2;
      if (inside) v = ma(v, pushes * ACC * w / t / flat(v), [v[0], 0, v[2]]);
    }
    trace.push(flat(v));
  });
  return result(s, trace);
}

export const run = (s: Sheet): Result => play(s, reached(LINES));
export const variants = (s: Sheet): Record<string, number> => ({
  "drawn from bottom to top, one push per frame": play(s, 1).value,
  "push shared by the ten points of the rider, four touch": play(s, reached(LINES) * 0.4).value,
});
