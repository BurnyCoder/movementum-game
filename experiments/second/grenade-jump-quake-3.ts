// Second version of sheet `grenade-jump-quake-3`: a grenade at the feet lifts a jump.
// Source: https://github.com/ioquake/ioq3 , code/game: g_weapon.c, g_missile.c, g_combat.c, g_active.c, bg_misc.c
// (the same rules as in https://github.com/id-Software/Quake-III-Arena).
import { add, dot, len, mul, play, Q3_GRAVITY, Q3_HULL, q3Start, q3Tick, sub, trace, U, unit, view, world,
  type Hull, type Result, type Sheet, type V } from './a-tools';

const VQ3 = { friction: 6, secondJump: 0, snap: true }; // bg_pmove.c:44, :2015
const POINT: Hull = { mins: [0, 0, 0], maxs: [0, 0, 0] }; // a missile has no size
const EYES = 26; // DEFAULT_VIEWHEIGHT, bg_public.h:52
const SPLASH = 100, RADIUS = 150, FUSE = 2500; // fire_grenade, g_missile.c:569-579
const KNOCKBACK = 1000; // g_knockback, g_main.c

/** SnapVector of the game code cuts the decimals off, q_shared.h:573. */
const cut = (v: V): V => [Math.trunc(v[0]), Math.trunc(v[1]), Math.trunc(v[2])];

interface Grenade { base: V; speed: V; since: number; at: V; resting: boolean; explodes: number }

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // ASSUMPTION: the server runs one frame per tick: the player's command is played at the time of the frame
  // before, then the frame moves the missiles (g_main.c:1796 and :1842). The other order fires one frame later.
  variants['command played at the time of its own frame'] = grenadeJump(s, 0).value;
  return grenadeJump(s, 1);
}

function grenadeJump(s: Sheet, framesBefore: number): Result {
  const room = world(s), p = q3Start(s), msec = s.tick * 1000;
  let grenade: Grenade | null = null, fired = false;

  return play(s, k => {
    const now = k.n * msec, commandTime = now - framesBefore * msec;
    q3Tick(p, k, msec, room, VQ3);
    // ASSUMPTION: the launcher is ready at the start, so it fires on the first tick; one shot, because the
    // 800 ms of reloading are longer than the key is held.
    if (k.keys.has('fire') && !fired) { fired = true; grenade = throwGrenade(p.pos, k.yaw, k.pitch, commandTime); }
    if (grenade) {
      moveGrenade(grenade, now - msec, now);
      if (now >= grenade.explodes) { explode(cut(placeAt(grenade, now))); grenade = null; }
    }
    return (p.pos[2] - 24) * U; // the origin is 24 u above the feet
  });

  function throwGrenade(origin: V, yaw: number, pitchUp: number, time: number): Grenade {
    const steepest = 16000 * 360 / 65536; // PM_UpdateViewAngles, bg_pmove.c:1797: 87.89 degrees
    const aim = view(yaw, Math.max(-steepest, Math.min(steepest, pitchUp))).forward;
    const muzzle = cut(add(add(cut(origin), [0, 0, EYES]), mul(aim, 14))); // CalcMuzzlePointOrigin, g_weapon.c:787
    const speed = cut(mul(unit(add(aim, [0, 0, 0.2])), 700)); // a bit upwards, g_weapon.c:375; speed, g_missile.c:588; 50 ms ahead, :586
    return { base: muzzle, speed, since: time - 50, at: muzzle, resting: false, explodes: time + FUSE };
  }

  /** BG_EvaluateTrajectory and ...Delta for TR_GRAVITY, bg_misc.c:1225 and :1268. */
  function placeAt(g: Grenade, time: number): V {
    if (g.resting) return g.base;
    const t = (time - g.since) / 1000;
    return add(add(g.base, mul(g.speed, t)), [0, 0, -Q3_GRAVITY * t * t / 2]);
  }

  /** G_RunMissile and G_BounceMissile, g_missile.c:447 and :33. The thrower is never in the way. */
  function moveGrenade(g: Grenade, before: number, time: number): void {
    const t = trace(room, POINT, g.at, placeAt(g, time), 0.125, 0.125);
    if (t.startSolid) throw new Error('grenade inside a wall');
    g.at = t.end;
    if (t.fraction === 1) return;
    const hit = Math.trunc(before + (time - before) * t.fraction); // whole milliseconds
    const v = add(g.speed, [0, 0, -Q3_GRAVITY * (hit - g.since) / 1000]);
    g.speed = mul(sub(v, mul(t.normal, 2 * dot(v, t.normal))), 0.65); // EF_BOUNCE_HALF
    if (t.normal[2] > 0.2 && len(g.speed) < 40) { g.resting = true; g.base = g.at; return; }
    g.at = add(g.at, t.normal);
    g.base = g.at;
    g.since = time;
  }

  /** G_RadiusDamage and G_Damage, g_combat.c:1133 and :897. */
  function explode(centre: V): void {
    // The linked box is one unit larger on every side (sv_world.c:274) and stands at the origin without decimals.
    const linked = cut(p.pos);
    const gap = centre.map((c, i) =>
      Math.max(0, linked[i] + Q3_HULL.mins[i] - 1 - c, c - linked[i] - Q3_HULL.maxs[i] - 1)) as V;
    const distance = len(gap);
    if (distance >= RADIUS) return;
    const points = Math.trunc(SPLASH * (1 - distance / RADIUS));
    const push = unit(add(sub(p.pos, centre), [0, 0, 24])); // from the origin with decimals, g_active.c:979
    p.vel = add(p.vel, mul(push, KNOCKBACK * points / 200)); // the mass of a player is 200
    if (!p.timer) { p.timer = Math.min(200, Math.max(50, points * 2)); p.knocked = true; }
  }
}
