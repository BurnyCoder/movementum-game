/**
 * Conc throw (Fortress Forever). Sources: https://github.com/fortressforever-2013/fortressforever-src, mp/src/game:
 * shared/ff/grenades/ff_grenade_concussion.cpp and ff_grenade_base.cpp, server/ff/ff_player.cpp (throw),
 * shared/ff/ff_player_shared.cpp (priming), shared/ff/ff_gamemovement.cpp (walking).
 * Everything happens over a flat floor, so the floor is a height.
 *
 * ASSUMPTION: a scout (400 u/s, scripts/ff_playerclass_scout.txt:23); the grenade is a point; a player moves before the other things of a tick;
 * the grenade first moves in the tick after the throw.
 */
import { U, accelerate, everyTick, flat, groundFriction, keyDirection, len, ma, result, scale, sub, viewForward, type Result, type Sheet, type V3 } from "./b-tools";

const FUSE = 3.81, DELAY = 0.5, THROW_UP = 18.5, THROW_SPEED = 660; // ff_player.cpp:68-73, 215
const GRENADE_GRAVITY = 0.8, FRICTION = 0.3, ELASTICITY = 0.7; // ff_grenade_base.h:41, 44-45
const RADIUS = 280; // ff_grenade_concussion.cpp:129
const GRAVITY = 800, STOP_SPEED = 100, ACCELERATE = 10, AIR_ACCELERATE = 10, GROUND_FRICTION = 5, AIR_CAP = 30; // movevars_shared.cpp:37-90
const JUMP = 268.6261342; // ff_gamemovement.cpp, CheckJumpButton
const MIDDLE = 36; // origin of a player over the feet, ff_gamerules.cpp:90
const SCOUT = 400, MEDIC = 320; // scripts/ff_playerclass_*.txt:23

function play(s: Sheet, maxSpeed: number, fuse = FUSE): Result {
  const dt = s.tick, trace: number[] = [];
  let feet = scale(s.start.position, 1 / U), v = scale(s.start.velocity, 1 / U), ground = true;
  let primed = -1, before = false, tick = 0;
  let grenade: { p: V3; v: V3; rests: boolean; thrown: number } | null = null;
  for (const i of everyTick(s)) {
    // --- priming and throwing (ff_player_shared.cpp:2705-2806): press primes, release throws, not before half a second
    const held = i.keys.includes("use");
    if (held && !before) primed = tick;
    if (!held && primed >= 0 && !grenade && (tick - primed) * dt >= DELAY) {
      const look = viewForward(i.yaw, i.pitch + THROW_UP); // ff_player.cpp:5549
      grenade = { p: ma(feet, MIDDLE, [0, 1, 0]), v: scale(look, THROW_SPEED), rests: false, thrown: tick };
    }
    before = held;
    // --- player: FullWalkMove with half gravity, jump, friction, acceleration, move, half gravity
    if (!ground) v = [v[0], v[1] - (GRAVITY * dt) / 2, v[2]];
    if (i.keys.includes("jump") && ground) { v = [v[0], JUMP - (GRAVITY * dt) / 2, v[2]]; ground = false; } // CheckJumpButton 467 and 478: it takes half a tick of gravity itself
    const dir = keyDirection(i), wish = len(dir) * maxSpeed;
    if (ground) v = accelerate(groundFriction(v, GROUND_FRICTION, STOP_SPEED, dt), dir, wish, ACCELERATE, dt);
    else v = accelerate(v, dir, wish, AIR_ACCELERATE, dt, Math.min(wish, AIR_CAP));
    feet = ma(feet, dt, v);
    if (!ground) {
      if (feet[1] <= 0) { feet[1] = 0; v = [v[0], 0, v[2]]; ground = true; }
      else v = [v[0], v[1] - (GRAVITY * dt) / 2, v[2]];
    }
    // --- grenade: thinks first, then flies (PhysicsToss)
    if (grenade && tick > grenade.thrown) {
      if ((tick - primed) * dt > fuse + 1e-9) { // GrenadeThink, ff_grenade_base.cpp:206
        const d = sub(ma(feet, MIDDLE, [0, 1, 0]), grenade.p), dist = len(d);
        if (dist <= RADIUS && dist >= 16) { // Explode, ff_grenade_concussion.cpp:347-366: the velocity is replaced
          const side = 8.4 - 0.015 * dist, up = 12.6 - 0.0225 * dist;
          v = [d[0] * side, d[1] * up, d[2] * side];
          ground = false;
        } else if (dist < 16) v = [v[0] * 2.74, v[1] * 4.1, v[2] * 2.74]; // same push as a grenade in the hand, 319-345
        grenade = null; primed = -1;
      } else if (!grenade.rests) {
        const g = GRAVITY * GRENADE_GRAVITY * dt, move: V3 = [grenade.v[0] * dt, (grenade.v[1] - g / 2) * dt, grenade.v[2] * dt]; // PhysicsAddGravityMove
        grenade.v[1] -= g;
        const part = grenade.p[1] + move[1] < 0 ? grenade.p[1] / -move[1] : 1;
        grenade.p = ma(grenade.p, part, move);
        if (part < 1) { // ResolveFlyCollisionCustom, ff_grenade_base.cpp:306; the rest of the tick is lost
          grenade.p[1] = 0;
          grenade.v = scale([grenade.v[0], -grenade.v[1] * ELASTICITY, grenade.v[2]], 1 - FRICTION);
          if (len(grenade.v) < 30) grenade.rests = true; // 395
        }
      }
    }
    trace.push(flat(v) * U);
    tick++;
  }
  return result(s, trace);
}

export const run = (s: Sheet): Result => play(s, SCOUT);
export const variants = (s: Sheet): Record<string, number> => ({
  "medic, 320 u/s": play(s, MEDIC).value,
  // 3.81 s are exactly 254 ticks of 0.015 s and the test is "later than", so rounding in the game's 32-bit clock can decide between two ticks
  "explodes one tick earlier": play(s, SCOUT, FUSE - s.tick).value,
});
