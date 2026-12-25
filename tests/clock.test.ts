/** Time and bookkeeping in the simulation. Each test pins down a fault that one of the reviews of 2026-12-25 found (reports/reviews/2026-12-25-audit-of-the-game.md). */
import { describe, expect, it } from 'vitest';
import { step } from '../src/sim/schedule';
import { copyWorld } from '../src/sim/snapshot';
import { len } from '../src/sim/vec';
import type { StackBlock } from '../src/rows/compile';
import type { Block, LevelData, PieceData, RuleData, ThingData } from '../src/rows/schema';
import type { World } from '../src/sim/types';
import { keyBit } from '../src/forms/readings';
import { checkRule } from '../src/rows/schema';
import { Timing } from '../src/game/aids';
import { refit } from '../src/game/session';
import { runDemo } from '../src/hands/demo';
import { loadAll } from '../tools/data';
import { flat, make, push } from './helpers';

const air = (pieces: PieceData[] = []): LevelData => ({ ...flat([], [0, 100, 0]), pieces: [{ at: [0, -500, 0], size: [1, 1, 1] }, ...pieces] });
const rules = (...r: RuleData[]): StackBlock => ({ rules: r });
const FIRE = keyBit('fire'), JUMP = keyBit('jump'), CROUCH = keyBit('crouch');
/** Runs n ticks; keys may depend on the number of the tick. */
const go = (s: ReturnType<typeof make>, n: number, keys: (i: number) => number = () => 0): World => { for (let i = 0; i < n; i++) step(s.P, s.w, { keys: keys(i), yaw: 0, pitch: 0 }); return s.w; };
const box = (at: [number, number, number], r: RuleData[] = []): PieceData => ({ at, size: [1, 1, 1], loose: { mass: 80, rules: r } });

describe('blasts and saved-up time', () => {
  const mine = (on: 'self' | 'both'): StackBlock => ({ rules: [{ form: 'memory', when: 'press:fire', name: 'n', add: 1, then: ['throw:mine'] }], things: { mine: { speed: 0, from: 0.5, fuse: 0, goesOff: ['fuse'], rules: [{ form: 'kick', on, axis: 'up', add: 5 }] } as unknown as ThingData } });
  const saved: StackBlock = rules({ form: 'clock', bank: 24, spend: 24, hold: ['key:crouch'] });
  const speeds = (held: number): number[] => {
    const s = make([mine('both'), saved], air([box([2, 101, 0])]));
    go(s, 40, (i) => (i === 1 ? FIRE : 0) | (i >= 2 && i < 2 + held ? CROUCH : 0));
    return s.w.bodies.map((b) => b.v.y);
  };
  it('push every body once, however much time was saved up', () => {
    const [player, loose] = speeds(0);
    expect(player).toBeCloseTo(5, 6); expect(loose).toBeCloseTo(5, 6);
    for (const held of [5, 24]) expect(speeds(held)).toEqual([player, loose]);
  });
});

describe('times of N ticks last N ticks, whenever they start', () => {
  /** Counts how often a rule ran that lasts for a while after a key press, for many moments of that press. */
  const counts = (rate: number, r: RuleData[]): Set<number> => {
    const s = make([{ rate, rules: r }], air()), seen = new Set<number>();
    for (let from = 0; from < 150; from++) { const before = s.w.bodies[0]!.mem.n ?? 0; go(s, 23 + (from % 3), (i) => (i === 0 ? JUMP : 0)); seen.add((s.w.bodies[0]!.mem.n ?? 0) - before); }
    return seen;
  };
  it('for "lasts"', () => {
    expect([...counts(120, [{ form: 'memory', when: 'press:jump', lasts: 0.1, name: 'n', add: 1 }])]).toEqual([12]);
    expect([...counts(60, [{ form: 'memory', when: 'press:jump', lasts: 0.05, name: 'n', add: 1 }])]).toEqual([3]);
  });
  it('for actions', () => {
    const r: RuleData[] = [{ form: 'action', when: 'press:jump', name: 'boost', longest: 0.1 }, { form: 'memory', slot: 'landing', if: ['action:boost'], name: 'n', add: 1 }];
    expect([...counts(120, r)]).toEqual([12]); expect([...counts(100, r)]).toEqual([10]);
    expect([...counts(120, [{ ...r[0]!, beside: true }, r[1]!])]).toEqual([12]);
  });
  it('for conditions such as [since:press:jump] < 0.1', () => {
    expect([...counts(120, [{ form: 'memory', slot: 'landing', if: ['[since:press:jump] < 0.1'], name: 'n', add: 1 }])]).toEqual([12]);
  });
});

describe('slow motion', () => {
  const slow = (world: number): StackBlock => rules({ form: 'clock', world });
  const fall: RuleData = { form: 'pull', slot: 'before move', measure: 'down', push: 'down', baseBelow: 10 };
  it('slows loose things like everything else', () => {
    const drop = (world: number): number => { const s = make([slow(world)], air([box([5, 100, 0], [fall])])); const y = s.w.bodies[1]!.p.y; go(s, 120); return y - s.w.bodies[1]!.p.y; };
    expect(drop(1)).toBeCloseTo(5.04, 1); expect(drop(0.5)).toBeCloseTo(1.26, 1);
  });
  const bomb = (more: object): StackBlock => ({ rules: [{ form: 'memory', when: 'press:fire', name: 'n', add: 1, then: ['throw:bomb'] }], things: { bomb: { speed: 10, from: 0.5, fuse: 0.5, goesOff: ['fuse'], rules: [], ...more } as unknown as ThingData } });
  it('slows fuses, so that a bomb goes off at the same place', () => {
    const flight = (world: number): number => { const s = make([slow(world), bomb({})], air()); let far = 0; go(s, 2); for (let i = 0; i < 400; i++) { go(s, 1, () => FIRE); for (const q of s.w.projectiles) far = Math.max(far, len({ x: q.p.x, y: 0, z: q.p.z })); if (i > 3 && !s.w.projectiles.length) break; } return far; };
    expect(flight(0.5)).toBeCloseTo(flight(1), 0); expect(flight(1)).toBeGreaterThan(4);
  });
  it('leaves a sticky bomb where it stuck on a moving wall', () => {
    for (const world of [1, 0.5, 0.1]) {
      const s = make([slow(world), bomb({ sticks: true, fuse: 'none', goesOff: ['button'], speed: 200 })], air([{ at: [0, 101, -4], size: [6, 6, 1], motion: { by: [8, 0, 0], every: 8, shape: 'triangle' } }]));
      go(s, 30, (i) => (i === 1 ? FIRE : 0));
      const q = s.w.projectiles[0]!, wall = (): number => s.w.movers[0]!.offset.x, a = [q.p.x, wall()];
      expect(q.stuckTo).toBeGreaterThanOrEqual(0);
      go(s, 100);
      // Things follow one tick behind the walls.
      expect(s.w.projectiles[0]!.p.x - a[0]!).toBeCloseTo(wall() - a[1]!, 1); expect(wall() - a[1]!).toBeGreaterThan(0.1);
    }
  });
});

