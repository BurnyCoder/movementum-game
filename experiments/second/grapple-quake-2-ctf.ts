// Second version of sheet `grapple-quake-2-ctf`: a hook flies to the wall and pulls the player.
// Sources: ctf/g_ctf.c and g_ctf.h of https://github.com/id-Software/Quake-2 (CTFGrappleFire :1429, CTFFireGrapple
// :1395, CTFGrapplePull :1315), called once per client frame after the move (p_client.c:1603).
// Walking: "Comfortable walking (Movementum)" as sheets/README.md describes it.
import { add, len, mul, play, sub, toGame, trace, U, unit, view, world, type Hull, type Result, type Sheet, type V } from './a-tools';

const HOOK_SPEED = 650; // CTF_GRAPPLE_SPEED, g_ctf.h:103
const PULL_SPEED = 650; // CTF_GRAPPLE_PULL_SPEED, g_ctf.h:104
const EYES = 22; // viewheight of a standing player, 24 u + 22 u above the feet (p_client.c)
const GRAVITY = 20 / U; // 20 m/s^2, sheets/README.md
const BODY: Hull = { mins: [-16, -16, 0], maxs: [16, 16, 72] };
const POINT: Hull = { mins: [0, 0, 0], maxs: [0, 0, 0] };

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // The pull ends with SV_AddGravity (ctf/g_phys.c:322), which takes off the gravity of FRAMETIME, the 0.1 s server
  // frame of Quake II, in every client frame. ASSUMPTION: it stands for one tick, which here is the tick of the sheet.
  variants['gravity of a 0.1 s server frame in every tick'] = swing(s, 0.1).value;
  return swing(s, s.tick);
}

function swing(s: Sheet, pullGravityTime: number): Result {
  const room = world(s), dt = s.tick;
  let pos = toGame(s.start.position), vel = toGame(s.start.velocity);
  let hook: { at: V; speed: V } | null = null, pulling = false;

  return play(s, k => {
    const below = trace(room, BODY, pos, add(pos, [0, 0, -2]), 0.03125);
    const grounded = below.normal[2] > 0.7 && vel[2] <= 0;
    const fall: V = [0, 0, grounded ? 0 : -GRAVITY * dt / 2];
    if (grounded && len(vel) > 0) throw new Error('walking is not part of this version');
    vel = add(vel, fall);
    const t = trace(room, BODY, pos, add(pos, mul(vel, dt)), 0.03125);
    if (t.fraction < 1) throw new Error('unexpected wall');
    pos = t.end;
    vel = add(vel, fall);

    if (k.keys.has('use') && !hook) {
      // ASSUMPTION: "use" holds the attack key of a grapple that is ready; Weapon_Generic then fires in the same frame.
      const { forward, right } = view(k.yaw, k.pitch);
      // 24 u ahead, 8 u to the right (right hand) and 6 u below the eyes, g_ctf.c:1438-1443
      const start = add(add(add(pos, [0, 0, 24 + EYES - 6]), mul(forward, 24)), mul(right, 8));
      hook = { at: start, speed: mul(forward, HOOK_SPEED) };
    } else if (hook && !pulling) {
      const fly = trace(room, POINT, hook.at, add(hook.at, mul(hook.speed, dt)), 0.03125);
      hook.at = fly.end;
      pulling = fly.fraction < 1; // CTFGrappleTouch
    }
    if (hook && pulling) {
      // The velocity is replaced by the pull towards the hook, then gravity is taken off once.
      const eye = add(pos, [0, 0, 24 + EYES]);
      vel = add(mul(unit(sub(hook.at, eye)), PULL_SPEED), [0, 0, -GRAVITY * pullGravityTime]);
    }
    return len(vel) * U;
  });
}
