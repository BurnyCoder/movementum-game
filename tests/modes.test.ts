/** Lists, splits, records, ghosts and practice rooms: what is built around a run, and what the interface says about it. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAll } from '../tools/data';
import { stored } from '../tools/rerun';
import { Rerun, Session, type Replay } from '../src/game/session';
import { helped } from '../src/game/helpers';
import { change } from '../src/hands/demo';
import { keyBit } from '../src/forms/readings';
import { beginning, refuse } from '../src/modes/puzzle';
import { best, category, placeAt, unranked } from '../src/modes/records';
import { gap, Run } from '../src/modes/run';
import { finish, ghostOf } from '../src/modes/finish';
import { causeEdits, demoGhost, hasEdits, withEdits } from '../src/modes/practice';
import { flatLen } from '../src/sim/vec';
import { combine } from '../src/rows/own';
import { cleanBlock } from '../src/rows/share';
import { Registry, type Chosen } from '../src/rows/registry';
import type { Block, LevelData } from '../src/rows/schema';

const reg = loadAll(), blocks = reg.data.blocks, on = (...ids: string[]): Chosen[] => ids.map((id) => ({ id, strength: 1 })), forward = keyBit('forward');
/** 30 m of floor with a checkpoint and a goal: enough for a run of a few seconds. */
const lane: LevelData = {
  id: 'lane', name: 'Lane', mode: 'speedrun', spawn: { at: [0, 0.01, 0] }, floor: -50, stack: on('base'),
  pieces: [{ at: [0, -0.5, -40], size: [10, 1, 100] }, { at: [0, 1, -10], size: [10, 4, 2], zone: true, tags: ['checkpoint'] }, { at: [0, 1, -25], size: [10, 4, 2], zone: true, tags: ['goal'] }],
};
/** Run straight ahead to the goal, after standing still for some ticks with the key already down once. */
function ran(waits = 0): { s: Session; run: Run } { const s = new Session(reg, { level: lane, chosen: on('base'), body: 'person' }); return { s, run: drive(s, waits) }; }
function drive(s: Session, waits = 0): Run {
  const run = new Run(s);
  for (let i = 0; run.ended === null && i < 3000; i++) { s.tick({ keys: i === 0 || i > waits ? forward : 0, yaw: 0, pitch: 0 }); run.tick(); }
  return run;
}

let kept: Map<string, string>, full: boolean;
beforeEach(() => {
  kept = new Map(); full = false;
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new DOMException('full', 'QuotaExceededError'); kept.set(k, v); } });
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('the list of a run', () => {
  const hop = reg.level('course-hop')!, list = (l: LevelData, chosen: Chosen[], spoiled = false): string => category(reg, l, chosen, (l.body as string | undefined) ?? 'person', spoiled).list;
  it('is the fixed stack for the stack of the course, also when that is only walking', () => {
    for (const l of reg.data.levels.filter((x) => x.mode === 'speedrun' || x.mode === 'first run')) expect(list(l, l.stack as Chosen[]), l.id).toBe('fixed stack');
    expect(list(hop, hop.glitchless as Chosen[])).toBe('glitchless');
  });
  it('keeps teleports, walls and load tricks out of the open stack', () => {
    const with1 = (id: string): string => list(hop, [...(hop.stack as Chosen[]), ...on(id)]);
    for (const id of ['list-warp-second-life', 'displacer-opposing-force', 'same-hill-twice', 'leapfrog', 'ghost-tilt-skyrim', 'noclip-hl2']) expect(with1(id), id).toBe('clip');
    expect(with1('ducktap-half-life')).toBe('open stack');
  });
  it('is none after a rewind, with a helper or in slow motion, and says why', () => {
    const why = (x: object): string => unranked({ touched: false, helped: false, slowed: false, ...x });
    expect(list(hop, hop.stack as Chosen[], true)).toBe('anything goes');
    expect(why({})).toBe(''); expect(why({ touched: true })).toMatch(/turned back/); expect(why({ helped: true })).toMatch(/helper/); expect(why({ slowed: true })).toMatch(/slowed down/);
    const { s, run } = ran(); s.slowed = true;
    expect(finish(reg, s, run)).toMatchObject({ list: 'anything goes', medal: null, unranked: 'Time was slowed down.', valid: true }); expect(kept.size).toBe(0);
  });
  it('can still be found when an own block of the run was deleted on the way', () => {
    const other = new Registry(structuredClone(reg.data)), chosen = [...on('base'), { id: 'my-kick', strength: 1 }];
    other.add({ ...reg.block('dash'), id: 'my-kick' });
    const s = new Session(other, { level: lane, chosen, body: 'person' }), run = drive(s);
    other.remove('my-kick');
    expect(category(other, lane, chosen, 'person', false).list).toBe('open sliders'); expect(finish(other, s, run)).toMatchObject({ time: run.time, valid: false }); expect(kept.size).toBe(0);
  });
});