describe('small print of the rules', () => {
  it('a rule on its own clock is used as often as its clock says, also when that is more than once per tick', () => {
    for (const rate of [30, 60, 100, 200]) { const s = make([{ rate, rules: [{ form: 'kick', every: 0.01, axis: 'up', add: 1 }] }], air()); go(s, rate); expect(s.w.bodies[0]!.v.y).toBeGreaterThan(98.5); expect(s.w.bodies[0]!.v.y).toBeLessThan(100.5); }
  });
  it('writing a neutral value out changes nothing: drag below the limit', () => {
    const v = (more: object): number => { const s = make([rules({ form: 'pull', measure: 'flat', push: 'facing', limit: 30, drag: 0.02, ...more })], air()); push(s.w, 0, 0, -200); go(s, 60); return -s.w.bodies[0]!.v.z; };
    expect(v({})).toBeGreaterThan(9); expect(v({ baseBelow: 0 })).toBe(v({}));
  });
  it('a refused change leaves nothing behind, neither in the stored driving speed nor in payments still to come', () => {
    const brake: RuleData = { form: 'kick', when: 'press:jump', axis: 'facing', add: -4, keepIf: ['speed', 'up'] };
    for (const [r, body] of [[brake, { stores: 'drive' as const }], [{ ...brake, spread: 0.1 }, {}]] as const) {
      const s = make([{ rules: [r], body }], air()); push(s.w, 0, 0, -400); s.w.bodies[0]!.drive = 10;
      go(s, 30, (i) => (i === 1 ? JUMP : 0));
      expect(-s.w.bodies[0]!.v.z).toBeCloseTo(10, 6);
    }
  });
  it('being squeezed out by a force respects its largest push', () => {
    const top = (largest: number): number => { const s = make([rules({ form: 'spring', target: 'overlap', result: 'force', stiffness: 4000, largest })], air([{ at: [0, 101, 0.55], size: [4, 4, 1] }])); go(s, 1); return len(s.w.bodies[0]!.v); };
    expect(top(1000)).toBeGreaterThan(1); expect(top(0.5)).toBeCloseTo(0.5, 6);
  });
  it('throwing something can be heard', () => {
    const s = make([{ rules: [{ form: 'memory', when: 'press:fire', name: 'n', add: 1, then: ['throw:ball'] }, { form: 'memory', when: 'throw', name: 'heard', add: 1 }], things: { ball: { speed: 10 } as unknown as ThingData } }], air());
    go(s, 5, (i) => (i === 1 ? FIRE : 0));
    expect(s.w.bodies[0]!.mem.heard).toBe(1);
  });
  it('each block reads its numbers with its own units, whatever is switched on after it', () => {
    const a: StackBlock = { units: { w: 1 }, rules: [], controls: { side: '5 w' } }, b: StackBlock = { units: { w: 0.15 }, rules: [], controls: { forward: '10 w' } };
    const s = make([a, b], air());
    expect(s.P.controls.side({} as never)).toBeCloseTo(5, 9); expect(s.P.controls.forward({} as never)).toBeCloseTo(1.5, 9); expect(s.P.controls.back({} as never)).toBeCloseTo(1.5, 9);
  });
  it('a look back of more than the 6 seconds that are stored is refused', () => {
    expect(() => make([rules({ form: 'memory', name: 'm', set: 'past([height], 10)' })], air())).toThrow(/6 seconds/);
  });
});

/** The second look, at the repairs themselves. */
describe('strength above 1', () => {
  it('goes on shrinking a slowed clock or a share, and never turns it round', () => {
    for (const strength of [0.5, 1, 1.5, 2, 3]) {
      const s = make([{ strength, rules: [{ form: 'clock', world: 0.25, moving: 0.25 }, { form: 'hit', whenStuck: 0.25 }] }], air()), k = strength;
      go(s, 1);
      expect(s.w.pace).toBeCloseTo(k <= 1 ? 1 - 0.75 * k : 0.25 ** k, 9);
    }
    const still = make([{ strength: 2, rules: [{ form: 'clock', world: 0, moving: 0 }] }], air()); push(still.w, 0, 0, -200); go(still, 60);
    expect(still.w.pace).toBe(0); expect(still.w.bodies[0]!.p.z).toBe(0);
  });
  it('goes on shrinking a wished speed, and raises one linearly', () => {
    const times = (t: number, strength: number): number => make([{ strength, rules: [], controls: { times: t } }], air()).P.controls.times[0]!({} as never);
    expect(times(0.25, 2)).toBeCloseTo(0.0625, 9); expect(times(0, 2)).toBe(0); expect(times(3, 2)).toBeCloseTo(5, 9); expect(times(0.25, 0.5)).toBeCloseTo(0.625, 9);
  });
  it('never makes a body that is stuck run backwards', () => {
    const s = make([{ strength: 2, rules: [{ form: 'hit', whenStuck: 0 }] }], air([{ at: [0, 101, 0], size: [4, 4, 4] }])); push(s.w, 0, 0, -200); go(s, 1);
    expect(s.w.bodies[0]!.v.z).toBeCloseTo(0, 9);
  });
});

describe('everybody has a clock of their own', () => {
  const floor: PieceData = { at: [0, 99.5, 0], size: [40, 1, 40] };
  it('riders keep up with what carries them, however slowly either of them moves', () => {
    const ride: RuleData = { form: 'carry', giver: 'ground', as: 'moves you', sideways: 1 }, fall: RuleData = { form: 'pull', slot: 'before move', measure: 'down', push: 'down', baseBelow: 10 };
    for (const [world, moving] of [[1, 1], [0.5, 1], [0.5, 0.5], [1, 0.25], [0.1, 0.1]] as const) {
      const s = make([{ rules: [{ form: 'clock', world, moving }, { form: 'ground', probe: 0.05 }, ride] }], { ...air([{ ...floor, motion: { by: [8, 0, 0], every: 8, shape: 'triangle' } }, box([3, 100.5, 0], [fall, ride, { form: 'ground', probe: 0.05 }])]), spawn: { at: [0, 100.002, 0] } });
      go(s, 30); const [me, crate] = s.w.bodies as [World['bodies'][0], World['bodies'][0]], a = [me.p.x, crate.p.x, s.w.movers[0]!.offset.x];
      go(s, 90); const far = s.w.movers[0]!.offset.x - a[2]!;
      expect(far, `${world} ${moving}`).toBeGreaterThan(0.05);
      expect(s.w.bodies[0]!.p.x - a[0]!, `you at ${world} ${moving}`).toBeCloseTo(far, 1);
      expect(s.w.bodies[1]!.p.x - a[1]!, `the crate at ${world} ${moving}`).toBeCloseTo(far, 1);
    }
  });
  it('saved-up steps are spent one after the other, not all in one moment', () => {
    // A push that lasts a tenth of a second gives 12 steps, whether time was saved or not; the same for an action and a cooldown.
    const r: RuleData[] = [{ form: 'clock', bank: 24, spend: 24, hold: ['key:crouch'] }, { form: 'kick', when: 'press:jump', lasts: 0.1, axis: 'up', add: 1 }, { form: 'memory', cooldown: 0.05, name: 'n', add: 1 }];
    const run = (held: number): number[] => { const s = make([rules(...r)], air()); go(s, 60, (i) => (i >= 10 && i < 10 + held ? CROUCH : 0) | (i >= 10 + held ? JUMP : 0)); return [s.w.bodies[0]!.v.y, s.w.bodies[0]!.mem.n!]; };
    for (const held of [5, 24]) expect(run(held)).toEqual(run(0));
  });
  it('a jump in the middle of saved-up steps does not keep you from landing again in the same burst', () => {
    const r: RuleData[] = [{ form: 'clock', bank: 24, spend: 24, hold: ['key:crouch'] }, { form: 'ground', probe: 0.05 }, { form: 'pull', slot: 'before move', measure: 'down', push: 'down', baseBelow: 100 }, { form: 'kick', when: 'press:jump', if: ['standing'], axis: 'up', keep: 0, add: 2, then: ['jump'] }];
    const s = make([rules(...r)], { ...air([floor]), spawn: { at: [0, 100.002, 0] } }); go(s, 5);
    expect(s.w.bodies[0]!.standing).toBe(true);
    go(s, 25, (i) => (i < 24 ? CROUCH : JUMP)); // 25 steps at once: up and down again takes 0.04 s, or 5 of them
    expect(s.w.bodies[0]!.standing).toBe(true);
  });
  it('times of loose things pass as slowly as the things move', () => {
    const wait = (world: number): number => {
      const s = make([rules({ form: 'clock', world })], air([box([5, 100, 0], [{ form: 'kick', if: ['[time] > 0.2'], axis: 'up', add: 1, uses: 1 }, { form: 'kick', if: ['[time] > 0.1'], axis: '-side', add: 1, uses: 1, spread: 0.1 }])]));
      let at = -1; for (let i = 0; i < 400 && at < 0; i++) { go(s, 1); if (s.w.bodies[1]!.v.y > 0) at = i; }
      return at;
    };
    expect(wait(0.5)).toBeCloseTo(2 * wait(1), -1);
    const spread = (world: number): number => { const s = make([rules({ form: 'clock', world })], air([box([5, 100, 0], [{ form: 'kick', axis: 'side', add: 1, uses: 1, spread: 0.1 }])])); go(s, 12); return s.w.bodies[1]!.v.x; };
    expect(spread(1)).toBeCloseTo(1, 1); expect(spread(0.5)).toBeCloseTo(0.5, 1);
  });
  it('real speed is measured on your own clock', () => {
    const s = make([rules({ form: 'clock', moving: 0.25 }, { form: 'hit', readBack: 1 })], air([{ at: [2, 101, 0], size: [1, 10, 400] }])); push(s.w, 40, 0, -400); // 1 m/s against the wall, 10 along it
    go(s, 600);
    expect(-s.w.bodies[0]!.v.z).toBeCloseTo(10, 3);
  });
});

