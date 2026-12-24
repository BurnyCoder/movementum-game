/**
 * Finds solution runs for levels and writes them to data/solutions.
 *   npx tsx tools/solve.ts                                      repairs all levels without a working solution, several at once
 *   npx tsx tools/solve.ts <level id or start of it> [seeds] [keep] [tries]   looks for a (faster) run of these levels
 */
import { spawn } from 'node:child_process';
import { mkdirSync, openSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import type { Chosen } from '../src/rows/registry';
import { loadAll, root } from './data';
import { needsSolution, solutionFile, stored, timeOf } from './rerun';
import { solve } from './solver';

const [which = '', seeds = '1', keep = '30', tries = '16'] = process.argv.slice(2), reg = loadAll(), levels = reg.data.levels.filter((l) => l.id.startsWith(which) && needsSolution(l));
const working = (id: string): ReturnType<typeof stored> => { const old = stored(id); try { return old && timeOf(reg, old) !== null ? old : null; } catch { return null; } };
mkdirSync(dirname(solutionFile('x')), { recursive: true });

if (which) for (const l of levels) {
  const t0 = performance.now(), chosen = (l.solution as Chosen[] | undefined) ?? (l.stack as Chosen[]);
  let old = working(l.id);
  for (let seed = 1; seed <= Number(seeds); seed++) {
    const limit = Math.min((l.limit as number | undefined) ?? 60, old?.time ?? Infinity);
    const found = solve(reg, { level: l, chosen, body: (l.body as string | undefined) ?? 'person' }, { seed, keep: Number(keep), tries: Number(tries), limit, log: process.env.VERBOSE ? (t) => console.log(`  ${t}`) : undefined });
    console.log(`${l.id} seed ${seed}: ${found ? `${found.time.toFixed(2)} s` : old ? `nothing faster than ${old.time.toFixed(2)} s` : 'NOT SOLVED'} (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
    if (found) { old = found; writeFileSync(solutionFile(l.id), JSON.stringify(found)); }
  }
} else {
  // One process per level, because a search keeps one core busy for a minute or two.
  const todo = levels.filter((l) => !working(l.id)).map((l) => l.id), logs = join(root, 'logs', 'solve');
  mkdirSync(logs, { recursive: true });
  console.log(`${levels.length} levels, ${todo.length} to solve: ${todo.join(', ')}`);
  const next = async (): Promise<void> => {
    for (let id = todo.shift(); id; id = todo.shift()) {
      const log = openSync(join(logs, `${id}.log`), 'w'), name = id;
      await new Promise<void>((done) => spawn(process.execPath, [...process.execArgv, join(root, 'tools', 'solve.ts'), name, '3'], { stdio: ['ignore', log, log], env: { ...process.env, VERBOSE: '1' } }).on('exit', () => { console.log(`${name}: ${working(name)?.time.toFixed(2) ?? 'NOT SOLVED'}`); done(); }));
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, cpus().length - 6) }, next));
}
