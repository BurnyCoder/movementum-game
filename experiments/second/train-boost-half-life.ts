/**
 * Train boost (Half-Life). Sources: https://github.com/ValveSoftware/halflife, dlls/plats.cpp (CFuncTrackTrain::Blocked 1006-1028) and
 * dlls/combat.cpp (TakeDamage 837-896, DamageForce 1020-1030); walking from pm_shared/pm_shared.c; the engine's side of a moving piece from
 * the published rebuild https://github.com/rehlds/ReHLDS, rehlds/engine/sv_phys.cpp (SV_PushMove 470-584).
 * A train that is blocked by somebody sets their velocity to dmg u/s away from its origin and hurts them for dmg. Damage pushes by
 * dmg * 5 * (32*32*72 / volume of the body), at most 1000, so a crouching body (half the volume) flies twice as fast.
 *
 * When is a train blocked? SV_PushMove first moves the train, then moves everybody inside it by the same step (542), and calls Blocked
 * (572) only for somebody who is still inside after that (546). "facts" of the sheet: nothing stands behind the player, so they are carried
 * along at the speed of the train, Blocked never runs, and nothing writes to their velocity: the flat speed stays 0. The boost needs
 * something that holds the player; the variants "contact counts as blocking" show it.
 *
 * ASSUMPTION: the engine of the game does what its published rebuild does. "flat speed" is the player's own velocity, not the carrying.
 * ASSUMPTION: rounding is left out (SLACK). Here the train arrives with a gap of exactly 0, where the engine's 32-bit numbers could
 *   by chance still see the player inside and call Blocked.
 * ASSUMPTION: the origin of the train is the middle of its box; no armour.
 */
import { U, everyTick, flat, groundFriction, len, ma, result, scale, sub, unit, type Result, type Sheet, type V3 } from "./b-tools";

const FRICTION = 4, STOP_SPEED = 100; // sv_friction, sv_stopspeed, ReHLDS engine/sv_phys.cpp:52-53
const DUCK_TIME = 0.4; // TIME_TO_DUCK, pm_shared.c
const SLACK = 1e-6; // u, against rounding
const FORCE_CAP = 1000, FORCE = 5; // DamageForce, combat.cpp:1020-1030

/** Speed that the damage gives a body of this height (DamageForce). */
const force = (dmg: number, height: number) => Math.min(FORCE_CAP, dmg * ((32 * 32 * 72) / (32 * 32 * height)) * FORCE);

function play(s: Sheet, dmg: number, crouches: boolean, contactBlocks: boolean): Result {
  const dt = s.tick, box = s.room.find(b => b.tags?.includes("train"))!, trace: number[] = [];
  const size = scale(box.size, 1 / U), start = scale(box.at, 1 / U), way = scale(box.motion!.by, 1 / U / box.motion!.every);
  let feet = scale(s.start.position, 1 / U), v = scale(s.start.velocity, 1 / U), ducking = 0, train = start;
  feet[1] = 0; // the 1 mm above the floor is within the ground check of 2 u
  for (const i of everyTick(s)) {
    // --- the player's own command runs before the things of the map: friction only, no movement keys
    ducking = crouches && i.keys.includes("crouch") ? ducking + dt : 0;
    const height = ducking >= DUCK_TIME ? 36 : 72; // PM_Duck 1964: the small hull after 0.4 s on the ground
    v = groundFriction([v[0], 0, v[2]], FRICTION, STOP_SPEED, dt); // on the ground the vertical speed is cleared
    if (len(v) < 1) v = [0, 0, 0]; // PM_WalkMove
    feet = ma(feet, dt, v);
    // --- the train moves by its speed
    const next = ma(train, dt, way), carried = ma(feet, dt, way), centre: V3 = [feet[0], height / 2, feet[2]];
    const insideTrain = (at: V3) => { // SV_TestEntityPosition against the moved train
      const d = sub([at[0], height / 2, at[2]], next);
      return Math.abs(d[0]) < size[0] / 2 + 16 - SLACK && Math.abs(d[1]) < (size[1] + height) / 2 && Math.abs(d[2]) < size[2] / 2 + 16 - SLACK;
    };
    const touches = insideTrain(feet);
    if (touches && (contactBlocks || insideTrain(carried))) {
      // the train stays where it was and calls Blocked
      const away = unit(sub(centre, train)); // origin of a player = middle of the hull
      v = scale(away, dmg);
      if (dmg > 0) v = ma(v, -force(dmg, height), unit(sub(ma(train, -10, [0, 1, 0]), centre))); // from 10 u under the middle of the train
    } else {
      if (touches) feet = carried;
      train = next;
    }
    trace.push(flat(v) * U);
  }
  return result(s, trace);
}

const DMG = 100; // "facts" of the sheet
export const run = (s: Sheet): Result => play(s, DMG, true, false);
export const variants = (s: Sheet): Record<string, number> => ({
  "contact counts as blocking": play(s, DMG, true, true).value,
  "contact counts as blocking, standing": play(s, DMG, false, true).value,
  "contact counts as blocking, dmg 2 (default in plats.cpp)": play(s, 2, true, true).value,
});