describe('small print of the rules, second look', () => {
  it('bodies that store one driving speed keep what an explosion or a payment over time gives them forwards', () => {
    const drive = { stores: 'drive' as const }, blast: ThingData = { speed: 0, from: 0.5, fuse: 0, goesOff: ['fuse'], rules: [{ form: 'kick', axis: 'facing', add: 5 }] } as unknown as ThingData;
    const s = make([{ body: drive, rules: [{ form: 'memory', when: 'press:fire', name: 'n', add: 1, then: ['throw:mine'] }], things: { mine: blast } }], air()); go(s, 10, (i) => (i === 1 ? FIRE : 0));
    expect(-s.w.bodies[0]!.v.z).toBeCloseTo(5, 6);
    const p = make([{ body: drive, rules: [{ form: 'kick', when: 'press:fire', axis: 'facing', add: 5, spread: 0.05 }] }], air()); go(p, 20, (i) => (i === 1 ? FIRE : 0));
    expect(-p.w.bodies[0]!.v.z).toBeCloseTo(5, 6);
  });
  it('settings that an event starts last as many steps as they say', () => {
    for (const rate of [60, 120]) {
      const s = make([{ rate, rules: [{ form: 'clock', when: 'press:jump', lasts: 0.1, world: 0.5 }] }], air()); let slow = 0;
      for (let i = 0; i < 60; i++) { go(s, 1, () => (i === 5 ? JUMP : 0)); if (s.w.pace !== 1) slow++; }
      expect(slow).toBe(rate / 10);
    }
  });
  it('a rule on its own clock keeps to it inside a time span, in two slots and in its grace time', () => {
    const n = (r: object, keys: (i: number) => number, ticks: number): number => { const s = make([{ rate: 120, rules: [{ form: 'memory', name: 'n', add: 1, ...r }] }], air()); go(s, ticks, keys); return s.w.bodies[0]!.mem.n ?? 0; };
    expect(n({ when: 'press:jump', lasts: 1, every: 0.1 }, (i) => (i === 5 ? JUMP : 0), 200)).toBe(10);
    expect(n({ slot: ['friction', 'landing'], every: 0.1 }, () => 0, 120)).toBe(10);
    // Twice per step, for as long as the key is down and 5 steps longer.
    expect(n({ every: 1 / 240, if: ['key:jump'], late: 5 / 120 }, (i) => (i < 10 ? JUMP : 0), 60)).toBe(30);
  });
  it('a change of the stack while an explosion waits does not stop the game', () => {
    const bomb: StackBlock = { rules: [{ form: 'memory', when: 'press:fire', name: 'n', add: 1, then: ['throw:mine'] }], things: { mine: { speed: 0, from: 0.5, fuse: 0, goesOff: ['fuse'], most: 1, tooMany: 'oldest goes off', rules: [{ form: 'kick', axis: 'up', add: 5 }] } as unknown as ThingData } };
    const level = air(), s = make([bomb], level); go(s, 3, (i) => (i % 2 ? FIRE : 0)); go(s, 1, () => FIRE);
    s.w.blasts.push({ p: s.w.bodies[0]!.p, hit: s.w.bodies[0]!.p, thing: 0, owner: 0, strength: 0, direct: -1, feltByYou: false, feltByThings: false });
    const empty = make([rules()], level), w = refit(empty.P, empty.stack, level, s.w);
    expect(() => { step(empty.P, w, { keys: 0, yaw: 0, pitch: 0 }); }).not.toThrow(); expect(w.blasts).toEqual([]);
  });
  it('speed can be measured against the wind, the ground and what carried you last', () => {
    const drag: RuleData = { form: 'pull', slot: 'force', measure: 'speed', limit: 0, shareAbove: 5, relativeTo: 'wind' };
    const s = make([rules(drag)], { ...air(), wind: [7, 0, 0] }); go(s, 600);
    expect(s.w.bodies[0]!.v.x).toBeCloseTo(7, 3);
    const belt = make([rules({ form: 'ground', probe: 0.05 }, { ...drag, relativeTo: 'ground' })], { ...air([{ at: [0, 99.5, 0], size: [400, 1, 40], flow: { dir: [1, 0, 0], speed: 3 } }]), spawn: { at: [0, 100.002, 0] } }); go(belt, 600);
    expect(belt.w.bodies[0]!.v.x).toBeCloseTo(3, 3);
    expect(checkRule({ ...drag, relativeTo: 'ground' })).toEqual([]);
  });
  it('settings that would do nothing are refused with a reason', () => {
    expect(checkRule({ form: 'kick', on: 'other', add: 1 })[0]).toMatch(/thrown/);
    expect(checkRule({ form: 'kick', on: 'other', add: 1 }, {}, true)).toEqual([]);
    for (const extra of [{ then: ['jump'] }, { uses: 1 }, { cooldown: 1 }, { keepIf: ['speed', 'up'] }, { every: 1 }, { when: 'jump' }]) expect(checkRule({ form: 'kick', add: 1, ...extra }, {}, true)[0]).toMatch(/thrown/);
    expect(checkRule({ form: 'carry', giver: 'anchor' })[0]).toMatch(/cannot be/);
  });
  it('a direction of the past is one wherever it stands', () => {
    const turned = (axis: unknown): number => { const s = make([rules({ form: 'kick', when: 'press:jump', axis, keep: 0, add: 10 } as unknown as RuleData)], air()); push(s.w, 40, 0, 0); go(s, 60); s.w.bodies[0]!.v = { x: 0, y: 0, z: -1 }; go(s, 2, () => JUMP); return s.w.bodies[0]!.v.x; };
    const past = { past: 'travel', ago: 0.2 };
    for (const axis of [past, { of: past, flat: true }, { blend: [[past, 1], ['up', 0]] }]) expect(turned(axis), JSON.stringify(axis)).toBeCloseTo(10, 6);
    expect(() => make([rules({ form: 'kick', axis: { of: { past: 'travel', ago: 9 } } } as unknown as RuleData)], air())).toThrow(/6 seconds/);
  });
  it('a sticky bomb stays where it stuck, also on a crate that is carried', () => {
    const ride: RuleData = { form: 'carry', giver: 'ground', as: 'moves you', sideways: 1 }, fall: RuleData = { form: 'pull', slot: 'before move', measure: 'down', push: 'down', baseBelow: 10 };
    const s = make([{ rules: [{ form: 'memory', when: 'press:fire', name: 'n', add: 1, then: ['throw:bomb'] }], things: { bomb: { speed: 100, from: 0.5, sticks: true, goesOff: ['button'], rules: [] } as unknown as ThingData } }],
      { ...air([{ at: [0, 99.5, 0], size: [400, 1, 40], flow: { dir: [1, 0, 0], speed: 3 } }, box([0, 100.95, -3], [fall, ride, { form: 'ground', probe: 0.05 }])]), spawn: { at: [0, 100.002, 0] } });
    go(s, 5, (i) => (i === 1 ? FIRE : 0)); const q = s.w.projectiles[0]!, crate = (): number => s.w.bodies[1]!.p.x, gap = q.p.x - crate();
    expect(q.stuckTo).toBeGreaterThanOrEqual(0); const from = crate(); go(s, 240);
    expect(crate() - from).toBeGreaterThan(5); expect(s.w.projectiles[0]!.p.x - crate()).toBeCloseTo(gap, 1);
  });
  it('one program can serve two worlds: a step reads only the world it is given', () => {
    // A plate far below you rises and sinks. Time is halved while it is near, so every step asks where it is.
    const level: LevelData = { ...air([{ at: [0, 89.5, 0], size: [4, 1, 4], motion: { by: [0, 8, 0], every: 4, shape: 'triangle' } }]) }, stack = [rules({ form: 'clock', if: ['[above ground] < 5'], world: 0.5 })];
    const a = make(stack, level), alone = make(stack, level); let near = 0;
    for (let i = 0; i < 400; i++) {
      go(alone, 1); go(a, 1); if (a.w.pace < 1) near++;
      if (i % 7 === 0) { const ahead = copyWorld(a.w); for (let j = 0; j < 100; j++) step(a.P, ahead, { keys: 0, yaw: 0, pitch: 0 }); }
      expect(a.w.pieceTime).toBe(alone.w.pieceTime);
    }
    expect(near).toBeGreaterThan(50); expect(near).toBeLessThan(350);
  });
  it('amounts per use instead of per second work for turning and springs too', () => {
    const at = (rate: number, r: RuleData): World['bodies'][0] => { const s = make([{ rate, rules: [r] }], air()); push(s.w, 0, 0, -400); s.w.bodies[0]!.anchor = { x: 0, y: 103, z: 0 }; go(s, 1); return s.w.bodies[0]!; };
    const turn: RuleData = { form: 'turn', toward: 'side', rate: 0.1, clock: 'tick' }, rope: RuleData = { form: 'spring', target: 'anchor', stiffness: 2, clock: 'tick' };
    for (const r of [turn, rope]) expect(at(30, r).v.x + at(30, r).v.y).toBeCloseTo(at(120, r).v.x + at(120, r).v.y, 6);
    expect(at(60, turn).v.x).toBeCloseTo(10 * Math.sin(0.1), 6);
  });
  it('pressing a key on the way up does not lift you off the ground you follow', () => {
    // You rise at 0.5 m/s over a level floor that holds on to feet up to 0.4 m above it.
    const off = (keys: (i: number) => number): number => {
      const s = make([rules({ form: 'ground', probe: 0.01, snapDown: 0.4, liftOff: 100 })], { ...air([{ at: [0, 99.5, 0], size: [40, 1, 40] }]), spawn: { at: [0, 100.002, 0] } }); let n = 0;
      go(s, 2); for (let i = 0; i < 60; i++) { s.w.bodies[0]!.v = { x: 0, y: 5, z: 0 }; go(s, 1, () => keys(i)); if (!s.w.bodies[0]!.standing) n++; }
      return n;
    };
    expect(off(() => 0)).toBe(0); expect(off((i) => (i % 2 ? FIRE : 0))).toBe(0);
  });
});

