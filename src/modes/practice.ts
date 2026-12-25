/** What a practice room takes from the demo of its block: the cause of the trick as slider changes, and the demo itself as a ghost to race. */
import { Session } from '../game/session';
import { picksOf, roomOf, start } from '../hands/demo';
import { Performer } from '../hands/perform';
import type { Chosen, Registry } from '../rows/registry';
import type { Block } from '../rows/schema';
import type { Ghost } from './records';
import { pointOf, Run } from './run';

/**
 * The control of a demo, written the way the card writes its slider changes. It takes the cause of the trick back to an ordinary value, and the
 * tests show that the trick is then gone. Null when the control can only switch the whole block off.
 */
export function causeEdits(b: Block): Record<string, unknown> | null {
  const k = b.demo?.control;
  if (!k?.set) return null;
  const at = k.rule ?? 0, dot = String(at).lastIndexOf('.'); // "rocket.0" is the first rule of the thing "rocket"
  const place = typeof at === 'string' && dot > 0 ? `things.${at.slice(0, dot)}.rules.${at.slice(dot + 1)}` : String(at);
  return Object.fromEntries(Object.entries(k.set).map(([slider, v]) => [`${place}.${slider}`, v]));
}
/** Does the chosen block have all these changes now? */
export const hasEdits = (c: Chosen | undefined, edits: Record<string, unknown>): boolean => c !== undefined && Object.entries(edits).every(([path, v]) => JSON.stringify(c.edits?.[path]) === JSON.stringify(v));
/** The chosen block with these changes, or without them. Other changes stay. */
export function withEdits(c: Chosen, edits: Record<string, unknown>, on: boolean): Chosen {
  return { ...c, edits: on ? { ...c.edits, ...edits } : Object.fromEntries(Object.entries(c.edits ?? {}).filter(([path]) => !(path in edits))) };
}

/** Seconds that a ghost waits at the end of its demo. */
const WAITS = 2;
/**
 * The demo as a run to race against. It is played once at the original values, so it keeps showing the trick when your sliders say otherwise.
 * Some demos are over before a run stores its second place, so the first and the last place are added, and the ghost waits there to be seen.
 */
export function demoGhost(reg: Registry, b: Block): Ghost {
  const demo = b.demo!, s = new Session(reg, { level: roomOf(reg, b), chosen: picksOf(b), body: demo.body ?? 'person' });
  start(s.P, s.w, demo, b.units);
  const run = new Run(s, true), hands = new Performer(demo.hands, b.units), first = pointOf(s.w);
  // Counted in ticks, because some tricks stop the clock of the world.
  for (let left = Math.round(demo.seconds / s.P.dt); left > 0; left--) { s.tick(hands.next(s.P, s.w)); run.tick(); }
  const last = pointOf(s.w), stay = Array.from({ length: Math.ceil(WAITS / run.step) + 1 }, () => last).flat();
  return { time: run.time, splits: run.splits, path: [...(run.path.length ? run.path : first), ...stay], step: run.step };
}
