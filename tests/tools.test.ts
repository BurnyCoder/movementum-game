/** Morph, live label and links: they must leave known tricks exact and survive every pair of blocks. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadAll, root } from '../tools/data';
import { cataloguePage, formsPage } from '../tools/docs';
import { compile, newWorld } from '../src/rows/compile';
import { morph, switches } from '../src/rows/morph';
import { combine } from '../src/rows/own';
import { nearest } from '../src/rows/nearest';
import { checkBlock, type Block } from '../src/rows/schema';
import { pack, unpack } from '../src/rows/share';
import { step } from '../src/sim/schedule';
import { len } from '../src/sim/vec';
import { random } from '../src/finder/bot';
import { Rerun, Session, type Replay } from '../src/game/session';

const reg = loadAll(), blocks = reg.data.blocks;
const speedAfter = (b: Block | Block[], ticks: number): number => {
  const level = reg.expand({ id: 'x', name: 'x', spawn: { at: [0, 0.001, 0] }, pieces: [{ at: [0, -5, 0], size: [2000, 10, 2000] }] });
  const stack = reg.stack([{ id: 'base', strength: 1 }, ...[b].flat().map((own) => ({ id: own.id, strength: 1, own }))]), P = compile(stack, level), w = newWorld(P, stack, level);
  for (let i = 0; i < ticks; i++) step(P, w, { keys: i % 9 < 3 ? 0b11111 : 1, yaw: i / 50, pitch: 0 });
  return len(w.bodies[0]!.v);
};

describe('morph', () => {
  it('gives back both originals exactly at 0% and 100%', () => {
    for (let i = 0; i < blocks.length; i++) { const a = blocks[i]!, b = blocks[(i * 7 + 3) % blocks.length]!; expect(morph(a, b, 0)).toEqual(a); expect(morph(a, b, 1)).toEqual(b); }
  });
  it('stays valid and finite in between, for many pairs', () => {
    for (let i = 0; i < Math.min(blocks.length, 120); i++) for (const t of [0.3, 0.5, 0.8]) {
      const a = blocks[(i * 13) % blocks.length]!, b = blocks[(i * 29 + 5) % blocks.length]!, m = morph(a, b, t);
      expect(checkBlock({ ...m, sources: ['https://example.org'] }), `${a.id} → ${b.id}`).toEqual([]);
      expect(Number.isFinite(speedAfter(m, 60)), `${a.id} → ${b.id}`).toBe(true);
    }
  });
  it('turns a direction and blends a number', () => {
    const a = { ...reg.block('base'), id: 'a', units: undefined, rules: [{ form: 'pull', limit: 10, push: 'travel' }] } as Block, b = { ...a, id: 'b', rules: [{ form: 'pull', limit: '40 u/s', push: '-travel' }] } as Block;
    expect(morph(a, b, 0.5).rules).toEqual([{ form: 'pull', limit: 5.5, push: { of: 'travel', rotate: '90 deg' } }]);
  });
  it('switches actions and places at half way, because they are only on or off', () => {
    const plain = { ...reg.block('base'), id: 'a', rules: [{ form: 'pull', limit: 10 }] } as Block;
    for (const [form, rule] of [['action', { form: 'action', name: 'roll', time: 1 }], ['place', { form: 'place', when: 'press:use', to: [0, 5, 0] }]] as const) {
      const b = { ...plain, id: 'b', rules: [rule] } as unknown as Block, forms = (t: number): string[] => morph(plain, b, t).rules.map((r) => r.form);
      expect(forms(0.4)).toEqual(['pull']); expect(forms(0.6)).toEqual(['pull', form]);
      expect(switches(plain, b)).toContain(form === 'action' ? 'actions' : 'moves to another place');
    }
  });
  it('keeps the units of both games apart', () => {
    const a = { ...reg.block('base'), id: 'a', units: { w: 2 }, rules: [{ form: 'kick', add: '3 w + 0 * [flat speed]' }] } as Block, b = { ...a, id: 'b', units: { w: 5 } } as Block, m = morph(a, b, 0.5);
    const up = (x: Block): number => { const level = reg.expand({ id: 'x', name: 'x', spawn: { at: [0, 5, 0] }, pieces: [] }), stack = reg.stack([{ id: 'x', strength: 1, own: x }]), P = compile(stack, level), w = newWorld(P, stack, level); step(P, w, { keys: 0, yaw: 0, pitch: 0 }); return w.bodies[0]!.v.y; };
    expect(up(m)).toBeCloseTo((up(a) + up(b)) / 2, 6);
  });
});

describe('press into one block', () => {
  // A block with units of its own was once renamed only half: "u" stayed behind in formulas without a number, and names and sources were lost.
  it('gives a valid block that does the same, for every block that can be pressed', () => {
    for (const b of blocks.filter((x) => !x.exclusive)) {
      const m = combine(reg, [{ id: b.id, strength: 1 }], 'My mix');
      expect(checkBlock({ ...m, sources: ['https://example.org'] }), b.id).toEqual([]);
      expect(speedAfter(m, 30), b.id).toBe(speedAfter(b, 30));
    }
  });
  it('makes one block that does the same as three from different games', () => {
    const three = ['triple-jump-odyssey', 'dash', 'back-hop'].map((id) => reg.block(id)), m = combine(reg, three.map(({ id }) => ({ id, strength: 1 })), 'My mix');
    expect(three.filter((b) => b.units).length).toBeGreaterThan(1);
    expect(checkBlock({ ...m, sources: ['https://example.org'] })).toEqual([]);
    expect(speedAfter(m, 200)).toBe(speedAfter(three, 200)); expect(speedAfter(m, 200)).not.toBe(speedAfter([], 200));
  });
});

describe('live label', () => {
  it('recognises every block, or one that does the same', () => { for (const b of blocks) expect(nearest(blocks, b)!.distance, b.id).toBeLessThan(1e-6); });
  it('says what is different', () => {
    const b = structuredClone(reg.block('back-hop')), i = b.rules.findIndex((r) => r.form === 'pull');
    b.rules[i]!.push = { of: 'travel', rotate: '120 deg' };
    const n = nearest(blocks, b)!;
    expect(n.block.id).toBe('back-hop'); expect(n.text).toMatch(/^near .*120°/);
  });
});

describe('links', () => {
  const own: Block = { id: 'mine', name: 'Mine', game: 'home-made', family: 'My blocks', badge: 'model', plain: 'x', sources: [], rules: [{ form: 'kick', when: 'press:dash', axis: 'view', add: 9 }] };
  it('come back the same', async () => {
    const s = { v: 1 as const, level: 'playground', body: 'person', stack: [{ id: 'base', strength: 1 }, { id: 'mine', strength: 2, own, edits: { '0.add': 12 } }, { id: 'back-hop', strength: 1, morph: { to: 'surf', t: 0.4 } }] };
    const text = await pack(s);
    expect(text).toMatch(/^[\w-]+$/); expect(await unpack(text)).toEqual(s);
  });
  it('refuse broken or harmful content', async () => {
    const bad = async (x: unknown): Promise<unknown> => unpack(await pack(x as never));
    await expect(bad({ v: 2 })).rejects.toThrow();
    await expect(bad({ v: 1, level: 'playground', stack: [{ id: 'mine', strength: 1, own: { ...own, rules: [{ form: 'kick', add: 'fetch(1)' }] } }] })).rejects.toThrow(/broken/);
    const link = await bad({ v: 1, level: 'playground', stack: [{ id: 'mine', strength: 1, own: { ...own, sources: ['javascript:alert(1)', 'https://example.org'] } }] }) as { stack: { own: Block }[] };
    expect(link.stack[0]!.own.sources).toEqual(['https://example.org']);
  });
});

describe('replays', () => {
  it('repeat a run with slider changes, rewinds, saves and loads exactly', () => {
    const level = reg.level('playground')!, s = new Session(reg, { level, chosen: [{ id: 'base', strength: 1 }, { id: 'auto-hop', strength: 1 }], body: 'person' }), d = random(7);
    for (let i = 0; i < 1500; i++) {
      if (i === 200) s.save();
      if (i === 400) s.restack([{ id: 'base', strength: 1 }, { id: 'auto-hop', strength: 1 }, { id: 'back-hop', strength: 0.7, edits: { '0.limit': 3 } }]);
      if (i === 700) s.back(0.8);
      if (i === 900) s.load();
      s.tick({ keys: Math.floor(d() * 64), yaw: d() * 6, pitch: d() - 0.5 });
    }
    const r = JSON.parse(JSON.stringify(s.replay())) as Replay;
    expect(new Rerun(reg, r).check()).toBe(true);
    expect(new Rerun(reg, { ...r, commands: r.commands.slice(1) }).check()).toBe(false);
  });
});

describe('reference pages', () => {
  const stored = (f: string): string => readFileSync(join(root, 'docs', f), 'utf8').replaceAll('\r\n', '\n');
  it('match the code and the data (otherwise run: npm run docs)', () => { expect(stored('forms.md') === formsPage(reg)).toBe(true); expect(stored('catalogue.md') === cataloguePage(reg)).toBe(true); });
});