/** The third look, at the second round of repairs. */
describe('strength above 1, third look', () => {
  const at = (strength: number, r: RuleData, v = 400): World['bodies'][0] => { const s = make([{ strength, rules: [r] }], air()); push(s.w, 0, 0, -v); go(s, 1); return s.w.bodies[0]!; };
  it('a kick that takes speed away never turns you round, and one that adds goes on', () => {
    const left = (strength: number, r: object): number => -at(strength, { form: 'kick', axis: 'facing', ...r }).v.z; // from 10 m/s
    for (const [k, share] of [[0.5, 0.7], [1, 0.4], [2, 0.16]] as const) expect(left(k, { keep: 0.4 }), `keep 0.4 at ${k}`).toBeCloseTo(10 * share, 9);
    for (const k of [1, 1.5, 2, 3]) expect(left(k, { keep: 0 }), `keep 0 at ${k}`).toBeCloseTo(0, 9);
    expect(left(2, { add: 3 })).toBeCloseTo(16, 9); expect(left(2, { floor: 12 })).toBeCloseTo(14, 9);
    expect(left(2, { keep: 0, add: 3 })).toBeCloseTo(6, 9); // sets the speed anew in every step: twice 3
    expect(left(2, { add: -3 })).toBeCloseTo(4.9, 9); // 7 tenths, and again
    expect(left(2, { ceiling: 5 })).toBeCloseTo(5, 9); // only a limit
    expect(left(1, { keep: -1 })).toBeCloseTo(-10, 9); expect(left(2, { keep: -1 })).toBeCloseTo(-20, 9); // where turning round is what the rule does, it does it harder
    const back = make([{ strength: 2, rules: [{ form: 'kick', axis: 'facing', keep: 0.5 }] }], air()); push(back.w, 0, 0, 400); go(back, 1); expect(back.w.bodies[0]!.v.z).toBeCloseTo(2.5, 9);
  });
  it('nor does a blast that wipes your old speed', () => {
    const thing = (strength: number): number => {
      const s = make([{ strength, rules: [{ form: 'memory', when: 'press:fire', name: 'n', add: 1, then: ['throw:mine'] }], things: { mine: { speed: 0, from: 0.5, fuse: 0, goesOff: ['fuse'], rules: [{ form: 'blast', damage: 0, keep: 0.5 }] } as unknown as ThingData } }], air());
      go(s, 1); push(s.w, 0, 0, -400); go(s, 5, (i) => (i === 0 ? FIRE : 0)); return -s.w.bodies[0]!.v.z;
    };
    expect(thing(1)).toBeCloseTo(5, 9); expect(thing(2)).toBeCloseTo(2.5, 9); expect(thing(3)).toBeCloseTo(1.25, 9);
  });
  it('a stored value that is set is stored as it is, at every strength', () => {
    for (const strength of [0.001, 0.5, 1, 1.5, 2, 3]) {
      const s = make([{ strength, rules: [{ form: 'memory', name: 'flag', set: 1 }, { form: 'memory', name: 'until', when: 'press:jump', set: '[time] + 1.5' }] }], air()), seen: number[] = [];
      for (let i = 0; i < 6; i++) { go(s, 1, () => (i === 3 ? JUMP : 0)); seen.push(s.w.bodies[0]!.mem.flag!); }
      expect(seen, `${strength}`).toEqual([1, 1, 1, 1, 1, 1]); expect(s.w.bodies[0]!.mem.until).toBeCloseTo(4 / 120 + 1.5, 9);
    }
  });
  it('a stored value that shrinks never swings, and one that is filled fills faster', () => {
    const run = (strength: number, r: object, n = 1): number => { const s = make([{ strength, rules: [{ form: 'memory', name: 'm', ...r }] }], air()); s.w.bodies[0]!.mem.m = 8; go(s, n); return s.w.bodies[0]!.mem.m!; };
    expect(run(1, { keep: 0.5 })).toBe(4); expect(run(2, { keep: 0.5 })).toBeCloseTo(2, 9); expect(run(0.5, { keep: 0.5 })).toBe(6); expect(run(2, { keep: 0 })).toBe(0);
    expect(run(2, { leakShare: 100 }, 5)).toBeGreaterThan(0); // 100 per second is five sixths per step
    expect(run(2, { add: 1 })).toBe(10); expect(run(2, { fill: 120 })).toBeCloseTo(10, 9); expect(run(2, { leak: 1200 })).toBe(0);
  });
  it('a stored value beyond the limits of a rule of hardly any strength is hardly touched', () => {
    const run = (strength: number): number => { const s = make([{ strength, rules: [{ form: 'memory', name: 'm', largest: 2 }] }], air()); s.w.bodies[0]!.mem.m = 7; go(s, 1); return s.w.bodies[0]!.mem.m!; };
    expect(run(1)).toBe(2); expect(run(2)).toBe(2); expect(run(1e-6)).toBeCloseTo(7, 4); expect(run(0.5)).toBeCloseTo(4.5, 9);
  });
  it('a block that brings its own jump can jump at every strength', () => {
    const fall: RuleData = { form: 'pull', slot: 'before move', if: ['!standing'], measure: 'down', push: 'down', baseBelow: 20 }, jump = (add: number): RuleData => ({ form: 'kick', tag: 'jump', when: 'tick', if: ['standing', 'key:jump'], axis: 'up', keep: 0, add, then: ['jump'] });
    const height = (strength: number): number => {
      const s = make([rules({ form: 'ground', probe: 0.05 }, fall, jump(5)), { strength, replaces: { jump: 0 }, rules: [jump(10)] }], { ...air([{ at: [0, 99.5, 0], size: [40, 1, 40] }]), spawn: { at: [0, 100.002, 0] } });
      let top = 0; go(s, 5); for (let i = 0; i < 120; i++) { go(s, 1, () => (i < 1 ? JUMP : 0)); top = Math.max(top, s.w.bodies[0]!.p.y - 100); } return top;
    };
    expect(height(0)).toBeCloseTo(0.6, 0); expect(height(1)).toBeCloseTo(2.5, 0);
    expect(height(0.999)).toBeCloseTo(height(1), 1); expect(height(0.5)).toBeCloseTo(height(0), 1); expect(height(0.75)).toBeGreaterThan(1.2);
  });
});

