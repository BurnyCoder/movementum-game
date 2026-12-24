/** Runs the demo of a block: builds its room, sets the start, lets the hands perform, and measures the result. Used by tests, tools and the lab. */
import type { Program } from '../forms/context';
import { reading, forwardOf } from '../forms/readings';
import { compile, newWorld, num } from '../rows/compile';
import type { Registry, Chosen } from '../rows/registry';
import type { Block, Demo, LevelData, PieceData, Units } from '../rows/schema';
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
  if (demo.start?.face !== undefined) me.face = (demo.start.face * Math.PI) / 180;
  me.v = add(mul(forwardOf(me.yaw), speed), vec(0, up, 0));
  me.drive = demo.start?.face !== undefined ? speed * Math.cos(me.face - me.yaw) : speed;
}

export function setUp(reg: Registry, b: Block, chosen: Chosen[] = picksOf(b)): { P: Program; w: World; demo: Demo } {
  const level = roomOf(reg, b), stack = reg.stack(chosen, b.demo!.body), P = compile(stack, level), w = newWorld(P, stack, level);
  start(P, w, b.demo!, b.units);
  return { P, w, demo: b.demo! };
}

export function runDemo(reg: Registry, b: Block, chosen?: Chosen[]): { value: number; world: World; trace: number[] } {
  const { P, w, demo } = setUp(reg, b, chosen), hands = new Performer(demo.hands, b.units), f = reading(demo.read ?? 'flat speed'), trace: number[] = [];
  const ticks = Math.round(demo.seconds / P.dt), c = context(P, w, w.bodies[0]!);
  let value = f(c);
  for (let i = 0; i < ticks; i++) {
    hands.run(P, w);
    const x = f(c);
    trace.push(x);
    value = demo.take === 'most' ? Math.max(value, x) : demo.take === 'least' ? Math.min(value, x) : x;
  }
  return { value, world: w, trace };
}
/** The same demo with the one change that should remove the effect. */
export function runControl(reg: Registry, b: Block): number | null {
  const k = b.demo?.control;
  if (!k) return null;
  const c: Block = structuredClone(b);
  if (k.off) c.rules = []; else Object.assign(k.rule === undefined ? {} : c.rules[k.rule]!, k.set ?? {});
  if (k.set) for (const [key, v] of Object.entries(k.set)) if (v === null) delete (c.rules[k.rule ?? 0] as Record<string, unknown>)[key];
  return runDemo(reg, c).value;
}
export const within = (x: number, [lo, hi]: [number | null, number | null]): boolean => (lo === null || x >= lo) && (hi === null || x <= hi);
