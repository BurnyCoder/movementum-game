/** Does a stored solution still finish its level? Used by the tests and by the solver, which only repairs what no longer works. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Rerun } from '../src/game/session';
import type { Best } from '../src/modes/records';
import { Run } from '../src/modes/run';
import type { Registry } from '../src/rows/registry';
import type { LevelData } from '../src/rows/schema';
import { root } from './data';

export const solutionFile = (id: string): string => join(root, 'data', 'solutions', `${id}.json`);
export const needsSolution = (l: LevelData): boolean => l.mode === 'speedrun' || l.mode === 'puzzle' || l.mode === 'first run';

/** The stored solution of a level, or null if there is none. */
export const stored = (id: string): Best | null => (existsSync(solutionFile(id)) ? (JSON.parse(readFileSync(solutionFile(id), 'utf8')) as Best) : null);

/** The time this run needs today, or null if it no longer reaches the goal in the recorded final state. */
export function timeOf(reg: Registry, best: Best): number | null {
  const r = new Rerun(reg, best.replay), run = new Run(r.session);
  while (r.step()) run.tick();
  return run.ended !== null && r.same() ? run.time : null;
}
