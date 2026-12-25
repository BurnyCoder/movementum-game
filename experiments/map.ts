/**
 * Experiment 4: does a search that keeps a map of different ways to move find more than plain guessing or hill climbing? MAP-Elites: Mouret and
 * Clune 2015, https://arxiv.org/abs/1504.04909. All rules are in reports/preregistration.md, "Experiment 4".
 */
import { change, keysUsed, random, randomPlan, score, type Plan, type Result, type Task } from '../src/finder/bot';
import { cellOf, SIZE } from '../src/finder/elites';
import { spots, usable } from '../src/finder/recipe';
import { compile } from '../src/rows/compile';
import type { Registry, Chosen } from '../src/rows/registry';
import { asPlain, marks } from '../src/rows/sliders';
import { onCourse, RATE } from './pairs';
import { beacon, drawn } from './draw';
import { runJobs, writeJson, type Job } from './pool';

export const RUNS = 20000, SEEDS = 20, METHODS = ['map-elites', 'hill climbing', 'random'] as const, BLOCKS = 3;
interface MapJob extends Job { method: (typeof METHODS)[number]; seed: number; blocks: string[]; runs: number }

/** A solution: values for the sliders of the three blocks, and what the hands do. */
interface Solution { values: number[]; plan: Plan }
/** A slider that may be changed: where it is, and the values that real rows use for it, in SI units. */
interface Dial { id: string; path: string; size: number; unit: string; start: number; seen: number[] }

/** Number sliders of the blocks for which at least two different values occur in the rows. */
function dialsOf(reg: Registry, blocks: string[]): Dial[] {
  return blocks.flatMap((id) => {
    const b = reg.block(id);
    return spots(b).flatMap((s): Dial[] => {
      const p = asPlain(s.v, b.units), seen = [...new Set(marks(reg, s.rule.form, s.rule.tag, s.name).map((m) => m.x))].sort((x, y) => x - y);
      return s.s.kind === 'number' && p && seen.length > 1 ? [{ id, path: s.path, size: p.size, unit: p.unit, start: p.x * p.size, seen }] : [];
    });
  });
}
export function mapWork(reg: Registry, job: Job): Record<string, unknown> {
  const j = job as MapJob, d = random(j.seed * 7919 + METHODS.indexOf(j.method)), dials = dialsOf(reg, j.blocks), start = onCourse(reg, j.blocks.map((id) => [id, 1])), like = { [RATE]: start.P, [RATE / 2]: onCourse(reg, [], RATE / 2).P, [RATE * 2]: onCourse(reg, [], RATE * 2).P }, keys = keysUsed(start.P, start.stack);
  const taskOf = (s: Solution, rate = RATE): Task => {
    const edits: Record<string, Record<string, unknown>> = {};
    dials.forEach((x, i) => { const v = Number((s.values[i]! / x.size).toPrecision(6)); (edits[x.id] ??= {})[x.path] = x.unit ? `${v} ${x.unit}` : v; });
    const chosen: Chosen[] = [{ id: 'base', strength: 1 }, ...j.blocks.map((id) => ({ id, strength: 1, edits: edits[id] }))], stack = reg.stack(chosen);
    stack.rate = rate; for (const b of stack.blocks) b.rate = undefined;
    return { ...start, stack, P: compile(stack, start.level, like[rate]) };
  };
  const value = (x: Dial): number => x.seen[Math.floor(d() * x.seen.length)]!;
  const fresh = (): Solution => ({ values: dials.map(value), plan: randomPlan(d, keys) });
  /** Half of the time other hands, otherwise one to three sliders: the value of another row, or a bit more or less within the range of the rows. */
  const varied = (s: Solution): Solution => {
    if (d() < 0.5 || dials.length === 0) return { values: s.values, plan: change(d, s.plan, keys) };
    const values = [...s.values];
    for (let n = 1 + Math.floor(d() * 3); n > 0; n--) { const i = Math.floor(d() * dials.length), x = dials[i]!; values[i] = d() < 0.5 ? value(x) : Math.min(x.seen.at(-1)!, Math.max(x.seen[0]!, values[i]! * Math.exp((d() - 0.5) * 1.6))); }
    return { values, plan: s.plan };
  };
  let runs = 0, best: (Solution & { held: number }) | null = null, invalid = 0;
  const cells: (Solution & { held: number } | null)[] = Array.from({ length: SIZE * SIZE }, () => null), history: [number, number, number, number][] = [];
  const run = (t: Task, s: Solution): Result => { runs++; return score(t, s.plan); };
  /** True if the solution stays below the safety limit and is as fast within 20% at half and at double the tick rate. */
  const steady = (s: Solution, r: Result): boolean => !r.runaway && Number.isFinite(r.held) && [RATE / 2, RATE * 2].every((rate) => { const q = run(taskOf(s, rate), s); return !q.runaway && Math.abs(q.held / r.held - 1) <= 0.2; });
  const note = (): void => { const f = cells.filter((c) => c !== null); history.push([runs, f.reduce((a, c) => a + Math.log(c.held), 0), f.length, Math.max(1, ...f.map((c) => c.held))]); };
  let next = j.runs / 100;
  while (runs < j.runs) {
    const filled = cells.filter((c) => c !== null), begin = runs < j.runs * 0.1 || filled.length === 0;
    const s: Solution = j.method === 'random' || begin ? fresh() : j.method === 'map-elites' ? varied(filled[Math.floor(d() * filled.length)]!) : d() < 0.1 || !best ? fresh() : varied(best);
    let r: Result;
    try { r = run(taskOf(s), s); } catch { invalid++; continue; }
    const at = cellOf(r), old = cells[at], fills = !old || r.held > old.held, leads = j.method === 'hill climbing' && (!best || r.held >= best.held);
    if (!fills && !leads) continue;
    if (!steady(s, r)) { invalid++; continue; }
    if (fills) cells[at] = { ...s, held: r.held };
    if (leads) best = { ...s, held: r.held };
    if (runs >= next) { note(); next += j.runs / 100; }
  }
  note();
  return { method: j.method, seed: j.seed, blocks: j.blocks, dials: dials.length, invalid, runs, qd: history.at(-1)![1], coverage: history.at(-1)![2] / cells.length, best: history.at(-1)![3], history, cells: cells.map((c) => (c ? Number(c.held.toPrecision(5)) : null)), ...(j.seed <= 3 ? { solutions: cells.map((c) => (c ? { values: c.values, plan: c.plan } : null)), paths: dials.map((x) => `${x.id} ${x.path}`) } : {}) };
}
/** Three blocks for each seed, the same for all methods. */
export async function mapExperiment(reg: Registry, folder: string, seeds = SEEDS, runs = RUNS): Promise<void> {
  const pool = usable(reg, 'person').filter((b) => !b.body && dialsOf(reg, [b.id]).length > 0), jobs: MapJob[] = [];
  for (let seed = 1; seed <= seeds; seed++) { const blocks = drawn(pool, (b) => b.id, `map ${seed}:`).slice(0, BLOCKS).map((b) => b.id); for (const method of METHODS) jobs.push({ kind: 'map', key: `${method}|${seed}`, method, seed, blocks, runs }); }
  writeJson(`${folder}/drawn.json`, { beacon: beacon(), seeds, methods: METHODS, pool: pool.length, badges: Object.fromEntries([...new Set(pool.map((b) => b.badge))].sort().map((x) => [x, pool.filter((b) => b.badge === x).length])) });
  await runJobs(`${folder}/runs.jsonl`, jobs);
}
