/**
 * Experiment 3: do tricks with different causes combine better than tricks that share one? This file chooses the 32 blocks and runs every search;
 * the statistics are in analysis/. All rules are in reports/preregistration.md, "Experiment 3".
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { keysUsed, play, randomPlan, random, score, search, type Plan, type Result, type Task } from '../src/finder/bot';
import { FORMS } from '../src/forms/vocabulary';
import { Performer } from '../src/hands/perform';
import { compile } from '../src/rows/compile';
import type { Registry } from '../src/rows/registry';
import { CAUSES, type Block } from '../src/rows/schema';
import { quantize } from '../src/sim/replay';
import { root } from '../tools/data';
import { course } from './course';
import { beacon, drawn } from './draw';
import { log, readLines, runJobs, writeJson, type Job, type Outcome } from './pool';

export const RUNS = 1500, SEEDS = 10, SECONDS = 5, SPEED = 5, RATE = 120, PER_CAUSE = 4, TRIALS = 3;
export type Piece = [id: string, strength: number];

/** A task on the course. The tick rate is given here; one that a block brings along does not count. */
export function onCourse(reg: Registry, pieces: Piece[], rate = RATE): Task {
  const level = reg.expand(course), stack = reg.stack([['base', 1] as Piece, ...pieces].map(([id, strength]) => ({ id, strength })));
  stack.rate = rate;
  for (const b of stack.blocks) { b.rate = undefined; b.rules = b.rules.map((r) => { if (r.form !== 'clock' || r.rate === undefined) return r; const rest = { ...r }; delete rest.rate; return rest; }); }
  return { P: compile(stack, level), stack, level, seconds: SECONDS, speed: SPEED };
}

interface CourseJob extends Job { stack: Piece[]; seed: number; runs: number; from?: Plan; rate?: number; how?: 'search' | 'hands' | 'random inputs' }
export function courseWork(reg: Registry, job: Job): Record<string, unknown> {
  const j = job as CourseJob, t = onCourse(reg, j.stack, j.rate), out = (r: Result, plan?: Plan): Record<string, unknown> => ({ held: r.held, highest: r.highest, runaway: r.runaway, ...(plan ? { plan } : {}) });
  if (j.how === 'hands') { const b = reg.block(j.stack[0]![0]), h = new Performer(b.demo!.hands, b.units); return out(play(t, (P, w) => quantize(h.next(P, w)))); }
  if (j.how === 'random inputs') { const d = random(j.seed), keys = keysUsed(t.P, t.stack); return { held: Array.from({ length: j.runs }, () => score(t, randomPlan(d, keys)).held).sort((a, b) => a - b)[Math.floor(j.runs / 2)] }; }
  const f = search(t, j.runs, j.seed, j.from ? [j.from] : []);
  return out(f.result, j.key.startsWith('1|') ? f.plan : undefined);
}

const median = (x: number[]): number => { const s = [...x].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };
const name = (s: Piece[]): string => s.map(([id, k]) => (k === 1 ? id : `${id}*${k}`)).join('+') || 'empty';
const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

/** Blocks that the text of the preregistration allows, before anything is run. */
export const allowed = (reg: Registry): Block[] => reg.data.blocks.filter((b) => b.cause && !b.exclusive && !b.body && b.demo && (b.demo.body ?? 'person') === 'person');
/** Ground, hit and clock sliders that a block sets. Two blocks that set the same one would overwrite each other. */
const shared = (b: Block): string[] => b.rules.flatMap((r) => (['ground', 'hit', 'clock'].includes(r.form) ? Object.keys(FORMS[r.form].sliders).filter((k) => r[k] !== undefined).map((k) => `${r.form}.${k}`) : []));
const tagsOf = (b: Block): string[] => b.rules.map((r) => String(r.tag ?? r.form));
const silences = (a: Block, b: Block): boolean => Object.entries(a.replaces ?? {}).some(([tag, k]) => k === 0 && tagsOf(b).includes(tag));
const kin = (b: Block): string => b.variantOf ?? b.id;

