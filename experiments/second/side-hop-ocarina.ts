/**
 * Side hop chain (Ocarina of Time). Source: https://github.com/zeldaret/oot, src/overlays/actors/ovl_player_actor/z_player.c.
 * One frame (Player_UpdateCommon, ~11681): speed -> velocity, gravity (Actor_UpdateVelocityXZGravity, z_actor.c 997),
 * move (Actor_UpdatePos, 986), floor check (z_actor.c 1382), then the action function reads the stick and buttons.
 * So a new speed first moves Link in the next frame. The run only goes sideways, so one signed number is enough for the speed.
 * Measured: "travelled" = every frame's movement in three dimensions added up, up and down included (sheets' README).
 *
 * ASSUMPTION: adult Link with Kokiri boots and a full stick; "alt" holds Z without an enemy (parallel targeting); "jump" is A.
 */
import { everyTick, result, type Result, type Sheet } from "./b-tools";

const HOP_SPEED = 8.5, HOP_UP = 3.5; // func_8083BCD0, ~6367: side hop
const GRAVITY = -1, FALL_MAX = -20; // REG(68) = -100 (z_player_lib.c 46), minVelocityY
const LAND_STEP = 1; // the landing frame of the hop steps the speed towards 0 by 1 (Player_Action_8084411C, ~9555, func_80843E64)
const DECELERATE = 8; // R_DECELERATE_RATE 800 in Player_DecelerateToZero
const RUN_LIMIT = 6, STICK = 60 * 0.8 * 0.14; // R_RUN_SPEED_LIMIT 600; full stick of 60 through the linear stick curve
const SIDE_FACTOR = 0.9, SIDE_STEP = 2; // sideways walking with Z, Player_Action_8084193C (~8603)

type Action = "idle" | "ready" | "walk" | "hop";

function play(s: Sheet, pressOnLanding: boolean): Result {
  const w = s.units.w!, frame = s.units.v! / (w / s.units.t!); // v = w/t * 1.5: a frame moves 1.5 times the speed (R_UPDATE_RATE 3 * 0.5)
  let action = "idle" as Action, speed = 0, up = 0, y = s.start.position[1] / w, path = 0, before = false;
  const trace: number[] = [];
  for (const i of everyTick(s)) {
    const press = i.keys.includes("jump") && !before;
    before = i.keys.includes("jump");
    const side = Number(i.keys.includes("right")) - Number(i.keys.includes("left"));
    const canHop = press && side !== 0 && i.keys.includes("alt"); // Player_ActionHandler_10: A pressed with the stick sideways
    // gravity, then move, then floor
    let landed = false;
    const from = y;
    if (action === "hop") {
      up = Math.max(up + GRAVITY, FALL_MAX);
      y += up * frame;
      if (y <= 1e-9 && up <= 0) { y = 0; up = 0; landed = true; }
    } else y = 0; // on the floor the game sets the height to the floor's
    path += Math.hypot(speed * frame, y - from) * w;
    const hop = () => { action = "hop"; speed = HOP_SPEED * side; up = HOP_UP; };
    // action function
    if (action === "idle") action = "ready"; // Player_Action_Idle -> func_80839F30 changes to the Z stance without moving
    else if (action === "hop") {
      if (landed) {
        speed -= Math.sign(speed) * Math.min(LAND_STEP, Math.abs(speed));
        action = "ready"; // func_8083A098 -> Player_Action_808407CC; no action handler is asked in this frame
        if (pressOnLanding && canHop) hop();
      }
    } else if (action === "ready") {
      // Player_Action_808407CC (8143): slow down first, only a standing Link listens
      speed -= Math.sign(speed) * Math.min(DECELERATE, Math.abs(speed));
      if (speed === 0) {
        if (canHop) hop();
        else if (side !== 0) action = "walk";
      }
    } else if (canHop) hop();
    else if (side === 0) action = "ready";
    else {
      const wish = Math.min(STICK, RUN_LIMIT) * SIDE_FACTOR * side;
      speed += Math.sign(wish - speed) * Math.min(SIDE_STEP, Math.abs(wish - speed)); // Math_AsymStepToF
    }
    trace.push(path);
  }
  return result(s, trace);
}

/** The press in the landing frame is lost, as in the source. */
export const run = (s: Sheet): Result => play(s, false);
/** Other reading: a press in the landing frame already starts the next hop. */
export const variants = (s: Sheet): Record<string, number> => ({ "press in the landing frame counts": play(s, true).value });
