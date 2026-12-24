/** What happens at the goal: find the list, check the replay, keep records, and load ghosts to race against. */
import { Rerun, type Replay, type Session } from '../game/session';
import type { Registry } from '../rows/registry';
import { best, category, keep, medal, type Best, type Category, type Medals } from './records';
import { Run } from './run';
import type { LevelData } from '../rows/schema';
import { readReplay, type Shared } from '../rows/share';
import medals from '../../data/medals.json';

/** Times made from the bot's own runs by tools/medals.ts. */
export const MEDALS = medals as Record<string, Medals | undefined>;

export interface Finished { time: number; old: number | null; medal: string | null; list: Category; style: string | null; valid: boolean; replay: Replay; splits: number[] }
export function finish(reg: Registry, s: Session, run: Run): Finished {
  const level = s.setup.level, { list, style } = category(reg, level, s.begun.chosen, s.begun.body, s.touched), replay = s.replay(run.time);
  // The check simulates the run a second time from its start; it takes a fraction of a second.
  const valid = new Rerun(reg, replay, level).check(), old = best(level.id, list, style)?.time ?? null;
  if (valid && list !== 'anything goes' && (old === null || run.time < old)) keep(level.id, list, style, { time: run.time, splits: run.splits, path: run.path, step: run.step, replay });
  return { time: run.time, old, medal: list === 'fixed stack' && !style ? medal(MEDALS[level.id], run.time) : null, list, style, valid, replay, splits: run.splits };
}

/** Solution runs that ship with the levels, loaded only when needed. */
const files = import.meta.glob('../../data/solutions/*.json', { import: 'default' }) as Record<string, () => Promise<Best>>;
export const solution = async (level: string): Promise<Best | null> => (await files[`../../data/solutions/${level}.json`]?.()) ?? null;

/** Play a run that came with a link once, to know where its ghost has to be. */
export function ghostOf(reg: Registry, level: LevelData, s: Shared): Best {
  const replay = readReplay(JSON.stringify({ ...(JSON.parse(s.run!) as Replay), level: level.id, body: s.body, stack: s.stack })), r = new Rerun(reg, replay, level), run = new Run(r.session);
  while (r.step()) run.tick();
  return { time: run.time, splits: run.splits, path: run.path, step: run.step, replay };
}
