/**
 * Helpers that play a small part for you: they press jump again and again, or turn the view while you steer in the air. They change the input
 * before the simulation sees it. So the recording holds what was really pressed, and a replay needs to know nothing about them.
 */
import { keyBit } from '../forms/readings';
import type { Key } from '../forms/vocabulary';
import type { Input } from '../sim/types';
import { ANGLES, angleGains } from './aids';
import type { Session } from './session';

export interface Helpers { jump: boolean; turn: boolean }

const RAD = Math.PI / 180;
/** The view turns at most this fast, in radians per second, so that you can still follow with your eyes. */
const FASTEST = 6;
/** Seconds between two searches. One search plays 29 short futures, too much for every tick of a fast clock. */
const PAUSE = 0.025;
/** A smaller gain than this, in m/s per second, is not worth turning for. */
const WORTH = 0.05;

let goal = 0, next = 0, of: Session | null = null;
/** The view one tick later, on its way to the angle that gains the most speed with the keys you hold now. */
function turned(s: Session, i: Input): number {
  const wait = Math.ceil(PAUSE / s.P.dt);
  // Another run, or the same one started again: then the old goal means nothing.
  if (of !== s || s.ticks >= next || s.ticks < next - wait) {
    const gain = angleGains(s.P, s.w, i), best = gain.indexOf(Math.max(...gain));
    goal = i.yaw + (gain[best]! - gain[ANGLES.indexOf(0)]! > WORTH ? ANGLES[best]! * RAD : 0); next = s.ticks + wait; of = s;
  }
  const most = FASTEST * s.P.dt;
  return i.yaw + Math.max(-most, Math.min(most, goal - i.yaw));
}

/** The input of one tick with the helpers that are switched on. A run in which one of them was on has no ranking, used or not. */
export function helped(s: Session, i: Input, on: Helpers): Input {
  if (on.jump || on.turn) s.helped = true;
  const held = (k: Key): boolean => (i.keys & keyBit(k)) !== 0;
  const keys = on.jump && held('jump') && s.w.tick % 2 === 1 ? i.keys & ~keyBit('jump') : i.keys; // let go every other tick, the fastest way to press again
  const steers = on.turn && held('left') !== held('right') && !s.w.bodies[0]!.standing && !s.P.lock; // seen from the side there is no view to turn
  return { ...i, keys, yaw: steers ? turned(s, { ...i, keys }) : i.yaw };
}
