/**
 * Comparing moments. Time is a sum of many small steps, so two moments that should be equal can differ in the last binary places
 * (0.1 is no exact binary number: https://0.30000000000000004.com/). Without a tolerance a time of 12 ticks would sometimes last 13.
 * Conditions in formulas have the same tolerance (SAME in src/forms/formula.ts).
 */
import type { RuleState } from './types';

const HAIR = 1e-9; // seconds; far below one tick, far above the rounding error of a sum over hours

/** Has the moment t come? */
export const reached = (now: number, t: number): boolean => now >= t - HAIR;

/**
 * An event only notes how long a time span is to last and from when on it may begin. It begins with the first question after that moment, so that it
 * covers as many steps as it says, whether the question comes before or after the event in a step. A span that is running goes on until the next begins.
 */
export function begin(st: RuleState, now: number): boolean {
  if (st.window <= 0 || !st.due.some((t) => reached(now, t))) return false;
  st.windowEnd = now + st.window;
  st.due = st.due.filter((t) => !reached(now, t));
  return true;
}
