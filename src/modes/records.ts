/**
 * Which list a finished run belongs to, and the records themselves. The list follows from what was switched on, so there is nothing to choose
 * beforehand. Records stay in this browser. Before a time counts, its replay is simulated again and must end in exactly the same state.
 */
import type { Session, Replay } from '../game/session';
import type { Chosen, Registry } from '../rows/registry';
import type { LevelData } from '../rows/schema';
import { isOwn } from '../rows/own';

export const CATEGORIES = {
  glitchless: 'Glitchless', 'fixed stack': 'Fixed stack', 'open stack': 'Open stack', clip: 'Clip', 'open sliders': 'Open sliders', 'anything goes': 'Anything goes',
} as const;
export type Category = keyof typeof CATEGORIES;
export const CATEGORY_HELP: Record<Category, string> = {
  glitchless: 'Only the walking rules of this course.', 'fixed stack': 'Exactly the tricks this course was built for.', 'open stack': 'Any built-in tricks at their original values.',
  clip: 'Like open stack, plus going through walls, teleports and load tricks.', 'open sliders': 'Your own values and blocks.', 'anything goes': 'Time was turned back or the stack changed on the way. No ranking.',
};
/** Blocks of this family move you through walls or to other places. */
const CLIP_FAMILY = 'Void and clipping';
const same = (a: Chosen[], b: Chosen[]): boolean => a.length === b.length && a.every((c, i) => c.id === b[i]!.id && c.strength === b[i]!.strength && plain(c));
const plain = (c: Chosen): boolean => !c.morph?.t && Object.keys(c.edits ?? {}).length === 0;

export function category(reg: Registry, level: LevelData, chosen: Chosen[], body: string, touched: boolean): { list: Category; style: string | null } {
  const style = chosen.find((c) => reg.block(c.id).exclusive === 'style')?.id ?? null, rest = chosen.filter((c) => c.id !== style), fixed = (level.stack as Chosen[] | undefined) ?? [], clean = level.glitchless as Chosen[] | undefined;
  const list = ((): Category => {
    if (touched) return 'anything goes';
    if (body === (level.body ?? 'person')) { if (clean && same(rest, clean)) return 'glitchless'; if (same(rest, fixed)) return 'fixed stack'; }
    if (chosen.some((c) => !plain(c) || c.strength > 1 || isOwn(c.id))) return 'open sliders';
    return chosen.some((c) => reg.block(c.id).family === CLIP_FAMILY) ? 'clip' : 'open stack';
  })();
  return { list, style };
}

export interface Medals { gold: number; silver: number; bronze: number }
export interface Best { time: number; splits: number[]; /** x, y, z every sixth tick. */ path: number[]; step: number; replay: Replay }
const key = (level: string, list: string, style: string | null): string => `movementum-record-${level}-${list}${style ? `-${style}` : ''}`;
export const best = (level: string, list: string, style: string | null = null): Best | null => JSON.parse(localStorage.getItem(key(level, list, style)) ?? 'null') as Best | null;
export function keep(level: string, list: string, style: string | null, b: Best): void { localStorage.setItem(key(level, list, style), JSON.stringify(b)); }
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
