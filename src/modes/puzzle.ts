/** Puzzles: a level, a few slots, a few blocks, and sometimes sliders that may be moved. Changing anything starts the attempt again. */
import type { Chosen } from '../rows/registry';
import type { LevelData } from '../rows/schema';

export interface PuzzleSlider { id: string; path: string; lo: number; hi: number; label: string; unit?: string; /** Where the slider stands when the block goes in, if not at the original value. */ start?: number }
export interface PuzzleData { chapter: string; slots: number; blocks: string[]; /** Sliders that may be moved; all others are locked. */ sliders?: PuzzleSlider[]; /** May the order of the blocks be changed? */ order?: boolean; tip?: string; /** Blocks that are in the slots at the beginning. */ start?: string[] }
export const puzzleOf = (l: LevelData | null): PuzzleData | null => (l?.puzzle as PuzzleData | undefined) ?? null;

/** The player's part of a stack: everything that the level itself does not switch on. */
export const picked = (l: LevelData, chosen: Chosen[]): Chosen[] => { const fixed = new Set(((l.stack as Chosen[] | undefined) ?? []).map((c) => c.id)); return chosen.filter((c) => !fixed.has(c.id)); };
/** A block as it goes into a slot: at its original strength, with the sliders of the puzzle at their starting values. */
export function fresh(p: PuzzleData, id: string): Chosen {
  const set = (p.sliders ?? []).filter((s) => s.id === id && s.start !== undefined && s.path !== 'strength').map((s) => [s.path, s.unit ? `${s.start} ${s.unit}` : s.start!]);
  return { id, strength: p.sliders?.find((s) => s.id === id && s.path === 'strength')?.start ?? 1, ...(set.length ? { edits: Object.fromEntries(set) } : {}) };
}
/** Why a stack is not allowed in this puzzle, or null. Used by the panel and by the test of every recorded solution. */
export function refuse(l: LevelData, chosen: Chosen[]): string | null {
  const p = puzzleOf(l)!, mine = picked(l, chosen);
  if (mine.length > p.slots) return `Only ${p.slots} ${p.slots === 1 ? 'slot' : 'slots'}`;
  for (const c of mine) {
    if (!p.blocks.includes(c.id)) return `${c.id} is not part of this puzzle`;
    if (c.own || c.morph) return 'No blocks of your own here';
    if (c.strength !== 1 && !p.sliders?.some((s) => s.id === c.id && s.path === 'strength')) return 'Strength is locked here';
    for (const s of p.sliders ?? []) if (s.id === c.id && s.start !== undefined && s.path !== 'strength' && !(s.path in (c.edits ?? {}))) return `The slider ${s.path} has no value`;
    for (const [path, v] of Object.entries(c.edits ?? {})) { const s = p.sliders?.find((x) => x.id === c.id && x.path === path), n = parseFloat(String(v)); if (!s) return `The slider ${path} is locked`; if (!(n >= s.lo - 1e-9 && n <= s.hi + 1e-9)) return `${s.label} must stay between ${s.lo} and ${s.hi}`; }
  }
  return null;
}
const KEY = 'movementum-solved';
export const solved = (): Set<string> => new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]);
export const markSolved = (id: string): void => localStorage.setItem(KEY, JSON.stringify([...solved().add(id)]));
