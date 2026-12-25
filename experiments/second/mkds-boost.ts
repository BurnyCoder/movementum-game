// Second version of sheet `mkds-boost`: a boost raises the speed limit of the kart, afterwards the limit fades.
// Source: https://github.com/RonyxDumb/mkds-android , decomp/src/ITCM/kart_motion.c (order: AdvanceKartMotion :151,
// UpdateKartSpeedLimitGoal, UpdateKartSpeedLimit, AdvanceKartForwardSpeedAndAngles) and decomp/src/Main/Kart/kart_drift.c
// (StartKartBoost :1072, AdvanceKartBoost :1116); order of a frame: UpdateRace, decomp/src/Main/Race/race.c:303.
import { play, type Result, type Sheet } from './a-tools';

const BOOST_LIMIT = 0x14cd / 0x1000; // 1.30005 times the base speed limit
const FADE = 0xf37 / 0x1000; // 0.95093 per frame, a loss of 4.9 %
const MUSHROOM_FRAMES = 0x5a; // KART_KINOKO_BOOST_FRAMES, kart_drift.h:973

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // ASSUMPTION: "use" uses a mushroom, the boost that a player starts with a key. It lasts 90 frames.
  // A frame moves the karts first (UpdateKarts, race.c:309) and reads the item key afterwards (UpdateItems, race.c:377,
  // UpdateKartItems, StartItemKinokoBoost), so the kart is boosted from the second frame on and the limit starts to fade
  // one frame later than if the item came first. The end of the sheet lies in the fade, so this frame counts.
  variants['item used before the kart moves'] = drive(s, true).value;
  return drive(s, false);
}

function drive(s: Sheet, itemFirst: boolean): Result {
  // ASSUMPTION: the kart starts at its own top speed, so the start speed is the base speed limit.
  const base = Math.hypot(s.start.velocity[0], s.start.velocity[2]);
  // While boosting the speed grows by 0x1000 = 1 unit per frame, until the limit.
  // ASSUMPTION: the base limit is about 7 units per frame (it is in the game's table too; the boost surfaces raise the
  // boosted limit to at least 0x8800 = 8.5 units). It only decides how many of the first frames the rise takes.
  const boostGain = base / 7;
  let speed = base, limit = base, timer = 0, boosting = false, held = false;

  return play(s, k => {
    if (!k.keys.has('forward')) throw new Error('only driving with the gas held is part of this version');
    const pressed = k.keys.has('use') && !held; // once per press
    held = k.keys.has('use');
    const useItem = (): void => { if (pressed) { boosting = true; timer = MUSHROOM_FRAMES; } };
    if (itemFirst) useItem();

    const goal = boosting ? base * BOOST_LIMIT : base;
    limit = limit > goal ? Math.max(goal, limit * FADE) : goal; // up at once, down slowly
    if (boosting) {
      timer--;
      if (timer <= 0) boosting = false; // seen by the goal of the next frame
      else speed += boostGain;
    }
    speed = Math.min(speed, limit); // LimitKartForwardSpeedAndGetScaled, kart_speed.c:19; below the limit nothing slows the kart
    if (!itemFirst) useItem();
    return speed;
  });
}