describe('everybody has a clock of their own, third look', () => {
  const ride: RuleData = { form: 'carry', giver: 'ground', as: 'moves you', sideways: 1 }, stand: RuleData = { form: 'ground', probe: 0.05 };
  const belt: LevelData = { ...air([{ at: [0, 99.5, 0], size: [400, 1, 40], flow: { dir: [1, 0, 0], speed: 6 } }]), spawn: { at: [0, 100.002, 0] } };
  it('a belt carries you as far while your own time stands still, and while you catch up', () => {
    for (const moving of [0, 0.05, 1, 5, 'if([mem:n] - 5 * floor([mem:n] / 5) = 4, 5, 0)']) {
      const s = make([rules({ form: 'memory', slot: 'input', name: 'n', add: 1 }, { form: 'clock', moving }, stand, ride)], belt); go(s, 5); const from = s.w.bodies[0]!.p.x; go(s, 120);
      expect(s.w.bodies[0]!.p.x - from, `${moving}`).toBeCloseTo(6, 2); expect(len(s.w.bodies[0]!.v), `${moving}`).toBeCloseTo(0, 9);
    }
  });
  it('what carries you along a corner between two slopes does not become your own speed', () => {
    const slope = (side: number): PieceData => ({ at: [2.2 * side, 101, 0], size: [8, 1, 4000], roll: 50 * side }), stream: PieceData = { zone: true, at: [0, 102, 0], size: [8, 12, 4000], flow: { dir: [0, 0, -1], speed: 3 }, rules: [{ form: 'carry', giver: 'zone', sideways: 1 }] };
    for (const moving of [1, 0.5, 0.05]) {
      const s = make([rules({ form: 'clock', moving }, { form: 'pull', slot: 'before move', measure: 'down', push: 'down', baseBelow: 20 })], { ...air([slope(1), slope(-1), stream]), spawn: { at: [0, 103, 0] } });
      go(s, 360); expect(Math.abs(s.w.bodies[0]!.v.z), `${moving}`).toBeLessThan(0.01); expect(-s.w.bodies[0]!.p.z, `${moving}`).toBeCloseTo(9, 0);
    }
  });
  it('slow motion after an event lasts as long as it says while saved-up time is still unspent', () => {
    for (const spend of [1, 2]) for (const held of [0, 24, 60]) {
      const s = make([rules({ form: 'clock', bank: 24, spend, hold: ['key:crouch'] }, { form: 'clock', when: 'press:jump', lasts: 0.1, world: 0.5 })], air()); let slow = 0;
      for (let i = 0; i < 140; i++) { go(s, 1, () => (i >= 5 && i < 5 + held ? CROUCH : 0) | (i === 5 + held ? JUMP : 0)); if (s.w.pace < 1) slow++; }
      expect(slow, `spend ${spend}, held ${held}`).toBe(12);
    }
  });
  it('a time span that is started again while it runs has no gap, and one that is started all the time does begin', () => {
    const paces = (when: string[], delay = 0): number[] => {
      const s = make([rules({ form: 'memory', slot: 'input', name: 'n', add: 1 }, { form: 'memory', slot: 'end', if: when, name: 'z', add: 1, then: ['x:go'] }, { form: 'clock', when: 'x:go', lasts: 0.1, delay, world: 0.5 })], air());
      return Array.from({ length: 60 }, () => go(s, 1).pace);
    };
    for (const [when, delay] of [[['[mem:n] > 0'], 0], [['[mem:n] - 5 * floor([mem:n] / 5) = 0'], 0], [['[mem:n] > 0'], 0.05]] as const) {
      const p = paces([...when], delay), first = p.indexOf(0.5); expect(first, `${when} ${delay}`).toBeGreaterThan(0); expect(first).toBeLessThan(16); expect(p.slice(first).every((x) => x === 0.5), p.join(' ')).toBe(true);
    }
    const n = make([rules({ form: 'memory', slot: 'input', name: 'n', add: 1, then: ['x:go'] }, { form: 'memory', when: 'x:go', delay: 0.05, lasts: 0.1, name: 'ran', add: 1 })], air()); go(n, 60);
    expect(n.w.bodies[0]!.mem.ran).toBeGreaterThan(50);
  });
  it('your own clock stands still while time is held, also when no more of it can be saved', () => {
    const time = (r: RuleData, keys: (i: number) => number, n: number): number => { const s = make([rules(r, { form: 'memory', slot: 'end', name: 't', set: '[time]' }, { form: 'memory', slot: 'end', name: 'own', add: 1 })], air()); go(s, n, keys); const m = s.w.bodies[0]!.mem; expect(m.t).toBeCloseTo(m.own! / 120, 6); return m.t!; };
    expect(time({ form: 'clock', bank: 24, hold: ['key:crouch'] }, (i) => (i < 60 ? CROUCH : 0), 100)).toBeCloseTo(40 / 120, 6);
    expect(time({ form: 'clock', bank: 1, hold: ['cos([time] / [dt] * 180 deg) > 0'] }, () => 0, 100)).toBeCloseTo(50 / 120, 6);
    for (const strength of [0.2, 0.3, 1.3]) { // only whole steps can be saved
      const s = make([{ strength, rules: [{ form: 'clock', bank: 24, spend: 24, hold: ['key:crouch'] }] }], air()); go(s, 60, (i) => (i < 40 ? CROUCH : 0));
      expect(s.w.bank).toBe(0); expect(Number.isInteger(Math.round(s.w.yourTime * 120 * 1e6) / 1e6)).toBe(true); expect(s.w.yourTime).toBeLessThanOrEqual(s.w.time);
    }
  });
  it('the wind and the thing you hold are slowed down with the world', () => {
    for (const world of [1, 0.5, 0.1]) {
      const wind = make([rules({ form: 'clock', world, moving: world }, { form: 'carry', giver: 'wind', as: 'moves you', sideways: 1 })], { ...air(), wind: [8, 0, 0] }); go(wind, 121); // the pace is known after the first step
      expect(wind.w.bodies[0]!.p.x, `wind at ${world}`).toBeCloseTo(8 * world, 0);
      const s = make([rules({ form: 'clock', world }, { form: 'carry', giver: 'held', as: 'moves you', sideways: 1 })], air([box([2, 100, 0])])); go(s, 2); s.w.bodies[0]!.held = 1; s.w.bodies[1]!.v = { x: 1, y: 0, z: 0 };
      const a = s.w.bodies.map((b) => b.p.x); go(s, 120); const d = s.w.bodies.map((b, i) => b.p.x - a[i]!); expect(d[1], `the thing at ${world}`).toBeCloseTo(world, 1); expect(d[0], `you at ${world}`).toBeCloseTo(d[1]!, 2);
    }
  });
  it('a change that is paid out over time keeps its pace when the clock of the world changes in between', () => {
    const s = make([rules({ form: 'clock', world: 'if([time] > 0.5, 0.1, 1)' })], air([box([5, 100, 0], [{ form: 'kick', axis: 'side', add: 10, uses: 1, spread: 1 }])]));
    go(s, 120); expect(s.w.bodies[1]!.v.x).toBeCloseTo(10 * s.w.pieceTime, 1); expect(s.w.bodies[1]!.v.x).toBeLessThan(6);
    go(s, 700); expect(s.w.bodies[1]!.v.x).toBeCloseTo(10, 6);
  });
  it('holding time does not make you faster on a rail', () => {
    // On a level rail gravity pays nothing. Only when you get on is all your speed turned along it, the falling speed of that moment too.
    const rail: PieceData = { shape: 'rail', at: [0, 100, 0], path: [[0, 0, 0], [0, 0, -200]] };
    const speed = (hold: string): number => { const s = make([rules({ form: 'clock', bank: 1, hold: [hold] }, { form: 'pull', slot: 'before move', measure: 'down', push: 'down', baseBelow: 20 }, { form: 'spring', target: 'path', result: 'position', letsGoAt: 0.6 })], { ...air([rail]), spawn: { at: [0, 100, -1] } }); push(s.w, 0, 0, -200); go(s, 1200); return len(s.w.bodies[0]!.v); };
    const free = speed('[time] < 0'); expect(free).toBeCloseTo(5, 2); expect(speed('cos([time] / [dt] * 180 deg) > 0')).toBeCloseTo(free, 9);
  });
});

