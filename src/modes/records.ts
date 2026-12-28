/**
 * Which list a finished run belongs to, and the records themselves. The list follows from what was switched on, so there is nothing to choose
 * beforehand. Records stay in this browser. Before a time counts, its replay is simulated again and must end in exactly the same state.
 */
import type { Session, Replay } from '../game/session';
import type { Chosen, Registry } from '../rows/registry';
import type { Block, LevelData } from '../rows/schema';
import { isOwn } from '../rows/own';
import { read, write } from '../game/storage';

export const CATEGORIES = {
  glitchless: 'Glitchless', 'fixed stack': 'Fixed stack', 'open stack': 'Open stack', clip: 'Clip', 'open sliders': 'Open sliders', 'anything goes': 'Anything goes',
} as const;
export type Category = keyof typeof CATEGORIES;
export const CATEGORY_HELP: Record<Category, string> = {
  glitchless: 'Only the walking rules of this course.', 'fixed stack': 'Exactly the tricks this course was built for.', 'open stack': 'Any built-in tricks at their original values.',
  clip: 'Like open stack, plus going through walls, teleports and load tricks.', 'open sliders': 'Your own values and blocks.', 'anything goes': 'Time was turned back or slowed down, the stack changed on the way, or a helper was on. No ranking.',
};
const same = (a: Chosen[], b: Chosen[]): boolean => a.length === b.length && a.every((c, i) => c.id === b[i]!.id && c.strength === b[i]!.strength && plain(c));
const plain = (c: Chosen): boolean => !c.morph?.t && Object.keys(c.edits ?? {}).length === 0;

/** Why a run has no ranking, in words; empty when it has one. */
export const unranked = (s: Pick<Session, 'touched' | 'helped' | 'slowed'>): string => [s.touched && 'Time was turned back or the stack changed on the way.', s.slowed && 'Time was slowed down.', s.helped && 'A helper from the settings pressed or turned for you.'].filter(Boolean).join(' ');

/** The block that ran, or undefined if it was an own one that has been deleted since. */
const blockOf = (reg: Registry, c: Chosen): Block | undefined => c.own ?? (reg.has(c.id) ? reg.block(c.id) : undefined);
/** The list of a run. "spoiled" means that it has no ranking, see above. */
export function category(reg: Registry, level: LevelData, chosen: Chosen[], body: string, spoiled: boolean): { list: Category; style: string | null } {
  const style = chosen.find((c) => blockOf(reg, c)?.exclusive === 'style')?.id ?? null, rest = chosen.filter((c) => c.id !== style), fixed = (level.stack as Chosen[] | undefined) ?? [], clean = level.glitchless as Chosen[] | undefined;
  const list = ((): Category => {
    if (spoiled) return 'anything goes';
    // The fixed stack comes first: medals belong to it, and some courses are built for nothing but the walking rules.
    if (body === (level.body ?? 'person')) { if (same(rest, fixed)) return 'fixed stack'; if (clean && same(rest, clean)) return 'glitchless'; }
    if (chosen.some((c) => !plain(c) || c.strength > 1 || isOwn(c.id))) return 'open sliders';
    return chosen.some((c) => blockOf(reg, c)?.clip) ? 'clip' : 'open stack';
  })();
  return { list, style };
}

export interface Medals { gold: number; silver: number; bronze: number }
/** A run to race against. */
export interface Ghost { time: number; splits: number[]; /** x, y, z every sixth tick. */ path: number[]; step: number }
/** A run that can also be played again, like those that ship with the levels. */
export interface Best extends Ghost { replay: Replay }
const key = (level: string, list: string, style: string | null): string => `movementum-record-${level}-${list}${style ? `-${style}` : ''}`;
/** Your best run in a list. A damaged record counts as none, so the next run replaces it. */
export function best(level: string, list: string, style: string | null = null): Ghost | null {
  const b = read<Ghost | null>(key(level, list, style), null);
  return b && Number.isFinite(b.time) && Array.isArray(b.path) ? b : null;
}
/** False when this browser did not store it. The replay is left out: nothing reads it from here, and it would be most of the text. */
export const keep = (level: string, list: string, style: string | null, { time, splits, path, step }: Ghost): boolean => write(key(level, list, style), { time, splits, path, step });
export const medal = (m: Medals | undefined, time: number): string | null => (!m ? null : time <= m.gold ? 'gold' : time <= m.silver ? 'silver' : time <= m.bronze ? 'bronze' : null);

/** Place of a recorded run at a time, between two stored points. */
export function placeAt(path: number[], step: number, time: number): { x: number; y: number; z: number } | null {
  const i = time / step, k = Math.floor(i) * 3, f = i - Math.floor(i);
  if (k < 0 || k + 5 >= path.length) return null;
  const at = (j: number): number => path[k + j]! + (path[k + 3 + j]! - path[k + j]!) * f;
  // Points far apart are a teleport: do not slide between them.
  return Math.hypot(path[k + 3]! - path[k]!, path[k + 4]! - path[k + 1]!, path[k + 5]! - path[k + 2]!) > 40 ? { x: path[k]!, y: path[k + 1]!, z: path[k + 2]! } : { x: at(0), y: at(1), z: at(2) };
}
export const checkpointsOf = (s: Session): number => s.level.pieces.filter((p) => p.tags?.includes('checkpoint')).length;