describe('splits', () => {
  it('show the difference to another run with its sign', () => {
    expect([gap(7.19, 7.51), gap(8, 7.5), gap(8, 8.001), gap(8, undefined)]).toEqual(['−0.32', '+0.50', '±0.00', '']);
  });
  it('are kept with the best run and handed to the next one', () => {
    const slow = ran(120), first = finish(reg, slow.s, slow.run);
    expect(first).toMatchObject({ list: 'fixed stack', valid: true, old: null, unranked: '' }); expect(first.splits).toHaveLength(1);
    const fast = ran(), second = finish(reg, fast.s, fast.run);
    expect(second.time).toBeLessThan(first.time); expect(second.old!.splits).toEqual(first.splits); expect(second.splits[0]).toBeLessThan(first.splits[0]!);
    expect(finish(reg, slow.s, slow.run).old!.time).toBe(second.time); // a slower run does not replace the best one
  });
  it('and the time are there even when the storage is full, and you are told', () => {
    const s = new Session(reg, { level: { ...lane, id: 'lane-full' }, chosen: on('base'), body: 'person' }), run = drive(s); full = true;
    expect(finish(reg, s, run)).toMatchObject({ time: run.time, valid: true, kept: false, old: null });
    expect(finish(reg, s, run)).toMatchObject({ kept: true, old: { time: run.time } }); // remembered until the page is closed, and this time there was nothing to store
  });
  it('are stored without the replay, and records from before that had one still open', () => {
    const key = 'movementum-record-course-hop-fixed stack', { s, run } = ran(), old = stored('course-hop')!;
    finish(reg, s, run); expect([...kept.values()].map((v) => Object.keys(JSON.parse(v) as object))).toEqual([['time', 'splits', 'path', 'step']]);
    kept.set(key, JSON.stringify(old)); const mine = best('course-hop', 'fixed stack')!;
    expect(mine.time).toBe(old.time); expect(placeAt(mine.path, mine.step, 1)).not.toBeNull();
  });
});

describe('a recording', () => {
  it('is known to have changed when it no longer ends where it did', () => {
    const { s, run } = ran(), replay = s.replay(run.time), shared = { v: 1 as const, level: lane.id, body: 'person', stack: replay.stack, run: JSON.stringify(replay) };
    expect(ghostOf(reg, lane, shared)).toMatchObject({ same: true, time: run.time });
    // The same keys with other rules, as after a change of the numbers in a later version.
    expect(ghostOf(reg, lane, { ...shared, stack: on('base-quake') }).same).toBe(false);
  });
});

describe('helpers', () => {
  const field: LevelData = { id: 'field', name: 'Field', spawn: { at: [0, 20, 0], speed: 10 }, floor: -1e4, pieces: [{ at: [0, -5, 0], size: [4000, 10, 4000] }] };
  const play = (h: { jump: boolean; turn: boolean }): { s: Session; jumps: number } => {
    const s = new Session(reg, { level: field, chosen: on('base-quake', 'bhop-quake'), body: 'person' }), keys = keyBit('jump') | keyBit('left');
    let yaw = 0, jumps = 0;
    for (let i = 0; i < 432; i++) { const x = helped(s, { keys, yaw, pitch: 0 }, h); yaw = x.yaw; s.tick(x); jumps += s.w.events.filter((e) => e.name === 'jump').length; }
    return { s, jumps };
  };
  const none = play({ jump: false, turn: false }), jump = play({ jump: true, turn: false }), both = play({ jump: true, turn: true });
  it('press jump on every landing and turn for more speed', () => {
    expect(none.jumps).toBeLessThan(2); expect(jump.jumps).toBeGreaterThan(4);
    expect(flatLen(both.s.w.bodies[0]!.v)).toBeGreaterThan(flatLen(jump.s.w.bodies[0]!.v) + 1);
  });
  it('take the ranking away but leave the recording exact', () => {
    expect([none.s.spoiled, jump.s.spoiled, both.s.spoiled]).toEqual([false, true, true]);
    expect(new Rerun(reg, JSON.parse(JSON.stringify(both.s.replay())) as Replay, field).check()).toBe(true);
    both.s.start(); expect(both.s.spoiled).toBe(false);
  });
});

describe('practice rooms', () => {
  it('take the cause back with the same slider changes as the control of the demo', () => {
    let rooms = 0;
    for (const b of blocks) {
      const edits = causeEdits(b), k = b.demo?.control;
      if (!edits) { expect(k?.set, b.id).toBeUndefined(); continue; }
      const by = structuredClone(b); change(by, k!.rule ?? 0, k!.set!);
      expect(reg.edited({ id: b.id, strength: 1, edits }), b.id).toEqual(by); rooms++;
    }
    expect(rooms).toBeGreaterThan(600);
  });
  it('give the trick back and leave other changes alone', () => {
    const edits = { '0.limit': 3, '0.push': null }, c: Chosen = { id: 'back-hop', strength: 1, edits: { '1.x': 5 } }, plain = withEdits(c, edits, true);
    expect(plain.edits).toEqual({ '1.x': 5, ...edits }); expect([hasEdits(c, edits), hasEdits(plain, edits)]).toEqual([false, true]);
    expect(withEdits(plain, edits, false)).toEqual(c);
  });
  it('have a ghost that can be seen for two seconds or more, also when the demo is over at once', () => {
    let move = 0;
    for (const b of blocks.filter((x) => x.demo)) {
      const { path, step } = demoGhost(reg, b);
      for (const t of [0, 1, 2]) expect(placeAt(path, step, t), `${b.id} after ${t} s`).not.toBeNull();
      if (path.some((x, i) => x !== path[i % 3])) move++;
    }
    expect(move).toBeGreaterThan(700); // a few tricks end where they begin
  }, 300_000);
});