describe('small print of the rules, third look', () => {
  it('a demonstration can measure a time', () => {
    const reg = loadAll(), b = reg.data.blocks[0]!;
    for (const [read, value] of [['time', 1.2], ['ground time', 1.2]] as const) expect(runDemo(reg, { ...b, id: 'waits', demo: { on: 'base', seconds: 1.2, hands: { steps: [{}] }, read } } as unknown as Block).value, read).toBeCloseTo(value, 1);
  });
  it('a rule on its own clock keeps to it when its time span is started again, and when it is faster than a step', () => {
    const n = (rate: number, r: object, first: RuleData[] = []): number => { const s = make([{ rate, rules: [...first, { form: 'memory', name: 'm', add: 1, ...r }] }], air()); go(s, rate + 1, (i) => (i === 0 ? JUMP : 0)); return s.w.bodies[0]!.mem.m ?? 0; };
    const again: RuleData = { form: 'memory', every: 0.025, name: 'x', add: 1, then: ['x:again'] };
    for (const rate of [120, 240]) { const uses = n(rate, { when: 'x:again', lasts: 1, every: 0.1 }, [again]); expect(uses).toBeGreaterThanOrEqual(9); expect(uses).toBeLessThanOrEqual(11); }
    for (const rate of [30, 60, 100, 120, 240]) expect(n(rate, { when: 'press:jump', lasts: 0.2, every: 0.01 }), `${rate} steps per second`).toBe(20);
  });
  it('a portal turns bodies that store one driving speed as well', () => {
    const portal: PieceData = { at: [0, 101, -4], size: [6, 4, 0.5], zone: true, exit: { at: [60, 100, 0], yaw: 90 }, rules: [{ form: 'place', when: 'enter', to: 'exit', turned: 1 }] };
    const s = make([{ rules: [], body: { stores: 'drive' }, controls: { faces: 'travel' } } as unknown as StackBlock], air([portal])); s.w.bodies[0]!.drive = 8; go(s, 120);
    expect(s.w.bodies[0]!.p.x).toBeLessThan(59); expect(s.w.bodies[0]!.v.x).toBeCloseTo(-8, 6); expect(s.w.bodies[0]!.drive).toBeCloseTo(8, 6);
  });
  it('an action can mute the rules of a blast', () => {
    const lift = (muted: number): number => {
      const s = make([{ rules: [{ form: 'action', when: 'press:crouch', name: 'braced', longest: 5, mutes: { boom: muted } } as unknown as RuleData, { form: 'memory', when: 'press:fire', name: 'n', add: 1, then: ['throw:mine'] }], things: { mine: { speed: 0, from: 0.5, fuse: 0, goesOff: ['fuse'], rules: [{ form: 'kick', tag: 'boom', axis: 'up', add: 10 }] } as unknown as ThingData } }], air());
      go(s, 12, (i) => (i === 1 ? CROUCH : 0) | (i === 5 ? FIRE : 0)); return s.w.bodies[0]!.v.y;
    };
    expect(lift(1)).toBeCloseTo(10, 6); expect(lift(0)).toBe(0); expect(lift(0.5)).toBeCloseTo(5, 6);
  });
  it('settings that would do nothing on ground, hit and clock rules are refused', () => {
    for (const r of [{ form: 'clock', world: 0.5 }, { form: 'ground', probe: 0.1 }, { form: 'hit', bounce: 2 }] as RuleData[]) {
      expect(checkRule({ ...r, when: 'press:jump', lasts: 0.1, delay: 0.1, if: ['standing'], strength: 0.5 })).toEqual([]);
      for (const extra of [{ uses: 1 }, { refill: ['land'] }, { reset: ['land'] }, { cooldown: 1 }, { every: 0.1 }, { repeat: 2 }, { keepIf: ['speed', 'up'] }, { early: 0.1 }, { late: 0.1 }, { spread: 0.1 }, { each: 'substep' }, { clock: 'tick' }, { then: ['jump'] }]) expect(checkRule({ ...r, ...extra })[0], `${r.form} ${Object.keys(extra)[0]}`).toMatch(/does nothing/);
    }
  });
});

