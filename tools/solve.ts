/** Finds solution runs for levels and writes them to data/solutions: npx tsx tools/solve.ts <level id or start of it> [seeds] [keep] [tries]. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Best } from '../src/modes/records';
import type { Chosen } from '../src/rows/registry';
import { loadAll, root } from './data';
import { solve } from './solver';

const [which = '', seeds = '1', keep = '40', tries = '24'] = process.argv.slice(2), reg = loadAll(), folder = join(root, 'data', 'solutions');
mkdirSync(folder, { recursive: true });
for (const l of reg.data.levels.filter((x) => x.id.startsWith(which) && (x.mode === 'speedrun' || x.mode === 'puzzle'))) {
  const file = join(folder, `${l.id}.json`), t0 = performance.now(), intended = (l.solution as Chosen[] | undefined) ?? (l.stack as Chosen[]);
  let old = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Best) : null;
  for (let seed = 1; seed <= Number(seeds); seed++) {
    const found = solve(reg, { level: l, chosen: intended, body: (l.body as string | undefined) ?? 'person' }, { seed, keep: Number(keep), tries: Number(tries), limit: Math.min((l.limit as number | undefined) ?? 90, old ? old.time : Infinity), log: process.env.VERBOSE ? (t) => console.log(`  ${t}`) : undefined });
    console.log(`${l.id} seed ${seed}: ${found ? `${found.time.toFixed(2)} s` : old ? `nothing faster than ${old.time.toFixed(2)} s` : 'NOT SOLVED'} (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
    if (found && (!old || found.time < old.time)) { old = found; writeFileSync(file, JSON.stringify(found)); }
  }
}
