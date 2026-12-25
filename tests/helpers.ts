/** Small worlds and stacks shared by the tests. */
import { compile, newWorld, type Stack, type StackBlock } from '../src/rows/compile';
import { step } from '../src/sim/schedule';
import type { BodyData, ControlsData, LevelData, PieceData, RuleData } from '../src/rows/schema';
import type { Program } from '../src/forms/context';
import type { World } from '../src/sim/types';
import { vec } from '../src/sim/vec';

export const U = 0.025;
export const flat = (pieces: PieceData[] = [], spawn: [number, number, number] = [0, 0.001, 0]): LevelData => ({ id: 'flat', name: 'Flat', spawn: { at: spawn }, floor: -1e4, pieces: [{ at: [0, -5, 0], size: [40000, 10, 40000] }, ...pieces] });
export const person: BodyData = { half: '16 u', height: '72 u', mass: 80 };
export const run: ControlsData = { forward: '320 u/s' };
/** Walking rules of the Quake family; numbers are given per test so that each game's own values can be used. */
export const ground = (o: { friction?: number; accel?: number; gravity?: number; probe?: string; liftOff?: string; jump?: string } = {}): RuleData[] => [
  { form: 'ground', probe: o.probe ?? '2 u', liftOff: o.liftOff ?? '140 u/s', snapDown: '2 u' },
  { form: 'pull', slot: 'friction', if: ['standing'], measure: 'flat', limit: 0, shareAbove: o.friction ?? 4, lowest: '100 u/s', verticalChanges: 0 },
  { form: 'pull', if: ['standing'], measure: 'keys', limit: '[wish speed]', baseBelow: `${o.accel ?? 10} * [wish speed]`, verticalChanges: 0 },
  { form: 'kick', when: 'tick', if: ['standing', 'key:jump'], keep: 0, add: o.jump ?? '270 u/s', then: ['jump'] },
  { form: 'pull', slot: 'before move', if: ['!standing'], measure: 'down', push: 'down', baseBelow: `${o.gravity ?? 800} u/s2` },
];
export function make(blocks: StackBlock[], level: LevelData = flat(), o: Partial<Stack> = {}): { P: Program; w: World; stack: Stack } {
  const stack: Stack = { body: person, controls: run, blocks, ...o }, P = compile(stack, level);
  return { P, stack, w: newWorld(P, stack, level) };
}
/** Start with a given velocity in u/s. */
export function push(w: World, x: number, y = 0, z = 0): World { const b = w.bodies[0]!; b.v = vec(x * U, y * U, z * U); return w; }
export const speedU = (w: World): number => Math.hypot(w.bodies[0]!.v.x, w.bodies[0]!.v.z) / U;
/** An empty world high above a tiny plate, for tests that need no floor. */
export const air = (pieces: PieceData[] = [], more: Partial<LevelData> = {}): LevelData => ({ ...flat([], [0, 100, 0]), pieces: [{ at: [0, -500, 0], size: [1, 1, 1] }, ...pieces], ...more });
export const rules = (...r: RuleData[]): StackBlock => ({ rules: r });
/** Runs n ticks; keys may depend on the number of the tick. */
export const go = (s: ReturnType<typeof make>, n: number, keys: (i: number) => number = () => 0): World => { for (let i = 0; i < n; i++) step(s.P, s.w, { keys: keys(i), yaw: 0, pitch: 0 }); return s.w; };
/** A loose crate of your own mass, one metre wide. */
export const box = (at: [number, number, number], r: RuleData[] = []): PieceData => ({ at, size: [1, 1, 1], loose: { mass: 80, rules: r } });
