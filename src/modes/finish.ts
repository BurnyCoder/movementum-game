/** What happens at the goal: find the list, check the replay, keep records, and load ghosts to race against. */
import { Rerun, type Replay, type Session } from '../game/session';
import type { Registry } from '../rows/registry';
import { best, category, keep, medal, unranked, type Best, type Category, type Medals } from './records';
import { Run } from './run';
import type { LevelData } from '../rows/schema';
import { readReplay, TOO_LONG, type Shared } from '../rows/share';
import medals from '../../data/medals.json';

/** Times made from the bot's own runs by tools/medals.ts. */
export const MEDALS = medals as Record<string, Medals | undefined>;

/** "old" is your best run in this list before this one; "unranked" says why the run has no list; "kept" is false when a best time could not be stored in this browser. */
export interface Finished { time: number; kept: boolean; old: Pick<Best, 'time' | 'splits'> | null; medal: string | null; list: Category; unranked: string; style: string | null; valid: boolean; replay: Replay; splits: number[] }
/** Does the run come out the same when it is played again? It cannot if one of your own blocks was deleted on the way. */
function repeats(reg: Registry, replay: Replay, level: LevelData): boolean { try { return new Rerun(reg, replay, level).check(); } catch { return false; } }
export function finish(reg: Registry, s: Session, run: Run): Finished {
  const level = s.setup.level, reason = unranked(s), { list, style } = category(reg, level, s.begun.chosen, s.begun.body, reason !== ''), replay = s.replay(run.time);
  // The check simulates the run a second time from its start; it takes a fraction of a second.
  const valid = repeats(reg, replay, level), old = best(level.id, list, style), better = valid && !reason && (old === null || run.time < old.time);
  return { time: run.time, kept: !better || keep(level.id, list, style, run), old, medal: list === 'fixed stack' && !style ? medal(MEDALS[level.id], run.time) : null, list, unranked: reason, style, valid, replay, splits: run.splits };
}

/** Solution runs that ship with the levels, loaded only when needed. */
const files = import.meta.glob('../../data/solutions/*.json', { import: 'default' }) as Record<string, () => Promise<Best>>;
export const solution = async (level: string): Promise<Best | null> => (await files[`../../data/solutions/${level}.json`]?.()) ?? null;

/** The recording that came with a link. */
function runIn(s: Shared, level: LevelData): Replay {
  try { return readReplay(JSON.stringify({ ...(JSON.parse(s.run!) as Replay), level: level.id, body: s.body, stack: s.stack })); }
  catch (e) { throw new Error((e as Error).message === TOO_LONG ? 'The run in this link is too long, so there is no ghost to race.' : 'The run in this link is damaged, so there is no ghost to race until you copy the whole link again.', { cause: e }); }
}
/** Play a run that came with a link once, to know where its ghost has to be. "same" is false when it no longer ends where it did for the one who made it. */
export function ghostOf(reg: Registry, level: LevelData, s: Shared): Best & { same: boolean } {
  const replay = runIn(s, level), r = new Rerun(reg, replay, level), run = new Run(r.session);
  while (r.step()) run.tick();
  return { time: run.time, splits: run.splits, path: run.path, step: run.step, replay, same: r.same() };
}