/** The fourth look, at the third round of repairs. */
describe('strength above 1, fourth look', () => {
  const at = (strength: number, r: RuleData, v = 400, n = 1): World['bodies'][0] => { const s = make([{ strength, rules: [r] }], air()); push(s.w, 0, 0, -v); go(s, n); return s.w.bodies[0]!; };
  const down: RuleData = { form: 'pull', slot: 'before move', if: ['!standing'], measure: 'down', push: 'down', baseBelow: 20 };
  it('a kick that changes nothing at strength 1 changes nothing at any strength, and a limit stays a limit', () => {
    for (const k of [0.5, 1, 1.5, 2, 3]) {
      expect(-at(k, { form: 'kick', axis: 'travel', keep: 0, add: '[flat speed]' }, 400, 10).v.z, `same speed at ${k}`).toBeCloseTo(10, 6);
      expect(-at(k, { form: 'kick', axis: 'facing', add: 5, ceiling: 20 }, 800, 5).v.z, `at the limit, ${k}`).toBeCloseTo(20, 6);
    }
    const slowed = [0.5, 1, 1.5, 2].map((k) => -at(k, { form: 'kick', axis: 'facing', keep: 0.5, add: 4 }).v.z); // a brake from 10 to 9
    for (let i = 1; i < 4; i++) expect(slowed[i]!).toBeLessThan(slowed[i - 1]!);
  });
  it('the largest speed after a kick is as weak as the rule', () => {
    const left = (k: number): number => -at(k, { form: 'kick', axis: 'facing', total: 10 }, 1200).v.z;
    expect(left(1)).toBeCloseTo(10, 9); expect(left(2)).toBeCloseTo(10, 9); expect(left(0.5)).toBeCloseTo(20, 9); expect(left(1e-6)).toBeCloseTo(30, 3);
  });
  it('a stored number that is set and then runs down does so at the same pace at every strength', () => {
    for (const strength of [0.5, 1, 1.5, 2]) {
      const s = make([{ strength, rules: [{ form: 'memory', when: 'press:fire', name: 'left', set: 0.5 }, { form: 'memory', name: 'left', leak: 1 }, { form: 'memory', slot: 'end', if: ['[mem:left] > 0'], name: 'z', set: '[mem:z] + 1' },
        { form: 'memory', when: 'press:jump', name: 'shots', set: 6 }, { form: 'memory', slot: 'end', name: 'shots', if: ['[mem:shots] > 0'], add: -1 }, { form: 'memory', slot: 'end', if: ['[mem:shots] > 0'], name: 'y', set: '[mem:y] + 1' }] }], air());
      const m = go(s, 120, (i) => (i === 1 ? FIRE | JUMP : 0)).bodies[0]!.mem;
      expect(Math.abs(m.z! - 60), `timer at ${strength}`).toBeLessThanOrEqual(1); expect(m.y, `counter at ${strength}`).toBe(5);
    }
    const tank = (strength: number): number => at(strength, { form: 'memory', name: 'charge', fill: 1 }, 0, 60).mem.charge!; // a charge that nothing sets goes on growing with the strength
    expect(tank(2)).toBeCloseTo(2 * tank(1), 6);
  });
  it('turning the body by a share stops at the goal', () => {
    for (const k of [1, 1.5, 2]) expect(Math.abs(at(k, { form: 'turn', what: 'facing', toward: 'side', share: 1 }).face), `${k}`).toBeCloseTo(Math.PI / 2, 6);
  });
  it('a hit that pushes straight up does not throw you up the slope', () => {
    for (const k of [1, 1.5, 2]) {
      const s = make([{ strength: 1, rules: [down] }, { strength: k, rules: [{ form: 'hit', upward: 1 }] }], { ...air([{ at: [0, 95, 0], size: [40, 4, 40], pitch: 45 }]), spawn: { at: [0, 100, 0] } }); let top = -99;
      push(s.w, 0, -320, 0); for (let i = 0; i < 60; i++) { go(s, 1); top = Math.max(top, s.w.bodies[0]!.v.y); }
      expect(top, `${k}`).toBeLessThan(0.5);
    }
  });
});