/** Stage 1: which blocks reach 1.1 times the empty stack on the course? The ones that do go to the second labeller. */
export async function eligible(reg: Registry, folder: string, only?: (b: Block) => boolean): Promise<Block[]> {
  const list = allowed(reg).filter((b) => !only || only(b)), jobs: CourseJob[] = [];
  for (const s of [[], ...list.map((b): Piece[] => [[b.id, 1]])]) for (const seed of seeds(TRIALS)) jobs.push({ kind: 'course', key: `1|${name(s)}|${seed}`, stack: s, seed, runs: RUNS });
  const got = await runJobs(`${folder}/round-1.jsonl`, jobs), of = (id: string): Outcome[] => seeds(TRIALS).map((s) => got.get(`1|${id}|${s}`)!), value = (id: string): number => median(of(id).map((r) => Number(r.held)));
  const floor = value('empty') * 1.1, good = list.filter((b) => !of(b.id).some((r) => r.runaway) && value(b.id) >= floor);
  writeJson(`${folder}/eligible.json`, { empty: value('empty'), tried: list.length, blocks: list.map((b) => ({ block: b.id, cause: b.cause, held: value(b.id), runaway: of(b.id).some((r) => r.runaway), eligible: good.includes(b) })) });
  log(`experiment 3: ${good.length} of ${list.length} blocks are at least 1.1 times as fast as walking (${value('empty').toFixed(2)} m/s)`);
  return good;
}

/** Stage 2: takes four blocks per cause in random order, by the rules of the preregistration. Every refusal is written down. */
export async function choose(folder: string, good: Block[]): Promise<Block[]> {
  const file = join(root, 'research', 'second-labels.json'), second = JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>;
  const notes: { block: string; why: string }[] = [], refused = new Set<string>();
  const labelled = good.filter((b) => { const same = second[b.id] === b.cause; if (!same) notes.push({ block: b.id, why: `second label "${second[b.id]}" instead of "${b.cause}"` }); return same; }), order = drawn(labelled, (b) => b.id);
  for (;;) {
    const taken: Block[] = [], round: typeof notes = [];
    for (const b of order) {
      if (refused.has(b.id) || taken.filter((t) => t.cause === b.cause).length >= PER_CAUSE) continue;
      const same = taken.find((t) => kin(t) === kin(b)), knob = taken.find((t) => shared(t).some((k) => shared(b).includes(k))), off = taken.find((t) => silences(t, b) || silences(b, t));
      if (same) round.push({ block: b.id, why: `variant of the same trick as ${same.id}` });
      else if (knob) round.push({ block: b.id, why: `sets a slider that ${knob.id} also sets` });
      else if (off) round.push({ block: b.id, why: `one of it and ${off.id} switches a rule of the other off` });
      else taken.push(b);
    }
    // Bot check: the bot must reach 80% of the block's own scripted hands on the course.
    const hands = await runJobs(`${folder}/hands.jsonl`, taken.map((b): CourseJob => ({ kind: 'course', key: `hands|${b.id}`, stack: [[b.id, 1]], seed: 0, runs: 1, how: 'hands' })));
    const bot = (JSON.parse(readFileSync(join(root, folder, 'eligible.json'), 'utf8')) as { blocks: { block: string; held: number }[] }).blocks, weak = taken.filter((b) => bot.find((x) => x.block === b.id)!.held < 0.8 * Number(hands.get(`hands|${b.id}`)!.held));
    if (weak.length === 0) {
      const full = CAUSES.filter((c) => taken.filter((b) => b.cause === c).length === PER_CAUSE), chosen = taken.filter((b) => full.includes(b.cause!));
      writeJson(`${folder}/chosen.json`, { beacon: beacon(), seeds: SEEDS, causes: full, dropped: CAUSES.filter((c) => !full.includes(c)), blocks: chosen.map((b) => ({ block: b.id, name: b.name, game: b.game, cause: b.cause, forms: [...new Set(b.rules.map((r) => r.form))] })), notes: [...notes, ...round] });
      log(`experiment 3: ${chosen.length} blocks of ${full.length} causes chosen`);
      return chosen;
    }
    for (const b of weak) { refused.add(b.id); notes.push({ block: b.id, why: 'the bot stays under 80% of the scripted hands' }); }
  }
}

