/**
 * Cards, puzzle tips and signs tell the player which key to press, by its default letter (src/game/input.ts). The simulation never reads these
 * texts, so a wrong letter stays silent: the player presses it and nothing happens. Here every key a text names is compared with the keys that
 * the rules behind it listen to.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_KEYS } from '../src/game/input';
import { type Key } from '../src/forms/vocabulary';
import { puzzleOf } from '../src/modes/puzzle';
import type { Chosen } from '../src/rows/registry';
import type { Block, LevelData } from '../src/rows/schema';
import { loadAll } from '../tools/data';

const reg = loadAll(), { blocks, levels } = reg.data;
/** Every walking ruleset reads these through its "controls", so there is no rule to look for. */
const WALKING: Key[] = ['forward', 'back', 'left', 'right'];
/** Keys that the texts call by a word instead of a letter. */
const WORDS: Record<string, Key> = { Space: 'jump', Shift: 'sprint', 'left mouse': 'fire', 'right mouse': 'alt', 'second mouse': 'alt' };
/** The letter on the key: KeyE is E. */
const LETTERS = Object.fromEntries((Object.entries(DEFAULT_KEYS) as [Key, string[]][]).flatMap(([key, codes]) => codes.filter((c) => c.startsWith('Key')).map((c) => [c.slice(3), key])));

/**
 * The keys a text names, each with the word it uses. A capital letter that stands alone is a key, except in names such as F-Zero. A letter that no key of the body has, such as P, gives undefined.
 * Upper and lower case count: "Space" is the key, "climbs into space" is not.
 */
const named = (text: string): [string, Key | undefined][] => [
  ...[...text.matchAll(/(?<![\w'’-])[A-Z](?![\w'’-])/g)].map(([letter]): [string, Key | undefined] => [letter, LETTERS[letter]]),
  ...Object.entries(WORDS).filter(([word]) => new RegExp(`\\b${word}\\b`).test(text)),
];
/** The keys that rules, thrown things or the walking of a block listen to: "press:use", "key:use", "[since:release:use]", and the events that only the load and pause keys raise. */
function heard(b: Block): Key[] {
  const text = JSON.stringify([b.rules, b.things, b.controls]), keys = [...text.matchAll(/\b(?:key|press|release):(\w+)/g)].map((m) => m[1] as Key);
  return [...keys, ...(/"load"|:load\b/.test(text) ? ['load' as const] : []), ...(/"(pause|resume)"|:(pause|resume)\b/.test(text) ? ['pause' as const] : [])];
}
/** What the hands of a block's demo press. */
const pressed = (b: Block): Key[] => (b.demo?.hands.steps ?? []).flatMap((s) => [...(s.hold ?? []), ...(s.tap ?? []), ...(s.when ?? []).flatMap((w) => w.hold), ...(s.seek?.keys ?? []).flat()]);
/** Names in a text, without those that one of the blocks hears. */
const deaf = (text: string, ids: string[], more: Key[] = []): string[] => {
  const keys = new Set([...WALKING, ...more, ...ids.flatMap((id) => heard(reg.block(id)))]);
  return named(text).filter(([, key]) => !key || !keys.has(key)).map(([word]) => word);
};
/** A key called only by its role ("press Use") tells a newcomer nothing, and Alt is another key of the keyboard. */
const NO_LETTER = /\bAlt\b|\b(?:press|hold|with|click|tap) (?:Use|Fire|Dash|Swap|Load)\b|\bthe (?:use|load|dash|swap|pause) key\b(?! \()|^(?:Use|Fire) [a-z]+s\b/i;

/** The blocks a text of a level speaks about: its own, those that zones hand out, and in a puzzle the blocks that solve it. The other offered cards do not count: a wrong one may well hear the wrong key. */
const blocksOf = (l: LevelData): string[] => [...((l.solution ?? l.stack) as Chosen[]).map((c) => c.id), ...l.pieces.flatMap((p) => p.gives ?? [])];
/** All texts of a level that can name a key. The sign of the sandbox about the keys of the menus is left out: those are no keys of the body. */
const textsOf = (l: LevelData): string[] => [puzzleOf(l)?.tip, ...l.pieces.flatMap((p) => [p.label, p.hint])].filter((t): t is string => !!t && !t.startsWith('Tab: '));

describe('keys named in the texts', () => {
  it('are heard by the rules of the card', () => {
    const wrong = blocks.flatMap((b) => { const w = deaf(`${b.plain} ${b.how ?? ''}`, [b.id, ...(b.demo?.on ? [b.demo.on] : [])], pressed(b)); return w.length ? [`${b.id}: ${w.join(', ')}`] : []; });
    expect(wrong).toEqual([]);
  });
  it('are heard by a block of the level', () => {
    const wrong = levels.flatMap((l) => textsOf(l).flatMap((t) => { const w = deaf(t, blocksOf(l)); return w.length ? [`${l.id}: ${w.join(', ')} in "${t}"`] : []; }));
    expect(wrong).toEqual([]);
  });
  it('have a letter and not only a role', () => {
    const texts = [...blocks.flatMap((b) => [b.plain, b.how ?? ''].map((t) => [b.id, t])), ...levels.flatMap((l) => textsOf(l).map((t) => [l.id, t]))];
    expect(texts.filter(([, t]) => NO_LETTER.test(t!)).map(([id, t]) => `${id}: ${t}`)).toEqual([]);
  });
});
