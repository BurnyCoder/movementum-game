/**
 * Glitch finder: keeps the fastest way of moving for every kind of movement, not just the single fastest one. This is MAP-Elites (Mouret and
 * Clune 2015, https://arxiv.org/abs/1504.04909): a map whose axes describe behaviour, one best solution ("elite") per cell, and new tries bred
 * from a random elite. Axes here: share of time in the air, and how much the path turns.
 */
import type { Registry, Chosen } from '../rows/registry';
import type { LevelData, Block } from '../rows/schema';
import { compile } from '../rows/compile';
import { yawOf } from '../forms/readings';
import { wrapAngle, PI } from '../sim/dmath';
import { flatLen, len } from '../sim/vec';
import type { Input } from '../sim/types';
import { keyBit } from '../forms/readings';
import { keysUsed, play, Player, random, randomPlan, withKeys, type Plan, type Result, type Task } from './bot';
import { breed, usable, type Freedom, type Recipe } from './recipe';

export const SIZE = 12;
/** Degrees per second at the upper edge of the map. */
export const TURNING = 360;
export const cellOf = (r: Result): number => Math.min(SIZE - 1, Math.floor(r.air * SIZE)) + SIZE * Math.min(SIZE - 1, Math.floor((r.turning / TURNING) * SIZE));

/** Two or more rules that turn one thing into another and back at a better rate: speed keeps growing, and does not when any one of these is taken away. */
export interface Loop { growth: number; needs: { id: string; rule: number }[] }
export interface Elite extends Recipe { result: Result; /** How far apart left and right take you, in degrees. */ steer: number; loop?: Loop | null }
export interface Options extends Freedom { /** Faster than this is no fun to play and is dropped, in m/s. */ ceiling: number; steerable: boolean }

export const SECONDS = 5, START = 5;
/** Less than this many degrees between steering left and steering right counts as not steerable. */
export const LEAST_STEER = 15;

export class Finder {
  readonly cells: (Elite | null)[] = Array.from({ length: SIZE * SIZE }, () => null);
  runs = 0; broken = 0;
  /** Cells that changed since the last look. */
  fresh = new Set<number>();
  private d: () => number; private pool: Block[];
  private level: LevelData;
  constructor(private reg: Registry, map: LevelData, private body: string, start: Chosen[], public options: Options, seed: number) {
    this.level = reg.expand(map); // named pieces such as water or boosters get their rules here
    this.d = random(seed); this.pool = usable(reg, body);
    const t = this.task(start), keys = keysUsed(t.P, t.stack);
    for (let i = 0; i < 40; i++) this.offer({ chosen: start, plan: randomPlan(this.d, keys) });
    if (this.filled.length === 0) throw new Error('Nothing moves with this stack. Start from another one.');
  }
  get filled(): Elite[] { return this.cells.filter((c): c is Elite => c !== null); }
  private task(chosen: Chosen[]): Task { const stack = this.reg.stack(chosen, this.body); return { stack, P: compile(stack, this.level), level: this.level, seconds: SECONDS, speed: START }; }

  /** Take over what another search has found. */
  welcome(list: [number, Elite][]): void { for (const [i, e] of list) if (!this.cells[i] || this.cells[i].result.held < e.result.held) this.cells[i] = e; }
  /** Try one recipe and keep it if it is the best of its kind. */
  private offer(r: Recipe): boolean {
    this.runs++;
    try {
      const t = this.task(r.chosen), plan = withKeys(r.plan, keysUsed(t.P, t.stack)), result = run(t, plan), at = cellOf(result), old = this.cells[at];
      if (result.runaway || !Number.isFinite(result.held) || result.highest > this.options.ceiling || (old && old.result.held >= result.held)) return false;
      const steer = steering(t, plan);
      if (this.options.steerable && steer < LEAST_STEER) return false;
      this.cells[at] = { chosen: r.chosen, plan, result, steer }; this.fresh.add(at);
      return true;
    } catch { this.broken++; return false; }
  }
  /** One try. */
  step(): void {
    const all = this.filled, from = all[Math.floor(this.d() * all.length)]!, t = this.task(from.chosen);
    let next: Recipe | null = null;
    for (let i = 0; i < 20 && !next; i++) next = breed(this.d, this.reg, from, this.options, this.pool, t.P, t.stack);
    if (next) this.offer(next);
  }
  /** Look into one find that has not been examined yet. */
  examine(): void {
    const i = this.cells.findIndex((c) => c && c.loop === undefined), e = this.cells[i];
    if (!e) return;
    e.loop = this.loop(e); this.fresh.add(i);
  }
  /** Does the speed keep growing, and which rules does the growth need? Each rule is switched off once, in a run twice as long. */
  private loop(e: Elite): Loop | null {
    const grown = (chosen: Chosen[]): [number, number] => { try { return growth(this.task(chosen), e.plan); } catch { return [0, 0]; } }, [early, late] = grown(e.chosen);
    if (late < early * GROWS) return null;
    const needs: Loop['needs'] = [];
    for (const c of e.chosen) if (!c.morph?.t) this.reg.edited(c).rules.forEach((_, rule) => {
      const [, less] = grown(e.chosen.map((x) => (x.id === c.id ? { ...x, edits: { ...x.edits, [`${rule}.strength`]: 0 } } : x)));
      if (less < early + (late - early) * 0.1) needs.push({ id: c.id, rule }); // under a tenth of the gain is left
    });
    return needs.length > 1 ? { growth: late / early, needs } : null; // one rule alone is an engine, not a loop
  }
}
const run = (t: Task, plan: Plan): Result => { const p = new Player(plan); return play(t, (P, w) => p.next(P, w)); };

/** At least this much faster in the second half of a run of twice the length counts as growing. */
const GROWS = 1.25;
/** Average speed around the fourth and around the ninth second of a run. */
function growth(t: Task, plan: Plan): [number, number] {
  const long = { ...t, seconds: SECONDS * 2 }, p = new Player(plan);
  let early = 0, late = 0, n = 0, m = 0;
  play(long, (P, w) => p.next(P, w), (w) => { const v = len(w.bodies[0]!.v); if (w.time > 3 && w.time <= 5) { early += v; n++; } else if (w.time > 8) { late += v; m++; } });
  return [early / Math.max(1, n), late / Math.max(1, m)];
}
/** Fly the last second and a half once with left and once with right held, turning the view along. The angle between the two ways is the answer. */
function steering(t: Task, plan: Plan): number {
  const way = (side: 1 | -1): number => {
    const p = new Player(plan), from = t.seconds - 1.5;
    let last = 0;
    play(t, (P, w): Input => {
      const i = p.next(P, w);
      if (w.time < from) return i;
      const clear = i.keys & ~(keyBit('left') | keyBit('right'));
      return { keys: clear | keyBit(side > 0 ? 'left' : 'right'), yaw: wrapAngle(i.yaw + side * (PI / 2) * (w.time - from)), pitch: i.pitch };
    }, (w) => { const v = w.bodies[0]!.v; if (flatLen(v) > 0.5) last = yawOf(v); });
    return last;
  };
  return (Math.abs(wrapAngle(way(1) - way(-1))) * 180) / PI;
}
