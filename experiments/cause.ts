/**
 * Experiment 2: is the predicted cause of a trick the real one? Every condition changes the block in one way and lets the scripted hands of its
 * demo and the search bot play it again. All rules are in reports/preregistration.md, "Experiment 2".
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { climb, keysUsed, Player, type Plan } from '../src/finder/bot';
import { spots } from '../src/finder/recipe';
import { change, picksOf, runDemo, runStage, stageOf } from '../src/hands/demo';
import type { Registry } from '../src/rows/registry';
import type { Block } from '../src/rows/schema';
import { asPlain } from '../src/rows/sliders';
import { step } from '../src/sim/schedule';
import { root } from '../tools/data';
import { drawn } from './draw';
import { log, runJobs, writeJson, type Job } from './pool';

export const RUNS = 1000, SEEDS = 5;
/** Readings in metres per second and in metres. Blocks whose demo reads anything else cannot be judged by the thresholds and drop out. */
const SPEEDS = ['flat speed', 'speed', 'up speed', 'fall speed', 'real speed', 'drive', 'along view', 'along facing', 'along side'], LENGTHS = ['height', 'travelled'];
export const unitOfRead = (b: Block): 'm/s' | 'm' | null => { const r = b.demo?.read ?? 'flat speed'; return SPEEDS.includes(r) ? 'm/s' : LENGTHS.includes(r) ? 'm' : null; };

interface Change { rule: number | string; set: Record<string, unknown> }
/** "edits" are slider paths with values, "changes" are written the way demos and rivals write them. */
interface CauseJob extends Job { block: string; off?: boolean; changes: Change[]; edits?: Record<string, unknown>; /** 0 = scripted hands. */ seed: number; /** 1 if more is better. */ sign: number }

type Rival = Change & { why: string };
/** What agents that wrote no rows said about the rivals of each block before any of them was run, and the one they added. */
interface Review { rivals: ('strong' | 'weak' | 'needed')[]; note?: string; add: Rival | null }
/** Something the trick needs anyway, such as the jump itself, is no rival. Weak rivals stay: they can only make a block fail, never pass. */
function rivalsOf(b: Block, r?: Review): (Rival & { verdict: string })[] {
  const own = b.rivals!.map((x, i) => ({ ...x, verdict: r?.rivals[i] ?? 'not reviewed' }));
  return [...own, ...(r?.add ? [{ ...r.add, verdict: 'strong' }] : [])].filter((x) => x.verdict !== 'needed');
}
const AMOUNTS = ['perPoint', 'add', 'strength', 'uses', 'share', 'sideways', 'up', 'fill', 'set', 'baseBelow', 'shareBelow'];
/** Does fixing the cause take the whole push away? Then it only shows that the push is needed, so these blocks are also counted apart. */
function allOff(b: Block, c: Change): boolean {
  const rule = typeof c.rule === 'number' ? b.rules[c.rule] : undefined, parts = c.set.parts as { add?: unknown }[] | undefined;
  return AMOUNTS.some((k) => c.set[k] === 0) || (parts !== undefined && (parts.length < ((rule?.parts as unknown[] | undefined)?.length ?? 0) || parts.every((p) => p.add === 0)));
}

/** A slider of the block that is neither cause nor rival, drawn at random, and its neutral value. */
function randomSlider(b: Block, used: Change[]): Record<string, unknown> | null {
  const taken = new Set(used.flatMap((c) => Object.keys(c.set).map((k) => `${c.rule}.${k}`)));
  const free = spots(b).filter((s) => {
    const [i, second] = s.path.split('.') as [string, string], p = asPlain(s.v, b.units), q = asPlain(s.s.neutral, b.units);
    return s.v !== undefined && s.s.neutral !== undefined && !taken.has(`${i}.${second}`) && !(b.rules[Number(i)]!.tag !== undefined && taken.has(`${String(b.rules[Number(i)]!.tag)}.${second}`)) && (p && q ? p.x * p.size !== q.x * q.size : s.v !== s.s.neutral);
  });
  const s = drawn(free, (x) => x.path, `${b.id}:`)[0];
  return s ? { [s.path]: s.s.neutral } : null;
}
/** The changed block of a job. */
function altered(reg: Registry, j: CauseJob): Block {
  const b = structuredClone(reg.block(j.block));
  for (const c of j.changes) change(b, c.rule, c.set);
  return j.edits ? reg.edited({ id: b.id, strength: 1, own: b, edits: j.edits }) : b;
}
export function causeWork(reg: Registry, job: Job): Record<string, unknown> {
  const j = job as CauseJob, b = altered(reg, j), chosen = picksOf(b, !j.off);
  if (j.seed === 0) return { value: runDemo(reg, b, chosen).value };
  const s = stageOf(reg, b, chosen), judge = (plan: Plan): number => { const p = new Player(plan); return runStage(s, (P, w) => step(P, w, p.next(P, w))).value; };
  return { value: climb(keysUsed(s.P, s.stack), RUNS, j.seed, judge, (v) => v * j.sign).result };
}

/** "trial" uses the blocks with a model badge, which are not part of the experiment, and only runs them with and without the block. */
export async function causeExperiment(reg: Registry, folder: string, trial = false): Promise<void> {
  const all = reg.data.blocks.filter((b) => b.badge === (trial ? 'model' : 'source code') && b.cause && b.demo?.control?.set && (b.rivals?.length ?? 0) >= 2), reviews = JSON.parse(readFileSync(join(root, 'research', 'rival-review.json'), 'utf8')) as Record<string, Review>, jobs: CauseJob[] = [], about: Record<string, unknown>[] = [];
  for (const b of all) {
    const control: Change = { rule: b.demo!.control!.rule ?? 0, set: b.demo!.control!.set! }, rivals = rivalsOf(b, reviews[b.id]), strong = rivals.filter((r) => r.verdict === 'strong').length, unit = unitOfRead(b);
    const full = runDemo(reg, b).value, without = runDemo(reg, b, picksOf(b, false)).value, sign = full >= without ? 1 : -1, free = randomSlider(b, [control, ...rivals]);
    about.push({ block: b.id, cause: b.cause, read: b.demo!.read ?? 'flat speed', unit, sign, strong, allOff: allOff(b, control), rivals: rivals.map((r) => ({ why: r.why, verdict: r.verdict })), random: free });
    if (!unit || (!trial && !strong)) continue;
    const add = (condition: string, x: Partial<CauseJob>): void => { for (let seed = 0; seed <= SEEDS; seed++) jobs.push({ kind: 'cause', key: `${b.id}|${condition}|${seed}`, block: b.id, changes: [], sign, seed, ...x }); };
    add('without', { off: true }); add('full', {});
    if (trial) continue;
    add('cause', { changes: [control] });
    rivals.forEach((r, i) => add(`rival ${i + 1}`, { changes: [r] }));
    add('all rivals', { changes: rivals });
    if (free) add('random', { edits: free });
  }
  writeJson(`${folder}/blocks.json`, about);
  log(`experiment 2: ${all.length} blocks, ${jobs.length} searches`);
  await runJobs(`${folder}/runs.jsonl`, jobs);
}
