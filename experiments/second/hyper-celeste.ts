/**
 * Hyper dash (Celeste). Source: https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs
 * Local: the normal and dash states, only the lines that act on a flat floor. Pixels and seconds, down is positive as in the game.
 */
import { everyTick, result, type Result, type Sheet } from "./b-tools";

const MAX_RUN = 90, RUN_ACCEL = 1000, RUN_REDUCE = 400, AIR_MULT = 0.65; // running, Player.cs constants region
const DASH_SPEED = 240, SLIDE_MULT = 1.2; // DashSpeed, DodgeSlideSpeedMult
const SUPER_JUMP_H = 260, JUMP_SPEED = -105, DUCK_X = 1.25, DUCK_Y = 0.5; // SuperJumpH, JumpSpeed, DuckSuperJumpXMult, DuckSuperJumpYMult
const DUCK_FRICTION = 500, GRAVITY = 900, MAX_FALL = 160, HALF_GRAVITY = 40; // DuckFriction, Gravity, MaxFall, HalfGravThreshold
const VAR_JUMP = 0.2, DASH_TIME = 0.15, FREEZE = 0.05; // VarJumpTime, DashTime, Celeste.Freeze in DashBegin (3449)

const approach = (v: number, to: number, by: number) => (v > to ? Math.max(v - by, to) : Math.min(v + by, to)); // Calc.Approach

export function run(s: Sheet): Result {
  const px = s.units.w!, dt = s.tick;
  let vx = s.start.velocity[0] / px, vy = -s.start.velocity[1] / px, height = 0; // ASSUMPTION: 1 mm above the floor counts as standing on it
  let state: "normal" | "dash" = "normal", frozen = 0, dashFrames = 0, slide = false, ducking = false, varJump = 0, dashes = 1;
  let before = { jump: false, dash: false };
  const trace: number[] = [];
  for (const i of everyTick(s)) {
    const held = (k: string) => i.keys.includes(k);
    const x = Number(held("right")) - Number(held("left"));
    const y = Number(held("back")) - Number(held("forward")); // ASSUMPTION: back is the game's "down"
    const jump = held("jump") && !before.jump, dash = held("dash") && !before.dash; // Input.*.Pressed
    before = { jump: held("jump"), dash: held("dash") };
    if (frozen > 0) frozen--; // Celeste.Freeze stops the whole scene
    else {
      const ground = vy >= 0 && height <= 0; // Update only looks for ground when Speed.Y >= 0
      if (ground) height = 0;
      varJump -= dt;
      if (state === "normal") {
        if (dash && dashes > 0) { // NormalUpdate 2824 -> StartDash -> DashBegin 3442
          state = "dash"; dashFrames = 0; dashes--; slide = false;
          vx = vy = 0;
          frozen = Math.round(FREEZE / dt);
        } else {
          if (ducking && ground && y !== 1) ducking = false; // 2831
          if (ducking && ground) vx = approach(vx, 0, DUCK_FRICTION * dt); // 2880
          else {
            const mult = ground ? 1 : AIR_MULT, over = Math.abs(vx) > MAX_RUN && Math.sign(vx) === x;
            vx = approach(vx, MAX_RUN * x, (over ? RUN_REDUCE : RUN_ACCEL) * mult * dt); // 2891-2894
          }
          if (!ground) vy = approach(vy, MAX_FALL, GRAVITY * (Math.abs(vy) < HALF_GRAVITY && held("jump") ? 0.5 : 1) * dt); // 2952-2957
          if (varJump > 0 && held("jump")) vy = Math.min(vy, JUMP_SPEED * DUCK_Y); // variable jumping keeps the take-off speed
        }
      } else {
        dashFrames++;
        if (slide && jump) { // DashUpdate 3503 -> SuperJump 1695
          vx = SUPER_JUMP_H * Math.sign(x || 1); vy = JUMP_SPEED;
          if (ducking) { vx *= DUCK_X; vy *= DUCK_Y; ducking = false; }
          varJump = VAR_JUMP; state = "normal";
        } else if (dashFrames === 1) { // DashCoroutine 3548: the direction is taken one frame after the press
          const l = Math.hypot(x, y) || 1;
          vx = (x / l) * DASH_SPEED; vy = (y / l) * DASH_SPEED;
          if (ground && x !== 0 && vy > 0) { vy = 0; vx *= SLIDE_MULT; ducking = true; } // dash slide 3577-3585
          slide = vy === 0;
        } else if (dashFrames * dt > DASH_TIME) state = "normal";
      }
      height = Math.max(0, height - vy * dt);
    }
    trace.push(Math.abs(vx) * px);
  }
  return result(s, trace);
}
