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
import { renameUnits } from '../src/rows/units';
import { parse, UNITS } from '../src/forms/formula';
import { step } from '../src/sim/schedule';
import { len } from '../src/sim/vec';
import { random } from '../src/finder/bot';
import { Rerun, Session, type Replay } from '../src/game/session';

const reg = loadAll(), blocks = reg.data.blocks;
/** Uses the names of these units for other sizes, so that all of them need a new name. */
const clash = (units: Block['units'] = {}): Record<string, number> => Object.fromEntries(Object.entries(units).map(([k, v]) => [k, v + 1]));
/** What a formula is worth when every reading is 0. */
const worth = (v: unknown, units: Block['units']): number => parse(String(v), { reading: () => () => 0, history: () => () => 0 }, units)(null);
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
  it('reads numbers and angles as the simulation does', () => {
    const half = (x: object, y: object, units?: Block['units']): Block => { const a = { ...reg.block('base'), id: 'a', units, rules: [x] } as Block, m = morph(a, { ...a, id: 'b', rules: [y] } as Block, 0.5); expect(checkBlock({ ...m, sources: ['https://example.org'] })).toEqual([]); return m; };
    expect(half({ form: 'pull', limit: '1e3' }, { form: 'pull', limit: 2000 }, { e: 7 }).rules[0]!.limit).toBe(1500); // 1e3 is a thousand, not 1 e cubed
    const slope = half({ form: 'pull', limit: '6e1/t' }, { form: 'pull', limit: 20 }, { e: 7, t: 2 }); expect(worth(slope.rules[0]!.limit, slope.units)).toBe(25);
    const turn = (rotate: string): object => ({ form: 'turn', toward: { of: 'travel', rotate } });
    expect(half(turn('10 deg'), turn('30 deg')).rules[0]!.toward).toEqual({ of: 'travel', rotate: '20 deg' });
    for (const sum of ['1 rad + 10 deg', '[steer] * 40 deg']) expect(half(turn(sum), turn('30 deg')).rules[0]!.toward).toEqual({ blend: [[{ of: 'travel', rotate: sum }, 0.5], [{ of: 'travel', rotate: '30 deg' }, 0.5]] });
    expect(half({ form: 'pull', limit: 5, relativeTo: 'ground' }, { form: 'pull', limit: 5, relativeTo: 'touched' }).rules).toHaveLength(2); // two things that move have no middle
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
  // A unit may be called like a direction, a choice, a fact or a function. Only the unit gets a new name; whatever else has the same letters stays.
  it('renames a unit only where a formula reads it', () => {
    const units = { up: 2, travel: 3, flat: 4, slide: 5, min: 6, e: 7, w: 8 };
    const b: Block = { ...reg.block('base'), id: 'my-names', units, controls: { combine: 'flat', forward: '2 w', times: 'min(1 min, 2)' },
      things: { ball: { aim: { of: 'travel', rotate: '1 travel' }, look: 'e', goesOff: ['slide'], speed: '1e3 e', rules: [{ form: 'kick', axis: 'up', add: '1 up' }] } },
      rules: [
        { form: 'kick', when: 'press:jump', axis: 'up', add: '1 up + 1e3 e', if: ['action:slide', ['[mem:up] > 1 up', '!in:e']], mutes: { up: '1 up' } } as Block['rules'][number],
        { form: 'kick', parts: [{ axis: '-up', add: 'up' }, { axis: { blend: [['up', '1 up'], ['travel', 'min(1 travel, 2)']] }, floor: 'w' }] },
        { form: 'pull', measure: 'flat', push: { of: { past: 'travel', ago: '1 travel' }, mirror: 'up', tilt: '1 flat' }, limit: '4 w/up2' },
        { form: 'kick', axis: { past: { of: 'up', rotate: '1 up' } as never, ago: 0.1 }, add: null, parts: null }, { form: 'action', name: 'up', mutes: null }, { form: 'place', search: null, offset: null },
        { form: 'place', target: 'search', search: ['up', '-travel'], offset: ['up', '2 up'] },
      ] };
    const m = renameUnits(b, clash(units));
    expect(m.units).toEqual({ upq: 2, travelq: 3, flatq: 4, slideq: 5, minq: 6, eq: 7, wq: 8 });
    expect(m.controls).toEqual({ combine: 'flat', forward: '2 wq', times: 'min(1 minq, 2)' });
    expect(m.things).toEqual({ ball: { aim: { of: 'travel', rotate: '1 travelq' }, look: 'e', goesOff: ['slide'], speed: '1e3 eq', rules: [{ form: 'kick', axis: 'up', add: '1 upq' }] } });
    expect(m.rules).toEqual([
      { form: 'kick', when: 'press:jump', axis: 'up', add: '1 upq + 1e3 eq', if: ['action:slide', ['[mem:up] > 1 upq', '!in:e']], mutes: { up: '1 upq' } },
      { form: 'kick', parts: [{ axis: '-up', add: 'upq' }, { axis: { blend: [['up', '1 upq'], ['travel', 'min(1 travelq, 2)']] }, floor: 'wq' }] },
      { form: 'pull', measure: 'flat', push: { of: { past: 'travel', ago: '1 travelq' }, mirror: 'up', tilt: '1 flatq' }, limit: '4 wq/upq2' },
      { form: 'kick', axis: { past: { of: 'up', rotate: '1 upq' }, ago: 0.1 }, add: null, parts: null }, { form: 'action', name: 'up', mutes: null }, { form: 'place', search: null, offset: null },
      { form: 'place', target: 'search', search: ['up', '-travel'], offset: ['up', '2 upq'] },
    ]);
  });
  // Every word of the whole trick data becomes the name of a unit that nobody uses. Then no word may change, in any trick.
  it('leaves all other words alone, in every trick', () => {
    const own = new Set(blocks.flatMap((b) => Object.keys(b.units ?? {}))), words = [...new Set(JSON.stringify(blocks).match(/[a-zA-Z]+/g))].filter((w) => !own.has(w) && !(w in UNITS) && w !== 'none' && !w.endsWith('q')); // new names end in q and must be free
    expect(words).toEqual(expect.arrayContaining(['up', 'travel', 'flat', 'min', 'slide', 'ground']));
    for (const b of blocks) {
      const units = { ...b.units, ...Object.fromEntries(words.map((w) => [w, 7])) };
      expect({ ...renameUnits({ ...b, units }, clash(units)), units: b.units }, b.id).toEqual({ ...renameUnits(b, clash(b.units)), units: b.units });
    }
  });
  it('mixes and morphs blocks whose unit is called like a direction', () => {
    const own = loadAll(), kick = (id: string, up: number): Block => ({ ...reg.block('base'), id, name: id, units: { up }, rules: [{ form: 'kick', when: 'press:jump', axis: 'up', add: '3 up' }] }), a = kick('my-a', 2), b = kick('my-b', 5);
    own.add(a); own.add(b);
    expect(checkBlock(a)).toEqual([]); expect(checkBlock(combine(own, [{ id: 'my-a', strength: 1 }, { id: 'my-b', strength: 1 }], 'My mix'))).toEqual([]); expect(checkBlock(morph(a, b, 0.5))).toEqual([]);
  });
  // New names were once made by adding letters without looking: the "w" of a third game got the name that an earlier mix had already given away.
  it('keeps all units apart when a mix is mixed or morphed again', () => {
    const own = loadAll(), kick = (id: string, axis: string, w: number): Block => ({ ...reg.block('base'), id, name: id, units: { w }, rules: [{ form: 'kick', tag: id, when: 'press:jump', axis, add: '1 w + [flat speed]' }] });
    const sizes = (b: Block): number[] => b.rules.map((r) => worth(r.add, b.units));
    own.add(kick('my-a', 'up', 2)); own.add(kick('my-b', 'ahead', 5));
    const once = combine(own, [{ id: 'my-a', strength: 1 }], 'My mix'); own.add(once);
    expect(sizes(combine(own, [{ id: once.id, strength: 1 }, { id: 'my-b', strength: 1 }], 'My second mix'))).toEqual([2, 5]);
    const half = morph(own.block('my-a'), own.block('my-b'), 0.5), third = kick('my-c', 'up', 11), held: Block = { ...half, rules: [{ form: 'kick', tag: 'my-c', when: 'press:jump', axis: 'up', add: '1 wq + [flat speed]' }] };
    expect(half.units).toEqual({ w: 2, wq: 5 }); expect(sizes(morph(held, third, 0.5))).toEqual([(5 + 11) / 2]);
  });
  it('gives a new name only to a unit that means something else in the other block', () => {
    const b = { ...reg.block('base'), units: { w: 2, t: 3, wq: 5 }, rules: [{ form: 'pull', limit: '4 w/t', baseBelow: '1 wq' }] } as Block;
    expect(renameUnits(b, { w: 2, t: 3 })).toEqual(b);
    expect(renameUnits(b, { w: 1, t: 3 })).toMatchObject({ units: { wqq: 2, t: 3, wq: 5 }, rules: [{ limit: '4 wqq/t', baseBelow: '1 wq' }] });
    const a = { ...b, id: 'a', units: { w: 2, t: 1 }, rules: [{ form: 'hit', where: 'wall', bounce: 2, if: ['[time] > 0 w'] }] } as Block;
    expect(morph(a, { ...a, id: 'b', units: { w: 2, t: 3 } }, 0.5).rules).toEqual(a.rules);
  });
  // In a stack one block can turn the rules of another down, key factors multiply, and the last tick rate counts. A mix once forgot all three.
  it('moves like the stack it is made of', () => {
    const own = loadAll(), add = (id: string, x: Partial<Block>): Block => { const b: Block = { ...reg.block('base'), id, name: id, units: undefined, rules: [], ...x }; own.add(b); return b; };
    const wind = add('my-wind', { rules: [{ form: 'pull', tag: 'wind push', push: 'side', baseBelow: 30 }] }), still = add('my-still', { replaces: { 'wind push': 0.25 } }), calm = add('my-calm', { replaces: { 'wind push': 0.5 } });
    const twice = add('my-twice', { controls: { times: 2 } }), half = add('my-half', { controls: { times: 0.5 } }), slow = add('my-slow', { rules: [{ form: 'clock', rate: 60 }, { form: 'pull', push: 'keys', limit: 9, baseBelow: 3 }] }), fast = add('my-fast', { rate: 125 }), mute = add('my-mute', { replaces: { clock: 0 } }); // a tick rate stays when its rule is switched off
    const both = (...l: Block[]): Block => combine(own, l.map((b) => ({ id: b.id, strength: 1 })), 'My mix'), crouch = [reg.block('crouch-jump-half-life-2'), reg.block('c-tap-tf2')];
    for (const l of [[wind, still], [still, wind], [wind, still, calm], [twice, half], [slow, fast], [fast, slow], [slow, mute], [mute, slow], [fast, slow, mute], [slow, mute, fast], crouch]) {
      const m = both(...l), names = l.map((b) => b.id).join(' + ');
      expect(checkBlock({ ...m, sources: ['https://example.org'] }), names).toEqual([]); expect(speedAfter(m, 60), names).toBeCloseTo(speedAfter(l, 60), 9);
    }
    expect(speedAfter([wind, both(still, calm)], 60)).toBeCloseTo(speedAfter([wind, still, calm], 60), 9);
    expect(speedAfter([wind, still], 60)).not.toBeCloseTo(speedAfter([wind], 60), 3); expect(speedAfter([slow, fast], 60)).not.toBeCloseTo(speedAfter([slow], 60), 3);
  });
  // "w" has no digit and no bracket, so it was once taken for a direction.
  it('blends two numbers that are only a unit', () => {
    const a = { ...reg.block('base'), id: 'a', units: { w: 2 }, rules: [{ form: 'pull', limit: 'w' }] } as Block, b = { ...a, id: 'b', units: { t: 4 }, rules: [{ form: 'pull', limit: 't' }] } as Block;
    const m = morph(a, b, 0.5);
    expect(worth(m.rules[0]!.limit, m.units)).toBeCloseTo(3);
  });
  // A block with units of its own was once renamed only half: "u" stayed behind in formulas without a number, and names and sources were lost.
  it('gives a valid block that does the same, for every block that can be pressed', () => {
    // The first block does nothing, but it uses the names of all units for other sizes.
    const own = loadAll(); own.add({ ...reg.block('base'), id: 'my-units', units: clash(Object.assign({}, ...blocks.map((b) => b.units))), rules: [] });
    for (const b of blocks.filter((x) => !x.exclusive)) {
      const m = combine(own, [{ id: 'my-units', strength: 1 }, { id: b.id, strength: 1 }], 'My mix');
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