/** All pair searches of one setting: single blocks twice, then pairs from the best single runs of the same seed. */
async function stage(folder: string, file: string, singles: Piece[][], pairs: [Piece, Piece][], n: number, opts: { runs?: number; rate?: number; how?: CourseJob['how'] } = {}): Promise<void> {
  const runs = opts.runs ?? RUNS, base = { kind: 'course', runs, rate: opts.rate, how: opts.how };
  const first = await runJobs(`${folder}/${file === 'pairs' ? 'round-1' : `${file}-round-1`}.jsonl`, singles.flatMap((s) => seeds(n).map((seed): CourseJob => ({ ...base, key: `1|${name(s)}|${seed}`, stack: s, seed }))));
  const plan = (s: Piece[], seed: number): Plan | undefined => first.get(`1|${name(s)}|${seed}`)!.plan as Plan | undefined;
  await runJobs(`${folder}/${file}-singles.jsonl`, singles.flatMap((s) => seeds(n).map((seed): CourseJob => ({ ...base, key: `2|${name(s)}|${seed}`, stack: s, seed: seed + 1000, from: plan(s, seed) }))));
  await runJobs(`${folder}/${file}.jsonl`, pairs.flatMap(([a, b]) => seeds(n).map((seed): CourseJob => {
    const second = seed > n / 2, turned = seed % 2 === 0; // half of the seeds begin with the best run of each block, and in each half both orders occur
    return { ...base, key: `${name([a])}|${name([b])}|${seed}`, stack: turned ? [b, a] : [a, b], seed: seed + 2000, from: plan(second ? [b] : [a], seed) };
  })));
}
const all = <T>(x: T[]): [T, T][] => x.flatMap((a, i) => x.slice(i + 1).map((b): [T, T] => [a, b]));

export async function pairExperiment(folder: string, chosen: Block[]): Promise<void> {
  const one = (b: Block, k = 1): Piece => [b.id, k], ones = chosen.map((b) => one(b)), pairs = all(ones), neutral = drawn(chosen, (b) => b.id, 'neutral:').slice(0, 4);
  await stage(folder, 'pairs', [[], ...ones.map((p) => [p])], pairs, SEEDS);
  // Each block at other strengths. The doubled block stands for a pair with itself, so it gets what a pair gets: one search from the best run of the single block.
  const solo = new Map(readLines(`${folder}/round-1.jsonl`).map((r) => [r.key, r.plan as Plan]));
  await runJobs(`${folder}/strengths.jsonl`, chosen.flatMap((b) => [0.5, 2].flatMap((k) => seeds(SEEDS).map((seed): CourseJob => ({ kind: 'course', key: `${name([one(b, k)])}|${seed}`, stack: [one(b, k)], seed: seed + 2000, runs: RUNS, from: solo.get(`1|${b.id}|${seed}`) })))));
  // Four blocks at strength 0, each with eight partners. A neutral block does nothing, so every score should be 0 up to the spread between seeds.
  const partners = (b: Block): Piece[] => drawn(ones.filter(([id]) => id !== b.id), ([id]) => id, `partners of ${b.id}:`).slice(0, 8), near = neutral.map((b): [Block, Piece[]] => [b, partners(b)]);
  await stage(folder, 'neutral', [[], ...ones.filter(([id]) => near.some(([, p]) => p.some((x) => x[0] === id))).map((p) => [p]), ...neutral.map((b) => [one(b, 0)])], near.flatMap(([b, p]) => p.map((x): [Piece, Piece] => [one(b, 0), x])), SEEDS);
  await stage(folder, 'random-inputs', [[], ...ones.map((p) => [p])], pairs, 1, { runs: 200, how: 'random inputs' });
  const some = drawn(pairs, ([a, b]) => `${a[0]}+${b[0]}`, 'sensitivity:').slice(0, 40), used = ones.filter(([id]) => some.some((p) => p.some((x) => x[0] === id)));
  const settings: [string, { runs?: number; rate?: number }, number][] = [['usual', {}, 1], ['rate-60', { rate: 60 }, 1], ['rate-240', { rate: 240 }, 1], ['strength-0.5', {}, 0.5], ['strength-1.5', {}, 1.5], ['budget-0.25', { runs: RUNS / 4 }, 1], ['budget-4', { runs: RUNS * 4 }, 1]];
  for (const [label, opts, k] of settings) await stage(folder, `sensitivity-${label}`, [[], ...used.map(([id]): Piece[] => [[id, k]])], some.map(([a, b]) => [[a[0], k], [b[0], k]]), 4, opts);
}
