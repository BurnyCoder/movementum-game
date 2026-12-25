/** The experiments may not fail because of a typing mistake in what they change. These tests build every changed block and play none of them, so no result becomes known before the preregistered run. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { change, stageOf } from '../src/hands/demo';
import { loadAll, root } from '../tools/data';

type Review = Record<string, { rivals: string[]; add: { rule: number | string; set: Record<string, unknown>; why: string } | null }>;
const reg = loadAll(), review = JSON.parse(readFileSync(join(root, 'research', 'rival-review.json'), 'utf8')) as Review;

describe('experiment 2', () => {
  it('has one verdict per rival, only for blocks that exist', () => {
    expect(Object.entries(review).filter(([id, r]) => (reg.data.blocks.find((b) => b.id === id)?.rivals?.length ?? -1) !== r.rivals.length).map(([id]) => id)).toEqual([]);
  });
  it('can build every block with every rival, and each rival changes something', () => {
    const broken: string[] = [];
    for (const b of reg.data.blocks) for (const r of [...(b.rivals ?? []), ...(review[b.id]?.add ? [review[b.id]!.add!] : [])]) {
      const c = structuredClone(b);
      try { change(c, r.rule, r.set); stageOf(reg, c); if (JSON.stringify(c) === JSON.stringify(b)) broken.push(`${b.id}: "${r.why}" changes nothing`); } catch (e) { broken.push(`${b.id}: ${(e as Error).message}`); }
    }
    expect(broken).toEqual([]);
  }, 120_000);
});
