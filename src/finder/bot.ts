/**
 * The search bot: looks for key presses and mouse turns that make a stack fast. A plan is eight segments; each says which way to press, which
 * other keys to hold or tap, and how to turn the view. Search is random runs first, then small changes to the best plan that are kept when they
 * are not worse, with a fresh random plan now and then (random-restart hill climbing, https://en.wikipedia.org/wiki/Hill_climbing).
 * The same settings are used everywhere, as fixed in reports/preregistration.md.
 */
import { KEYS, type Key } from '../forms/vocabulary';
import type { Program } from '../forms/context';
import { compile, newWorld, type Stack } from '../rows/compile';
import type { LevelData } from '../rows/schema';
import { PI, wrapAngle } from '../sim/dmath';
import { quantize } from '../sim/replay';
import { step } from '../sim/schedule';
import type { Input, World } from '../sim/types';
import { forwardOf, yawOf } from '../forms/readings';
import { flatLen, len, mul } from '../sim/vec';

/** Repeatable random numbers (mulberry32, public domain, https://github.com/cprosche/mulberry32). */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const SEGMENTS = 8;
/** Off, held, or tapped: pressed and released every so many seconds, but never faster than every tick. */
export type Press = { how: 'off' | 'hold' | 'tap'; every: number };
export type View = { how: 'turn' | 'weave' | 'to travel'; rate: number; period: number; angle: number };
export interface Segment { seconds: number; forward: -1 | 0 | 1; side: -1 | 0 | 1; /** Side key follows the view turn, as in air strafing. */ follows: boolean; press: Partial<Record<Key, Press>>; view: View; pitch: number }
export type Plan = Segment[];

type Dice = () => number;
const pick = <T>(d: Dice, l: readonly T[]): T => l[Math.floor(d() * l.length)]!;
const between = (d: Dice, lo: number, hi: number): number => lo + d() * (hi - lo);
/** Small turning rates are more common than large ones. */
const cube = (x: number): number => x * x * x;
/** Rhythms come in steps of 1/120 s, and in seconds instead of ticks, so that a plan taps equally fast at every tick rate. */
const BEAT = 1 / 120;
const randomPress = (d: Dice): Press => ({ how: pick(d, ['off', 'hold', 'tap', 'tap'] as const), every: Math.floor(between(d, 1, 41)) * BEAT });
const randomView = (d: Dice): View => ({ how: pick(d, ['turn', 'weave', 'to travel'] as const), rate: cube(between(d, -1, 1)) * 4 * PI, period: between(d, 0.1, 1.5), angle: pick(d, [0, 0, PI, between(d, -PI, PI), between(d, -PI, PI)]) });
/** Pitch: mostly level, or straight down for blasts. */
const randomPitch = (d: Dice): number => pick(d, [0, 0, -1.5, between(d, -1.5, 1.2)]);

/** Keys besides walking that some rule or thrown thing listens to. Only those are searched, so that extra keys do not waste tries. */
export function keysUsed(P: Program, stack: Stack): Key[] {
  const text = JSON.stringify(stack.blocks) + JSON.stringify(stack.body);
  return KEYS.filter((k) => !['forward', 'back', 'left', 'right'].includes(k) && k !== 'load' && k !== 'pause' && (P.controls.allowed & (1 << KEYS.indexOf(k))) !== 0 && hears(text, k));
}
/** Do these rows, written out as text, listen to a key: "press:use", "key:use"? The load and pause keys also raise events of their own. */
export function hears(rows: string, k: Key): boolean {
  return new RegExp(`(press|release|key|doubletap|double):${k}\\b`).test(rows) || (k === 'load' && rows.includes('"load"')) || (k === 'pause' && /"(pause|resume)"/.test(rows));
}
export function randomSegment(d: Dice, keys: Key[]): Segment {
  return { seconds: between(d, 0.1, 1.25), forward: pick(d, [1, 1, 0, -1] as const), side: pick(d, [0, 1, -1] as const), follows: d() < 0.5, press: Object.fromEntries(keys.map((k) => [k, randomPress(d)])), view: randomView(d), pitch: randomPitch(d) };
}
export const randomPlan = (d: Dice, keys: Key[]): Plan => Array.from({ length: SEGMENTS }, () => randomSegment(d, keys));

