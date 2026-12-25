/**
 * Validation: do our rows give the same numbers as separate versions of the original rules? (reports/preregistration.md, "Validation")
 * "sheets" writes one task sheet per block: start, room and the exact inputs, without our rules and without our result. An agent that has not seen
 * the rows then writes experiments/second/<block>.ts from the published source alone. "compare" runs both.
 */
import { buildSync } from 'esbuild';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { KEYS } from '../src/forms/vocabulary';
import { begin, picksOf, runDemo, stageOf } from '../src/hands/demo';
import { Performer } from '../src/hands/perform';
import type { Registry } from '../src/rows/registry';
import type { Block } from '../src/rows/schema';
import { root } from '../tools/data';
import { unitOfRead } from './cause';
import { sha } from './draw';
import { log, writeJson } from './pool';

const MANY = 30, TOLERANCE = 0.01, FOLDER = 'results/validation', FACTS = JSON.parse(readFileSync(join(root, 'experiments/second/facts.json'), 'utf8')) as Record<string, string>;
/** Blocks whose test situation was corrected after their separate version had been written, with the reason. The two programs no longer play the same thing. */
const OUTDATED = JSON.parse(readFileSync(join(root, 'experiments/second/outdated.json'), 'utf8')) as Record<string, string>;
export interface Sheet {
  id: string; trick: string; game: string; sources: string[]; /** Names of the walking rules and other tricks that are on as well. */ alsoOn: string[];
  /** Size of the local units in metres and seconds, as far as the block defines any; "u" is 0.025 m. */ units: Record<string, number>;
  tick: number; seconds: number; start: { position: number[]; velocity: number[]; yaw: number; pitch: number }; room: unknown[];
  /** What is measured, in SI units, and whether the value at the end, the largest or the smallest value of the run counts. */ measured: string; counts: 'end' | 'most' | 'least'; unit: string;
  /** What the run takes for granted and the original game would know (experiments/second/facts.json), added after the first comparison. */ facts?: string;
  /** One entry per tick: keys held, yaw and pitch in degrees. */ inputs: { keys: string[]; yaw: number; pitch: number; ticks: number }[];
}
const deg = (x: number): number => Number(((x * 180) / Math.PI).toFixed(6)), xyz = (v: { x: number; y: number; z: number }): number[] => [v.x, v.y, v.z].map((x) => Number(x.toPrecision(9)));

export function sheets(reg: Registry): void {
  const drawn = ['a', 'b'].flatMap((x) => (existsSync(join(root, FOLDER, 'sheets', x)) ? readdirSync(join(root, FOLDER, 'sheets', x)).map((f) => ({ id: f.slice(0, -5), part: x })) : []));
  if (drawn.length) { for (const d of drawn) writeJson(`${FOLDER}/sheets/${d.part}/${d.id}.json`, sheet(reg, reg.block(d.id))); log(`validation: ${drawn.length} sheets written again`); return; } // the draw happens once
  const pool = reg.data.blocks.filter((b) => b.badge === 'source code' && b.cause && b.demo?.control?.set && unitOfRead(b) && b.sources?.some((s) => /github/.test(s))).map((b) => ({ b, place: sha(`validation:${b.id}`) })).sort((x, y) => (x.place < y.place ? -1 : 1)).slice(0, MANY);
  pool.forEach(({ b }, i) => writeJson(`${FOLDER}/sheets/${i % 2 ? 'b' : 'a'}/${b.id}.json`, sheet(reg, b)));
  log(`validation: ${pool.length} sheets`);
}
export function sheet(reg: Registry, b: Block): Sheet {
  const s = stageOf(reg, b), w = begin(s), me = w.bodies[0]!, hands = new Performer(s.demo.hands, b.units), inputs: Sheet['inputs'] = [], start = { position: xyz(me.p), velocity: xyz(me.v), yaw: deg(me.yaw), pitch: deg(me.pitch) };
  for (let i = Math.round(s.demo.seconds / s.P.dt); i > 0; i--) {
    const x = hands.run(s.P, w), now = { keys: KEYS.filter((_, i) => x.keys & (1 << i)) as string[], yaw: deg(x.yaw), pitch: deg(x.pitch), ticks: 1 }, last = inputs.at(-1);
    if (last && JSON.stringify([last.keys, last.yaw, last.pitch]) === JSON.stringify([now.keys, now.yaw, now.pitch])) last.ticks++; else inputs.push(now);
  }
  return { id: b.id, trick: b.name, game: b.game, sources: b.sources ?? [], alsoOn: picksOf(b, false).map((c) => reg.block(c.id)).map((x) => `${x.name} (${x.game})`), units: (b.units ?? {}) as Record<string, number>, tick: s.P.dt, seconds: s.demo.seconds, start, room: s.level.pieces, measured: s.demo.read ?? 'flat speed', counts: s.demo.take ?? 'end', unit: unitOfRead(b)!, ...(FACTS[b.id] ? { facts: FACTS[b.id] } : {}), inputs };
}

export async function compare(reg: Registry): Promise<void> {
  const rows: Record<string, unknown>[] = [], entryPoints = readdirSync(join(root, 'experiments', 'second')).filter((f) => f.endsWith('.ts')).map((f) => join(root, 'experiments', 'second', f));
  buildSync({ entryPoints, bundle: true, platform: 'node', format: 'esm', outdir: join(root, 'build', 'second'), outExtension: { '.js': '.mjs' } });
  for (const part of ['a', 'b']) for (const file of readdirSync(join(root, FOLDER, 'sheets', part))) {
    const s = JSON.parse(readFileSync(join(root, FOLDER, 'sheets', part, file), 'utf8')) as Sheet, code = join(root, 'build', 'second', `${s.id}.mjs`), ours = runDemo(reg, reg.block(s.id)).value;
    if (!existsSync(code) || OUTDATED[s.id]) { rows.push({ id: s.id, ours, second: null, why: OUTDATED[s.id] ?? 'no separate version could be written' }); continue; }
    const { run } = (await import(pathToFileURL(code).href)) as { run: (s: Sheet) => { value: number } }, second = run(s).value, off = Math.abs(ours - second) / Math.max(1e-9, Math.abs(second));
    rows.push({ id: s.id, ours, second, off, same: off <= TOLERANCE });
  }
  writeJson(`${FOLDER}/compare.json`, rows);
  for (const r of rows) log(`validation: ${String(r.id).padEnd(36)} ours ${Number(r.ours).toFixed(4)} second ${r.second === null ? 'none' : Number(r.second).toFixed(4)} ${r.second === null ? '' : r.same ? 'same' : `OFF by ${(100 * Number(r.off)).toFixed(1)}%`}`);
}
