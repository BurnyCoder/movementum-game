/**
 * Slippery edges (Jak and Daxter), the ground part of the boosted uppercut.
 * Sources: https://github.com/open-goal/jak-project, goal_src/jak1/engine/collide/surface-h.gc (surfaces), engine/target/target.gc (states),
 * engine/target/logic-target.gc (friction) and engine/target/collide-reaction-target.gc:94 (edge test); https://wiki.jakspeedruns.com/Boosted_Uppercut.
 * 1. At an edge that holds up less than 95 % of Jak the ground counts as *edge-surface*, with a fifth of the friction of stone.
 * 2. The wind-up (state target-attack-uppercut, target.gc:1493-1515) sets the body's own surface to *turn-around-mods* (1500).
 * 3. Every frame the two surfaces are multiplied, number by number (build-conversions, logic-target.gc:19; surface-mult!, surface-h.gc):
 *    friction 0.1 * 30720 = 3072 units/s^2, and all three "seek" values (the acceleration along the stick) 0, so nothing speeds Jak up.
 * 4. Without the stick the wished speed is 0, so each frame takes off fric * max(1, speed / nonlin-fric-dist) (logic-target.gc:421-424).
 *    Above 1.25 m/s this is 0.6 of the speed per second.
 *
 * ASSUMPTION: on the 0.2 m wide beam the person hangs over on both sides all the time, so every tick is on the edge surface.
 * ASSUMPTION: the tick before "fire" is comfortable walking on an edge (friction scaled by Jak's ratio 30720 / 153600); it ends at 10 m/s.
 */
import { comfyGround, everyTick, flat, result, type Result, type Sheet, type V3 } from "./b-tools";

const STONE = 153600, EDGE = 30720, KNEE = 5120, METER = 4096; // surface-h.gc ~922 and 951-952: fric, nonlin-fric-dist; units per metre
const WIND_UP = 0.1; // fric of *turn-around-mods*, surface-h.gc:210; its nonlin-fric-dist is 1 (211)

function play(s: Sheet, slow: (v: V3, dt: number) => V3 | null, ratio: number): Result {
  let v: V3 = [...s.start.velocity];
  const trace: number[] = [];
  for (const i of everyTick(s)) {
    v = (i.keys.includes("fire") ? slow(v, s.tick) : null) ?? comfyGround(v, i, s.tick, ratio);
    trace.push(flat(v));
  }
  return result(s, trace);
}

/** Friction with Jak's own numbers: fric * max(1, speed / nonlin-fric-dist), logic-target.gc:422-424. */
const jak = (fric: number) => (v: V3, dt: number): V3 => {
  const speed = flat(v);
  if (speed === 0) return v;
  const left = Math.max(0, speed - (fric / METER) * Math.max(1, (speed * METER) / KNEE) * dt) / speed;
  return [v[0] * left, 0, v[2] * left];
};

export const run = (s: Sheet): Result => play(s, jak(WIND_UP * EDGE), EDGE / STONE);
export const variants = (s: Sheet): Record<string, number> => ({
  "wind-up in the middle of the ground (stone)": play(s, jak(WIND_UP * STONE), 1).value,
  "edge friction without the surface of the wind-up": play(s, jak(EDGE), EDGE / STONE).value,
  "comfortable walking, friction scaled by edge / stone": play(s, () => null, EDGE / STONE).value,
  "comfortable walking, normal friction": play(s, () => null, 1).value,
});
