/** research/coverage.json says which block or world piece reproduces each researched trick. These tests keep the map complete and its names real. Whether a block really does the trick was judged by reading both, and no test can do that. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadAll, root } from '../tools/data';

interface Entry { blocks: string[]; pieces?: string[]; note?: string }
const read = <T>(file: string): T => JSON.parse(readFileSync(join(root, 'research', file), 'utf8')) as T;
const coverage = read<Record<'mechanics' | 'rows' | 'finds' | 'ideas' | 'catalogue', Record<string, Entry>>>('coverage.json');
const entries = Object.entries(coverage).flatMap(([section, all]) => Object.entries(all).map(([name, e]) => ({ at: `${section} / ${name}`, ...e })));

/** The keys of a list: the short name; the long name where short names repeat; and a number in the order of the file where long names repeat too. */
function keysOf<T>(list: T[], short: (x: T) => string, long: (x: T) => string): string[] {
  const same = (name: (x: T) => string, x: T, upTo = list.length) => list.slice(0, upTo).filter((y) => name(y) === name(x)).length;
  return list.map((x, i) => same(short, x) === 1 ? short(x) : same(long, x) === 1 ? long(x) : `${long(x)} ${same(long, x, i + 1)}`);
}

describe('coverage of the research', () => {
  it('names only blocks and world pieces that exist', () => {
    const { blocks, kinds } = loadAll().data, has = (list: { id: string }[]) => { const ids = new Set(list.map((x) => x.id)); return (id: string) => ids.has(id); };
    const isBlock = has(blocks), isPiece = has(kinds);
    expect(entries.flatMap((e) => [...e.blocks.filter((id) => !isBlock(id)), ...(e.pieces ?? []).filter((id) => !isPiece(id))].map((id) => `${e.at}: ${id}`))).toEqual([]);
  });
  it('has every researched mechanic', () => {
    const wanted = keysOf(read<{ id: string; family: string }[]>('mechanics.json'), (m) => m.id, (m) => `${m.id} (${m.family})`);
    expect(Object.keys(coverage.mechanics).sort()).toEqual(wanted.sort());
  });
  it('has every drafted row', () => {
    const wanted = keysOf(read<{ family: string; name: string; game: string }[]>('rows-draft.json'), (r) => `${r.family}: ${r.name}`, (r) => `${r.family}: ${r.name} (${r.game})`);
    expect(Object.keys(coverage.rows).sort()).toEqual(wanted.sort());
  });
  it('says why wherever nothing reproduces the trick', () => {
    expect(entries.filter((e) => !e.blocks.length && !e.pieces?.length && !e.note?.trim()).map((e) => e.at)).toEqual([]);
  });
});
