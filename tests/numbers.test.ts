/**
 * Halves of well-known numbers that no demo shows: where a trick must NOT work. A real mechanism gives both halves by itself, a tuned one only the first.
 * Each test takes the demo of a trick from data/tricks and changes one start value.
 */
import { describe, expect, it } from 'vitest';
import { loadAll } from '../tools/data';
import { runStage, stageOf } from '../src/hands/demo';
import { Performer } from '../src/hands/perform';
import { compile, type StackBlock } from '../src/rows/compile';
import type { Block } from '../src/rows/schema';

const reg = loadAll(), KMH = 1 / 3.6, U = 0.025;
/** Runs the demo of a trick after "edit" has changed a copy of it; "extra" goes on top of the stack. */
function demo(id: string, edit: (b: Block) => void = () => undefined, extra?: StackBlock): number {
  const b = structuredClone(reg.block(id)!);
  edit(b);
  const s = stageOf(reg, b);
  if (extra) { s.stack.blocks.push(extra); s.P = compile(s.stack, s.level); }
  const hands = new Performer(s.demo.hands, b.units);
  return runStage(s, (P, w) => hands.run(P, w)).value;
}

describe('numbers that come out by themselves', () => {
  it('the backwards long jump grows under a low ceiling and not in the open: 5 against 60 units of headroom', () => {
    const low = demo('backwards-long-jump'), high = demo('backwards-long-jump', (b) => { (b.demo!.room as { pieces: { at: number[] }[] }).pieces[1]!.at[1]! += 55 * 0.01; });
    expect(low).toBeGreaterThan(1300); expect(high).toBeLessThan(low / 50);
  });
  it('an overbounce needs one of a few heights, not most of them', () => {
    let hits = 0;
    for (let i = 0; i < 120; i++) if (demo('overbounce-quake-3', (b) => { b.demo!.start!.at = [0, 2 + i * 0.0537, 0]; }) > 300 * U * 1.2) hits++;
    expect(hits).toBeGreaterThan(0); expect(hits / 120).toBeLessThan(0.15);
  });
  it('a jump of Quake 3 is highest at 333 pictures per second and lowest at 500', () => {
    // 48.5, 54.6 and 36.5 units for ticks of 8, 3 and 2 ms: the speed is rounded to whole units after every tick.
    const height = (ms: number): number => demo('velocity-rounding-quake-3', () => undefined, { rate: 1000 / ms, rules: [] }) / U;
    expect(height(8)).toBeCloseTo(48.5, 0); expect(height(3)).toBeCloseTo(54.6, 0); expect(Math.abs(height(2) - 36.6)).toBeLessThan(0.5);
  });
  it('the pull of a Trackmania tyre pays at 600 km/h, costs at 300, and pays nothing in very fine steps', () => {
    const pull = (kmh: number, travel = 0.3): number => demo('tm-donut-pull', (b) => { b.demo!.start!.speed = `${kmh} km/h`; (b.rules[0] as Record<string, unknown>).travel = travel; }) / KMH;
    expect(pull(600)).toBeGreaterThan(612); expect(pull(300)).toBeLessThan(299); expect(pull(300)).toBeGreaterThan(280); expect(pull(600, 0.005)).toBeLessThan(601);
  });
});