/** Change one to three places of a plan. */
export function change(d: Dice, plan: Plan, keys: Key[]): Plan {
  const p = structuredClone(plan), times = 1 + Math.floor(d() * 3);
  for (let i = 0; i < times; i++) {
    const s = p[Math.floor(d() * p.length)]!, dice = d();
    if (dice < 0.15) s.seconds = Math.min(1.25, Math.max(0.1, s.seconds * between(d, 0.6, 1.6)));
    else if (dice < 0.25) s.forward = pick(d, [1, 0, -1] as const);
    else if (dice < 0.35) { s.side = pick(d, [0, 1, -1] as const); s.follows = d() < 0.5; }
    else if (dice < 0.6 && keys.length) { const k = pick(d, keys), old = s.press[k]; s.press[k] = old && old.how === 'tap' && d() < 0.5 ? { how: 'tap', every: BEAT * Math.max(1, Math.min(60, Math.round((old.every / BEAT) * between(d, 0.7, 1.4)))) } : randomPress(d); }
    else if (dice < 0.75) { s.view.rate *= between(d, 0.6, 1.5); s.view.period = Math.min(2, Math.max(0.05, s.view.period * between(d, 0.7, 1.4))); s.view.angle = wrapAngle(s.view.angle + between(d, -0.4, 0.4)); }
    else if (dice < 0.85) s.view = randomView(d);
    else if (dice < 0.9) s.pitch = randomPitch(d);
    else if (dice < 0.95) p[Math.floor(d() * p.length)] = structuredClone(s);
    else p[Math.floor(d() * p.length)] = randomSegment(d, keys);
  }
  return p;
}

const LEFT = 1 << KEYS.indexOf('left'), RIGHT = 1 << KEYS.indexOf('right');
/** Plays a plan: turns the current segment into the input of one tick. */
export class Player {
  private at = 0; private since = 0; private ticks = 0;
  /** Per segment: the keys that stay down, and the tapped ones with their rhythm. */
  private keys: { held: number; taps: [bit: number, every: number][] }[];
  constructor(private plan: Plan) {
    const bit = (k: string): number => 1 << KEYS.indexOf(k as Key);
    this.keys = plan.map((s) => { const all = Object.entries(s.press); return { held: (s.forward > 0 ? bit('forward') : s.forward < 0 ? bit('back') : 0) | all.reduce((m, [k, x]) => m | (x.how === 'hold' ? bit(k) : 0), 0), taps: all.flatMap(([k, x]): [number, number][] => (x.how === 'tap' ? [[bit(k), x.every]] : [])) }; });
  }
  next(P: Program, w: World): Input {
    const b = w.bodies[0]!;
    let s = this.plan[this.at]!;
    if (w.time - this.since >= s.seconds - 1e-9) { this.at = (this.at + 1) % this.plan.length; this.since = w.time; s = this.plan[this.at]!; }
    this.ticks++;
    const phase = Math.floor((w.time - this.since) / s.view.period) % 2 === 0 ? 1 : -1, rate = s.view.how === 'weave' ? s.view.rate * phase : s.view.rate;
    let yaw = b.yaw + rate * P.dt;
    if (s.view.how === 'to travel') yaw = flatLen(b.v) > 0.1 ? yawOf(b.v) + s.view.angle : b.yaw;
    const side = s.follows ? Math.sign(rate) : -s.side; // turning left (positive) goes with the left key
    const { held, taps } = this.keys[this.at]!;
    let keys = held | (side > 0 ? LEFT : side < 0 ? RIGHT : 0);
    for (const [bit, every] of taps) if (Math.floor(this.ticks / Math.max(1, Math.round(every / P.dt))) % 2 === 0) keys |= bit;
    return quantize({ keys, yaw: wrapAngle(yaw), pitch: s.pitch });
  }
}

