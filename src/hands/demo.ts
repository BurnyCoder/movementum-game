/** Runs the demo of a block: builds its room, sets the start, lets the hands perform, and measures the result. Used by tests, tools and the lab. */
import type { Program } from '../forms/context';
import { reading, forwardOf } from '../forms/readings';
import { compile, newWorld, num, type Stack } from '../rows/compile';
import type { Registry, Chosen } from '../rows/registry';
import { ruleAt, type Block, type Demo, type LevelData, type PieceData, type Units } from '../rows/schema';
import { cos, PI } from '../sim/dmath';
import { context } from '../sim/schedule';
import type { World } from '../sim/types';
import { add, mul, vec } from '../sim/vec';
import { Performer } from './perform';

export const ROOMS: Record<string, { pieces: PieceData[]; spawn: [number, number, number] }> = {
  flat: { pieces: [{ at: [0, -5, 0], size: [20000, 10, 20000] }], spawn: [0, 0.001, 0] },
  air: { pieces: [{ at: [0, -5, 0], size: [20000, 10, 20000] }], spawn: [0, 4000, 0] },
  corridor: { pieces: [{ at: [0, -5, 0], size: [20000, 10, 20000] }, { at: [-2, 50, 0], size: [1, 100, 20000] }, { at: [2, 50, 0], size: [1, 100, 20000] }], spawn: [0, 0.001, 0] },
  slope: { pieces: [{ at: [0, -5, 0], size: [20000, 10, 20000], yaw: 0, pitch: -20 }], spawn: [0, 0.2, 0] },
};

/** The room of a demo as a level. */
export function roomOf(reg: Registry, b: Block): LevelData {
  const demo = b.demo!, room = typeof demo.room === 'object' ? demo.room : ROOMS[demo.room ?? 'flat']!;
  return reg.expand({ id: `room-${b.id}`, name: b.name, spawn: { at: demo.start?.at ?? room.spawn ?? [0, 0.001, 0], yaw: demo.start?.yaw }, floor: -1e4, pieces: room.pieces });
}
export const picksOf = (b: Block, on = true): Chosen[] => [...(b.demo?.on ? [{ id: b.demo.on, strength: 1 }] : []), ...(b.demo?.with ?? []).map((id) => ({ id, strength: 1 })), ...(on ? [{ id: b.id, strength: 1, own: b }] : [])];

/** Give the player the starting speed and facing of a demo. */
export function start(P: Program, w: World, demo: Demo, units: Units = {}): void {
  const me = w.bodies[0]!, speed = num(demo.start?.speed, units)(context(P, w, me)), up = num(demo.start?.up, units)(context(P, w, me));
  if (demo.start?.face !== undefined) me.face = (demo.start.face * PI) / 180;
  me.v = add(mul(forwardOf(me.yaw), speed), vec(0, up, 0));
  me.drive = demo.start?.face !== undefined ? speed * cos(me.face - me.yaw) : speed;
}

/** What stays the same from run to run: the compiled stack, the room and the demo. */
export interface Stage { P: Program; stack: Stack; level: LevelData; demo: Demo; units: Units | undefined }
export function stageOf(reg: Registry, b: Block, chosen: Chosen[] = picksOf(b)): Stage {
  const level = roomOf(reg, b), stack = reg.stack(chosen, b.demo!.body);
  return { P: compile(stack, level), stack, level, demo: b.demo!, units: b.units };
}
/** A new world on this stage, with the start state of the demo. */
export function begin({ P, stack, level, demo, units }: Stage): World { const w = newWorld(P, stack, level); start(P, w, demo, units); return w; }
export function setUp(reg: Registry, b: Block, chosen?: Chosen[]): { P: Program; w: World; demo: Demo } { const s = stageOf(reg, b, chosen); return { P: s.P, w: begin(s), demo: s.demo }; }

/** What a demo measures: a plain reading, or a formula such as "mean([speed], 0.5)", which needs the recorded past. */
function measured(P: Program, demo: Demo, units?: Units): ReturnType<typeof reading> {
  const read = demo.read ?? 'flat speed';
  if (!read.includes('[')) return reading(read);
  P.memory = Math.max(P.memory, Math.ceil(6 / P.dt));
  return num(read, units);
}

/** One run on a stage. "tick" presses the keys of one tick and lets it pass: the demo's hands, or a bot. */
export function runStage(s: Stage, tick: (P: Program, w: World) => void): { value: number; world: World; trace: number[] } {
  const { P, demo } = s, w = begin(s), f = measured(P, demo, s.units), trace: number[] = [], ticks = Math.round(demo.seconds / P.dt), read = (): number => f(context(P, w, w.bodies[0]!));
  let value = read();
  for (let i = 0; i < ticks; i++) {
    tick(P, w);
    const x = read();
    trace.push(x);
    value = demo.take === 'most' ? Math.max(value, x) : demo.take === 'least' ? Math.min(value, x) : x;
  }
  return { value, world: w, trace };
}
export function runDemo(reg: Registry, b: Block, chosen?: Chosen[]): { value: number; world: World; trace: number[] } {
  const s = stageOf(reg, b, chosen), hands = new Performer(s.demo.hands, b.units);
  return runStage(s, (P, w) => hands.run(P, w));
}
/** Change sliders of one rule in place; null takes a slider back to neutral. */
export function change(b: Block, at: number | string, set: Record<string, unknown>): void {
  const r = ruleAt(b, at);
  if (!r) throw new Error(`${b.id} has no rule ${at}`);
  for (const [key, v] of Object.entries(set)) if (v === null) delete (r as Record<string, unknown>)[key]; else (r as Record<string, unknown>)[key] = v;
}
/** The same demo with the one change that should remove the effect. */
export function runControl(reg: Registry, b: Block): number | null {
  const k = b.demo?.control;
  if (!k) return null;
  const c: Block = structuredClone(b);
  if (k.off) c.rules = []; else if (k.set) change(c, k.rule ?? 0, k.set);
  return runDemo(reg, c).value;
}
export const within = (x: number, [lo, hi]: [number | null, number | null]): boolean => (lo === null || x >= lo) && (hi === null || x <= hi);
