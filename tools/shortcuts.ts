/**
 * Looks for shortcuts: can the solver finish a puzzle without the blocks it was built for? It tries every other allowed choice of blocks,
 * with sliders where they stand at the start. A miss is evidence, not proof. Run: npx tsx tools/shortcuts.ts [start of a puzzle id]
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';
import { fresh, puzzleOf } from '../src/modes/puzzle';
import type { Chosen } from '../src/rows/registry';
import type { LevelData } from '../src/rows/schema';
import { loadAll, root } from './data';
import { solve } from './solver';

/** All ways to fill the slots, as lists of block ids. */
const fillings = (l: LevelData): string[][] => { const p = puzzleOf(l)!, add = (all: string[][], id: string): string[][] => [...all, ...all.filter((x) => x.length < p.slots).map((x) => [...x, id])]; return p.blocks.reduce(add, [[]]); };
/** The choices that should not work: other blocks, or the right ones with untouched sliders. */
function wrong(l: LevelData): string[][] {
  const fixed = new Set((l.stack as Chosen[]).map((c) => c.id)), right = (l.solution as Chosen[]).filter((c) => !fixed.has(c.id)), same = (ids: string[]): boolean => right.every((c) => ids.includes(c.id));
  if (puzzleOf(l)!.order) return fillings(l).flatMap((ids) => (ids.length > 1 ? [ids, [...ids].reverse()] : [ids])).filter((ids) => ids.join() !== right.map((c) => c.id).join());
  return fillings(l).filter((ids) => !same(ids) || puzzleOf(l)!.sliders);
}
const reg = loadAll(), [which = '', one] = process.argv.slice(2), puzzles = reg.data.levels.filter((l) => l.mode === 'puzzle' && l.id.startsWith(which));
if (one !== undefined) {
  const l = puzzles[0]!, chosen = [...(l.stack as Chosen[]), ...one.split('+').filter(Boolean).map((id) => fresh(puzzleOf(l)!, id))];
  const found = solve(reg, { level: l, chosen, body: (l.body as string | undefined) ?? 'person' }, { keep: 24, tries: 14, limit: 20 });
  console.log(found ? found.time.toFixed(2) : '-');
} else {
  const todo = puzzles.flatMap((l) => wrong(l).map((ids) => ({ id: l.id, ids: ids.join('+') }))), out: { puzzle: string; blocks: string; time: number | null }[] = [];
  const next = async (): Promise<void> => {
    for (let t = todo.shift(); t; t = todo.shift()) {
      const { id, ids } = t;
      let text = '';
      await new Promise<void>((done) => { const p = spawn(process.execPath, [...process.execArgv, join(root, 'tools', 'shortcuts.ts'), id, ids], { stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (x: Buffer) => { text += x.toString(); }); p.on('exit', () => done()); });
      const time = Number.parseFloat(text);
      out.push({ puzzle: id, blocks: ids, time: Number.isFinite(time) ? time : null });
      if (Number.isFinite(time)) console.log(`SHORTCUT ${id} with ${ids || 'nothing'}: ${time} s`);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, cpus().length - 6) }, next));
  mkdirSync(join(root, 'results'), { recursive: true });
  if (!which) writeFileSync(join(root, 'results', 'puzzle-shortcuts.json'), JSON.stringify(out.sort((a, b) => (a.puzzle + a.blocks < b.puzzle + b.blocks ? -1 : 1)), null, 1));
  console.log(`${out.length} wrong choices tried, ${out.filter((x) => x.time !== null).length} work`);
}
