// Second version of sheet `load-elevator-hl2-2013`: every load moves a ducked player who is inside the floor 18 u down.
// Source: https://github.com/ValveSoftware/source-sdk-2013 , src/game/server/player.cpp (Restore :5367 and
// FixPlayerCrouchStuck :4567) and src/game/shared/gamemovement.cpp (PlayerMove :4646, CheckStuck :3458; the fall after
// the last load is in a-tools.ts).
import { add, play, sourceHull, sourceTick, toGame, trace, U, world, type Result, type Sheet, type SourcePlayer, type V } from './a-tools';

const START_HEIGHT = -0.46; // metres, "facts" of the sheet: the feet of the ducked player, instead of start.position
const LOAD_STEPS = 18; // steps of one unit after a load, player.cpp:4574

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // The game looks for a stuck player only every 13th command until it finds one (gamemovement.cpp:75, CheckInterval
  // :690). Before that a tick inside the floor ends with half a tick of gravity as speed; from then on PlayerMove
  // returns before it moves (:4674) and the speed stays as it is. Only the short fall at the end shows the difference.
  // ASSUMPTION: the first look is not on the first tick (true for 12 of 13 starts), so that small speed is there.
  variants['stuck player found on the first tick'] = ride(s, true).value;
  return ride(s, false);
}

function ride(s: Sheet, found: boolean): Result {
  const room = world(s);
  const [x, , z] = s.start.position;
  const p: SourcePlayer = { pos: toGame([x, START_HEIGHT, z]), vel: toGame(s.start.velocity), onGround: false, ducked: true };
  const isStuck = (at: V): boolean => trace(room, sourceHull(p), at, at, 0.03125).startSolid;

  /** Up to 18 u up while stuck; without success before the last step, back and up to 18 u down, and stay there. */
  function fixAfterLoad(): void {
    const start = p.pos;
    for (const way of [1, -1]) {
      p.pos = start;
      for (let i = 0; i < LOAD_STEPS; i++) {
        if (!isStuck(p.pos)) return;
        p.pos = add(p.pos, [0, 0, way]);
      }
    }
  }

  let loadHeld = false;
  return play(s, k => {
    // A load happens on the spot, once per press (facts of the sheet). ASSUMPTION: before the tick is played.
    const load = k.keys.has('load');
    if (load && !loadHeld) fixAfterLoad();
    loadHeld = load;
    if (!(found && isStuck(p.pos))) sourceTick(p, s.tick, room);
    return p.pos[2] * U;
  });
}
