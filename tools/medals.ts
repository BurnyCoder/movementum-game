/** Medal times follow from the stored solution runs of the search bot. Run after solving: npx tsx tools/medals.ts */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Medals } from '../src/modes/records';
import { loadAll, root } from './data';
import { stored } from './rerun';

/** How many times the bot's time each medal allows. */
export const SHARES: Medals = { gold: 1.15, silver: 1.4, bronze: 2 };
export function medalsOf(): Record<string, Medals> {
  const out: Record<string, Medals> = {};
  for (const l of loadAll().data.levels) {
    const t = l.mode === 'speedrun' || l.mode === 'first run' ? stored(l.id)?.time : undefined, up = (k: number): number => Math.ceil(t! * k * 10) / 10;
    if (t !== undefined) out[l.id] = { gold: up(SHARES.gold), silver: up(SHARES.silver), bronze: up(SHARES.bronze) };
  }
  return out;
}
if (process.argv[1]?.endsWith('medals.ts')) { const m = medalsOf(); writeFileSync(join(root, 'data', 'medals.json'), `${JSON.stringify(m, null, 1)}\n`); console.log(`${Object.keys(m).length} levels`); }
