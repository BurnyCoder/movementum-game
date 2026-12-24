/** Runs the demo of a block: builds its room, sets the start, lets the hands perform, and measures the result. Used by tests, tools and the lab. */
import type { Program } from '../forms/context';
import { reading, forwardOf } from '../forms/readings';
import { compile, newWorld, num, type Stack } from '../rows/compile';
import type { Registry, Chosen } from '../rows/registry';
import type { Block, Demo, LevelData, PieceData } from '../rows/schema';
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

export function setUp(reg: Registry, b: Block, chosen?: Chosen[]): { P: Program; w: World; stack: Stack; level: LevelData; demo: Demo; chosen: Chosen[] } {
  const demo = b.demo!, room = typeof demo.room === 'object' ? demo.room : ROOMS[demo.room ?? 'flat']!;
  const picks: Chosen[] = chosen ?? [...(demo.on ? [{ id: demo.on, strength: 1 }] : []), ...(demo.with ?? []).map((id) => ({ id, strength: 1 })), { id: b.id, strength: 1, own: b }];
  const level = reg.expand({ id: 'demo', name: b.name, spawn: { at: demo.start?.at ?? room.spawn ?? [0, 0.001, 0], yaw: demo.start?.yaw }, floor: -1e4, pieces: room.pieces });
  const stack = reg.stack(picks), P = compile(stack, level), w = newWorld(P, stack, level), me = w.bodies[0]!, u = b.units ?? {};
  const speed = num(demo.start?.speed, u)(context(P, w, me)), up = num(demo.start?.up, u)(context(P, w, me));
  if (demo.start?.face !== undefined) me.face = (demo.start.face * Math.PI) / 180;
  me.v = add(mul(forwardOf(me.yaw), speed), vec(0, up, 0));
  me.drive = demo.start?.face !== undefined ? speed * Math.cos(me.face - me.yaw) : speed;
  return { P, w, stack, level, demo, chosen: picks };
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