describe('contacts, fourth look', () => {
  const walls = (at: number): PieceData[] => [{ at: [0, 101, -at - 0.5], size: [40, 20, 1] }, { at: [0, 101, at + 0.5], size: [40, 20, 1] }];
  it('a wall that gives back more than it takes ends at the limit of the number range, not in an endless loop', () => {
    const s = make([rules({ form: 'hit', where: 'wall', bounce: 2.5 }, { form: 'clock', travel: 0.2 })], air(walls(2.5))); push(s.w, 0, 0, -800); go(s, 200);
    expect(s.w.runaway).toBe('#contact'); expect(len(s.w.bodies[0]!.v)).toBeLessThanOrEqual(1e6 * (1 + 1e-9));
  });
  it('the speed that a wall pays back at the end of a step keeps to that limit too', () => {
    const s = make([{ strength: 2, rules: [{ form: 'hit', where: 'wall', givenBack: 1, oldWay: 1, blocked: 'stay' }] }], air(walls(2.5))); push(s.w, 0, 0, -320);
    for (let i = 0; i < 200; i++) { go(s, 1); expect(len(s.w.bodies[0]!.v)).toBeLessThanOrEqual(1e6 * (1 + 1e-9)); }
    expect(s.w.runaway).toBe('#contact');
  });
  it('a rule that a contact starts also works while your own time stands still', () => {
    for (const moving of [1, 0.05, 0]) {
      const s = make([rules({ form: 'clock', moving }, { form: 'ground', probe: 0.05 }, { form: 'carry', giver: 'ground', as: 'moves you', sideways: 1 }, { form: 'kick', when: 'wall', uses: 1, axis: 'up', add: 8 })],
        { ...air([{ at: [0, 99.5, 0], size: [40, 1, 40], flow: { dir: [0, 0, -1], speed: 6 } }, ...walls(3)]), spawn: { at: [0, 100.002, 0] } });
      go(s, 90); expect(s.w.bodies[0]!.v.y, `${moving}`).toBeCloseTo(8, 0);
    }
  });
  it('a belt that runs into a wall at an angle takes you along the wall', () => {
    for (const moving of [1, 0.5, 0]) {
      const s = make([rules({ form: 'clock', moving }, { form: 'ground', probe: 0.05 }, { form: 'carry', giver: 'ground', as: 'moves you', sideways: 1 })],
        { ...air([{ at: [0, 99.5, 0], size: [200, 1, 200], flow: { dir: [1, 0, -1], speed: 6 } }, ...walls(3)]), spawn: { at: [0, 100.002, 0] } });
      go(s, 360); expect(s.w.bodies[0]!.p.x, `${moving}`).toBeCloseTo((3 * 6) / Math.SQRT2, 0);
    }
  });
  it('the time span of a hit rule for walls runs from the event on, not from the first wall', () => {
    const after = (seconds: number): number => { // meets the wall this long after the key
      const s = make([rules({ form: 'hit', where: 'wall', when: 'press:fire', lasts: 0.2, bounce: 2 })], air(walls(10 * seconds + 0.5))); push(s.w, 0, 0, -400); go(s, Math.round(seconds * 120) + 20, (i) => (i === 1 ? FIRE : 0)); return s.w.bodies[0]!.v.z;
    };
    expect(after(0.1)).toBeCloseTo(10, 6); for (const t of [0.5, 1]) expect(after(t), `${t}`).toBeCloseTo(0, 6);
  });
  it('moments that a rule still waits for do not pile up', () => {
    const s = make([rules({ form: 'ground', probe: 0.05 }, down(), { form: 'hit', where: 'ceiling', when: 'x:floor', lasts: 0.2 }, { form: 'kick', when: 'tick', if: ['standing'], axis: 'facing', keep: 0, add: 5 })], { ...air([{ at: [0, 99.5, 0], size: [400, 1, 400] }]), spawn: { at: [0, 100.002, 0] } });
    go(s, 1200); expect(Math.max(...s.w.bodies[0]!.rules.map((r) => r.due.length))).toBeLessThan(30);
    for (const form of ['ground', 'hit', 'clock']) expect(checkRule({ form, when: 'press:jump' } as RuleData).join(), form).toContain('lasts');
  });
  it('a portal that turns you keeps its smallest and largest speed for bodies that store one driving speed', () => {
    for (const yaw of [0, 90, 180]) for (const [drive, out] of [[4, 7.5], [12, 12], [40, 25]] as const) {
      const portal: PieceData = { at: [0, 101, -4], size: [6, 4, 0.5], zone: true, exit: { at: [60, 100, 0], yaw }, rules: [{ form: 'place', when: 'enter', to: 'exit', turned: 1, smallest: 7.5, largest: 25 }] };
      const s = make([{ rules: [], body: { stores: 'drive' }, controls: { faces: 'travel' } } as unknown as StackBlock], air([portal])); s.w.bodies[0]!.drive = drive; go(s, 150);
      expect(Math.hypot(s.w.bodies[0]!.v.x, s.w.bodies[0]!.v.z), `${yaw} degrees, ${drive} m/s`).toBeCloseTo(out, 6);
    }
  });
  it('after a restart the timing aid forgets the landing before it', () => {
    const t = new Timing(), tick = (time: number, keys: number, land: boolean): void => { const s = make([], air()); s.w.time = time; s.w.bodies[0]!.keys = keys; s.w.events = land ? [{ name: 'land', body: 0, p: s.w.bodies[0]!.p }] : []; t.tick(s.w); };
    tick(0.4, 0, false); tick(0.44, 0, true); tick(0.01, 0, false); tick(0.11, JUMP, false); expect(t.last).toBeNull();
  });
});
const down = (): RuleData => ({ form: 'pull', slot: 'before move', if: ['!standing'], measure: 'down', push: 'down', baseBelow: 20 });

describe('what thousands of random runs found', () => {
  const at = (strength: number, r: RuleData[], v = 400, n = 1): World['bodies'][0] => { const s = make([{ strength, rules: r }], air()); push(s.w, 0, 0, -v); go(s, n); return s.w.bodies[0]!; };
  it('a kick that sets a speed in every step holds k times that speed and does not swing', () => {
    for (const add of [5, '[wish speed] * 0 + 5']) for (const k of [1, 1.5, 2, 3]) for (const n of [40, 41]) expect(-at(k, [{ form: 'kick', axis: 'facing', keep: 0, add }], 400, n).v.z, `${add} at ${k}, step ${n}`).toBeCloseTo(5 * k, 6);
  });
  it('a kick that is only a limit never cuts below it', () => {
    for (const k of [1, 1.5, 2, 3]) expect(-at(k, [{ form: 'kick', axis: 'facing', ceiling: 6 }]).v.z, `${k}`).toBeCloseTo(6, 9);
  });
  it('a cost and its refund cancel at every strength, also at the edge of what can be stored', () => {
    const left = (k: number): number => { const s = make([{ strength: k, rules: [{ form: 'memory', slot: 'timers', name: 'm', add: 4, smallest: 0, largest: 10 }, { form: 'memory', slot: 'end', name: 'm', add: -4, smallest: 0, largest: 10 }] }], air()); go(s, 5); return s.w.bodies[0]!.mem.m!; };
    for (const k of [0.25, 0.5, 0.75, 1]) expect(left(k), `${k}`).toBeCloseTo(0, 9);
    const refund = (k: number): number => { const s = make([{ strength: k, rules: [{ form: 'memory', slot: 'timers', name: 'm', add: -4, smallest: -4, largest: 0 }, { form: 'memory', slot: 'end', name: 'm', add: 8, smallest: -4, largest: 0 }] }], air()); go(s, 5); return s.w.bodies[0]!.mem.m!; };
    for (const k of [0.5, 0.75, 1]) expect(refund(k), `refund at ${k}`).toBeCloseTo(0, 9);
  });
  it('one long step stays one step, also while saved-up time is spent', () => {
    const way = (held: number): number => {
      const s = make([rules({ form: 'clock', when: 'press:fire', moving: 15, lasts: 0.001 }, { form: 'clock', bank: 24, spend: 24, hold: ['key:crouch'] })], air()); push(s.w, 0, 0, -280);
      go(s, held + 1, (i) => (i > 0 ? CROUCH : 0)); const from = s.w.bodies[0]!.p.z; go(s, 1, () => FIRE); return from - s.w.bodies[0]!.p.z;
    };
    const step1 = 7 / 120;
    expect(way(0)).toBeCloseTo(15 * step1, 6); expect(way(5)).toBeCloseTo(20 * step1, 6); expect(way(24)).toBeCloseTo((15 + 23) * step1, 6); // 24 steps at once at most, the last one comes next
  });
  it('a push out of a wall waits while your own time stands still', () => {
    const run = (paused: boolean): number => { const s = make([rules({ form: 'spring', result: 'speed', keep: 0, share: 1 }), rules({ form: 'clock', if: ['key:crouch'], moving: 0 })], { ...air([{ at: [0, 99.5, 0.6], size: [4, 4, 1] }]), spawn: { at: [0, 100, 0] } }); const z = s.w.bodies[0]!.p.z; go(s, 3, () => (paused ? CROUCH : 0)); return Math.abs(s.w.bodies[0]!.p.z - z); };
    expect(run(false)).toBeGreaterThan(0.01); expect(run(true)).toBe(0);
  });
});
