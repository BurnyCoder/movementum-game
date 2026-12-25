/**
 * Sidestep boost (Mirror's Edge). Source: https://github.com/dragon-fish/parkour-game, docs/mirrors-edge-deep-research/15 (rules read from the
 * original program, sections 15.2, 15.7, 15.9, 15.11) and appendix A1 (default values), TdMove_DodgeJump.
 * Jumping on the ground with the strafe key fully pressed is a dodge jump: 600 uu/s to the side at once plus 0.3 of the old speed. Turning the view
 * into the new direction and holding forward keeps that speed, because the dodge jump leaves out the penalty for turning.
 *
 * ASSUMPTION: 1 uu = 1 cm; a walking body floats 2.15 uu above the floor (15.9), so the hop starts there and ends on the floor itself.
 * ASSUMPTION: keys and view do nothing during the dodge jump (controller state PlayerGrabbing); the new view is already there afterwards.
 * ASSUMPTION: the first steering of the fall comes one tick after the change to Falling, because the controller runs before the body.
 */
import { add, everyTick, flat, keyDirection, len, ma, result, scale, sub, unit, type Input, type Result, type Sheet, type V3 } from "./b-tools";

const UU = 0.01;
const SIDE = 600, UP = 300, KEEP = 0.3, STRAFE_FULL = 0.99, TO_FALLING = -190; // A1, TdMove_DodgeJump: JumpAddXY, BaseJumpZ, DodgeJumpInertiaConservation, StrafeThreshold, ExitToFallingZSpeed
const GRAVITY = -800; // 15.7: DefaultGravityZ; the way of integrating doubles it
const AIR_CAP = 6144 * 0.025; // 15.7: AccelRate * AirControl
const ACCEL = 6144, TOP = 720, FRICTION = 8 * 0.1; // 15.2 and 15.9: AccelRate, GroundSpeed, GroundFriction * 0.1
const STEER = 30, TURN = 10; // SpeedSprintVelocityAccelerationFactor, SpeedTurnDecelerationFactor
const FLOAT = 2.15; // 15.9
// 15.2: acceleration for a speed, straight lines between the points
const CURVE: [number, number][] = [[288, 1000], [360, 674.8], [432, 200], [504, 200], [576, 52], [648, 44.6], [720, 0]];

function curve(speed: number): number {
  const k = CURVE.findIndex(([v]) => speed < v);
  if (k <= 0) return k === 0 ? CURVE[0][1] : 0;
  const [[v0, a0], [v1, a1]] = [CURVE[k - 1], CURVE[k]];
  return a0 + ((a1 - a0) * (speed - v0)) / (v1 - v0);
}

/** GetSprintAcceleration, 15.2; `turned` is this tick's change of the view in degrees. */
function sprint(v: V3, dir: V3, turned: number, dt: number, falling: boolean): V3 {
  if (len(dir) === 0) return [0, 0, 0];
  const speed = flat(v), h: V3 = [v[0], 0, v[2]];
  let a = scale(dir, curve(speed));
  if (!falling) {
    const d = sub(scale(dir, speed), h), l = len(d);
    a = add(a, ma(scale(unit(d), Math.min(STEER * l, l / dt)), FRICTION, h));
  }
  a = ma(a, (-TURN * Math.abs(turned)) / 180, h); // 32768 rotation units are 180 degrees
  return a.map(c => Math.floor(c * 10 + 0.5) / 10) as V3;
}

function play(s: Sheet, float: number, landingPush: boolean): Result {
  const dt = s.tick, trace: number[] = [];
  let v = scale(s.start.velocity, 1 / UU), y = float, state: "walking" | "dodge" | "falling" = "walking", before = false, yaw = s.start.yaw;

  /** One stretch on the ground, CalcVelocity 15.9. */
  const walk = (a: V3, time: number) => {
    v = [v[0], 0, v[2]];
    if (len(a) > 0) v = ma(v, -time * FRICTION, v);
    v = ma(v, time, len(a) > ACCEL ? scale(unit(a), ACCEL) : a);
    if (flat(v) > TOP) v = scale(v, TOP / flat(v));
  };

  for (const i of everyTick(s)) {
    const dir = keyDirection(i as Input), turned = i.yaw - yaw, press = i.keys.includes("jump") && !before;
    yaw = i.yaw;
    before = i.keys.includes("jump");
    let a: V3 = state === "dodge" ? [0, 0, 0] : sprint(v, dir, turned, dt, state === "falling");
    const strafe = Number(i.keys.includes("right")) - Number(i.keys.includes("left"));
    if (state === "walking" && press && Math.abs(strafe) >= STRAFE_FULL) {
      const right = keyDirection({ ...i, keys: ["right"] });
      v = add(scale(right, SIDE * strafe), scale([v[0], 0, v[2]], KEEP)); // 15.11
      v[1] = UP;
      a = [0, 0, 0];
      state = "dodge";
    } else if (state === "dodge" && v[1] < TO_FALLING) state = "falling";

    if (state === "walking") { if (len(a) > 0 || flat(v) > 0) walk(a, dt); }
    else {
      // 15.7: move with V + a dt, then the velocity becomes V + 2 a dt
      if (len(a) > AIR_CAP) a = scale(unit(a), AIR_CAP);
      const whole: V3 = [a[0], GRAVITY, a[2]], step = ma(v, dt, whole), part = -y / (step[1] * dt);
      if (step[1] < 0 && part <= 1) {
        v = step; // landing: the acceleration counts once
        const forward = i.keys.includes("forward");
        walk(landingPush && forward ? scale(dir, ACCEL) : sprint(v, dir, 0, dt, false), dt * (1 - part)); // LandNormal: bForceMaxAccelOneFrame, 15.13 (b)
        y = float;
        state = "walking";
      } else {
        y += step[1] * dt;
        v = ma(v, 2 * dt, whole);
      }
    }
    trace.push(flat(v) * UU);
  }
  return result(s, trace);
}

export const run = (s: Sheet): Result => play(s, FLOAT, true);
/** The one tick of full push at the landing depends on where in the tick the feet meet the floor. */
export const variants = (s: Sheet): Record<string, number> => ({
  "hop starts on the floor itself": play(s, 0.1, true).value,
  "no full push in the landing tick": play(s, FLOAT, false).value,
});
