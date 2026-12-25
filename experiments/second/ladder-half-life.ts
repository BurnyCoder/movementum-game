// Second version of sheet `ladder-half-life`: climbing with two keys and a diagonal view.
// Source: PM_LadderMove, pm_shared.c:2059-2187 of https://github.com/ValveSoftware/halflife .
import { add, cross, dot, hlStart, HL, mul, play, sub, trace, U, unit, view, world, type Result, type Sheet, type V } from './a-tools';

const CLIMB_SPEED = 200; // MAX_CLIMB_SPEED, pm_shared.c:82, for every pressed key

export function run(s: Sheet): Result {
  const room = world(s), p = hlStart(s);
  // ASSUMPTION: the ladder hangs on the wall and faces the player, so its normal is +z of the sheet (-x here).
  // The box of the sheet is the reach of the ladder: in the game the player's middle is outside the thin ladder
  // brush (from inside it the trace at :2094 finds no face).
  const n: V = [-1, 0, 0];
  const reach = s.room.find(b => b.tags?.includes('ladder'))!;
  return play(s, k => {
    if (Math.abs(p.pos[1]) * U > reach.size[0] / 2) throw new Error('left the ladder'); // no rule needed for it here
    const { forward, right } = view(k.yaw, k.pitch); // with the pitch of the view, :2107
    const key = (a: string, b: string): number => (Number(k.keys.has(a)) - Number(k.keys.has(b))) * CLIMB_SPEED;
    const wish = add(mul(forward, key('forward', 'back')), mul(right, key('right', 'left')));
    // The part into the face becomes speed along the ladder, on top of the part that is along it already.
    const into = dot(wish, n);
    const perp = unit(cross([0, 0, 1], n));
    p.vel = sub(sub(wish, mul(n, into)), mul(cross(n, perp), into));
    // MOVETYPE_FLY has no gravity and no friction; PM_FlyMove moves with this speed.
    const t = trace(room, HL.hull, p.pos, add(p.pos, mul(p.vel, s.tick)), HL.epsilon);
    if (t.fraction < 1) throw new Error('unexpected wall');
    p.pos = t.end;
    return p.vel[2] * U;
  });
}