describe('puzzles', () => {
  it('begin with a stack that is allowed, and with the blocks in the slots that the level names', () => {
    for (const l of reg.data.levels.filter((x) => x.puzzle)) expect(refuse(l, beginning(l)), l.id).toBeNull();
    expect(beginning(reg.level('puzzle-order')!).map((c) => c.id)).toEqual(['base', 'backwards-long-jump', 'platform-jump-galaxy']);
  });
});

describe('cards', () => {
  it('can name everything that a block needs', () => { for (const b of blocks) for (const id of b.needs ?? []) expect(reg.has(id) || reg.kinds.has(id), `${b.id}: ${id}`).toBe(true); });
  it('get only plain ids as needs from a link', () => {
    const block = (needs: unknown): Block => ({ ...reg.block('dash'), id: 'my-dash', needs } as Block);
    expect(cleanBlock(block(['dash', 7, null, '<b>', 'not-here'])).needs).toEqual(['dash', 'not-here']);
    for (const bad of [{ a: 1 }, 'dash', [], [{}]]) expect(cleanBlock(block(bad))).not.toHaveProperty('needs');
  });
  it('keep the needs of blocks that are pressed into one, except what is inside', () => {
    const needy = blocks.find((b) => b.needs?.includes('dash') && !b.exclusive)!, walls = reg.block('closing-walls');
    expect(combine(reg, on(needy.id, walls.id), 'Mix').needs).toEqual([...needy.needs!, ...walls.needs!]);
    expect(combine(reg, on(needy.id, 'dash'), 'Mix').needs ?? []).toEqual(needy.needs!.filter((id) => id !== 'dash'));
  });
});

/** The store of the interface runs without a page as long as it has a place for settings and a clock. */
const store = async (): Promise<typeof import('../src/ui/store')> => { vi.stubGlobal('window', { setTimeout: () => 0, location: { hash: '' } }); vi.stubGlobal('location', { hash: '' }); return import('../src/ui/store'); };

describe('a practice room', () => {
  it('opens only for a block with a demo, and speaks of the cause as our explanation', async () => {
    const st = await store(), lab = await import('../src/modes/lab'), several = blocks.find((b) => Object.keys(causeEdits(b) ?? {}).length > 1)!, none = blocks.find((b) => !b.demo)!;
    expect(lab.openLab(several.id)).toBe(true); expect(lab.openLab(none.id)).toBe(false); expect([st.mode.value, lab.labBlock.value]).toEqual(['lab', several.id]);
    lab.raceDemo(); expect(st.ghost.value).toMatchObject({ whose: 'the demo' }); lab.raceDemo(); expect(st.ghost.value).toBeNull();
    lab.toggleCause(); expect(lab.causeIsOrdinary()).toBe(true); expect(st.message.value).toMatch(/^Only what we name as the cause/);
    lab.toggleCause(); expect(lab.causeIsOrdinary()).toBe(false);
  });
});

describe('turning a block on', () => {
  it('names the block that it replaces', async () => {
    const st = await store(), quake = reg.block('base-quake').name;
    st.play(st.reg.level('playground')!, on('base'), 'person', 'sandbox');
    st.addBlock('dash'); expect(st.message.value).toBe(`${reg.block('dash').name} is on`);
    st.addBlock('base-quake'); expect(st.message.value).toBe(`${quake} is on and replaces ${reg.block('base').name}`);
    expect(st.chosen.value.map((c) => c.id)).toEqual(['base-quake', 'dash']);
  });
  it('says no in a puzzle, with the name of the block, and changes nothing', async () => {
    const st = await store(), l = st.reg.level('puzzle-gap')!;
    st.play(l, l.stack as Chosen[], 'person', 'puzzle');
    st.addBlock('dash'); expect(st.message.value).toBe(`${reg.block('dash').name} is not part of this puzzle`);
    expect(st.chosen.value).toEqual(l.stack);
    st.addBlock('wallrun-momentum'); expect(st.message.value).toMatch(/ is on$/);
  });
  it('keeps the old stack when the new one does not work', async () => {
    const st = await store();
    st.play(st.reg.level('playground')!, on('base'), 'person', 'sandbox');
    expect(st.setStack([...on('base'), { id: 'dash', strength: 1, edits: { '0.strength': '3 nonsense' } }])).toBe(false);
    expect(st.chosen.value).toEqual(on('base')); expect(st.message.value).toMatch(/nonsense/);
  });
});