export interface Task { P: Program; stack: Stack; level: LevelData; seconds: number; /** Starting speed in m/s along the start view. */ speed: number }
export function task(stack: Stack, level: LevelData, seconds = 5, speed = 5): Task { return { P: compile(stack, level), stack, level, seconds, speed }; }

export interface Result {
  /** Highest speed held for a full second: the largest, over all one-second windows, of the smallest total speed inside. At least 1 m/s. */
  held: number;
  /** Share of time without ground contact, and how much the path turned, in degrees per second: the two axes of the glitch finder's map. */
  air: number; turning: number; runaway: boolean; highest: number;
}
/** One run of a plan. */
export function play(t: Task, next: (P: Program, w: World) => Input, watch?: (w: World) => void): Result {
  const { P, level, stack } = t, w = newWorld(P, stack, level), b0 = w.bodies[0]!, ticks = Math.round(t.seconds / P.dt), window = Math.round(1 / P.dt), speeds = new Float64Array(ticks);
  b0.v = mul(forwardOf(b0.yaw), t.speed); b0.drive = t.speed;
  let air = 0, turned = 0, way: number | null = null, highest = 0;
  for (let i = 0; i < ticks; i++) {
    step(P, w, next(P, w));
    watch?.(w);
    const b = w.bodies[0]!, s = len(b.v);
    speeds[i] = s; highest = Math.max(highest, s);
    if (!b.standing) air++;
    if (flatLen(b.v) > 0.5) { const y = yawOf(b.v); if (way !== null) turned += Math.abs(wrapAngle(y - way)); way = y; }
  }
  return { held: heldSpeed(speeds, window), air: air / ticks, turning: (turned * 180) / PI / t.seconds, runaway: w.runaway !== null, highest };
}
/** Largest minimum over all windows, in one pass with a queue of candidates (sliding window minimum). */
export function heldSpeed(speeds: ArrayLike<number>, window: number): number {
  const queue: number[] = [];
  let best = 1;
  for (let i = 0; i < speeds.length; i++) {
    while (queue.length && speeds[queue[queue.length - 1]!]! >= speeds[i]!) queue.pop();
    queue.push(i);
    if (queue[0]! <= i - window) queue.shift();
    if (i >= window - 1) best = Math.max(best, speeds[queue[0]!]!);
  }
  return best;
}
export const score = (t: Task, plan: Plan): Result => { const p = new Player(plan); return play(t, (P, w) => p.next(P, w)); };

export interface Found<R = Result> { plan: Plan; result: R; runs: number }
/** Random-restart hill climbing over plans. "judge" plays a plan and says what came of it, "worth" makes that a number to raise. */
export function climb<R>(keys: Key[], runs: number, seed: number, judge: (p: Plan) => R, worth: (r: R) => number, seeds: Plan[] = [], onBetter: (f: Found<R>) => void = () => undefined): Found<R> {
  const d = random(seed);
  let best: Found<R> | null = null;
  for (let i = 0; i < runs; i++) {
    const fresh: Plan = i < seeds.length ? withKeys(seeds[i]!, keys) : i < runs * 0.1 || i % 10 === 9 || !best ? randomPlan(d, keys) : change(d, best.plan, keys), result = judge(fresh), before = best ? worth(best.result) : -Infinity, now = worth(result);
    if (!best || now >= before) { best = { plan: fresh, result, runs: i + 1 }; if (now > before) onBetter(best); }
  }
  return { ...best!, runs };
}
/** Search for the plan that holds the highest speed for a second. seeds are plans to begin with, such as the best plans of the single blocks. */
export const search = (t: Task, runs: number, seed: number, seeds: Plan[] = [], onBetter?: (f: Found) => void): Found => climb(keysUsed(t.P, t.stack), runs, seed, (p) => score(t, p), (r) => r.held, seeds, onBetter);
/** A plan made for another stack: keys that nobody listens to are dropped, new ones start released. */
export const withKeys = (p: Plan, keys: Key[]): Plan => p.map((s) => ({ ...s, press: Object.fromEntries(keys.map((k) => [k, s.press[k] ?? { how: 'off' as const, every: BEAT }])) }));
