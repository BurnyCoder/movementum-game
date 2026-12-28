/**
 * Your own time against that of the world, being pushed out of walls, and loose things that meet. Each test pins down a fault that the fifth look at the
 * simulation found (reports/reviews/2026-12-25-audit-of-the-game.md).
 */
import { describe, expect, it } from 'vitest';
import { keyBit } from '../src/forms/readings';
import type { LevelData, PieceData, RuleData } from '../src/rows/schema';
import { step } from '../src/sim/schedule';
import { copyWorld } from '../src/sim/snapshot';
import { SPEED_LIMIT } from '../src/sim/types';
import { len } from '../src/sim/vec';
import { loadAll } from '../tools/data';
import type { StackBlock } from '../src/rows/compile';
import { air, box, flat, go, make, push, rules } from './helpers';

const FIRE = keyBit('fire'), CROUCH = keyBit('crouch'), FORWARD = keyBit('forward'), USE = keyBit('use');
/** You start 0.3 m inside this wall, and out is towards -z. */
const wall: LevelData = air([{ at: [0, 99.5, 0.6], size: [4, 4, 1] }]);
const out = (more: object): RuleData => ({ form: 'spring', slot: 'stuck', if: ['stuck'], target: 'overlap', result: 'speed', share: 1, ...more } as RuleData);
const paused: RuleData = { form: 'clock', if: ['key:crouch'], moving: 0 }, saving: RuleData = { form: 'clock', bank: 24, spend: 24, hold: ['key:crouch'] };

describe('being pushed out of a wall is your own motion', () => {
  it('a pause inside the wall changes neither your speed afterwards nor the way out', () => {
    for (const keep of [0, 0.25, 0.5, 1]) for (const n of [1, 2, 10]) {
      const run = (pause: number): number[] => { const s = make([rules(paused, out({ keep }))], wall); go(s, pause + 60, (i) => (i < pause ? CROUCH : 0)); return [s.w.bodies[0]!.v.z, s.w.bodies[0]!.stuck ? 1 : 0]; };
      expect(run(n), `keep ${keep}, ${n} steps`).toEqual(run(0));
    }
  });
  it('a push that comes only once waits for the end of the pause', () => {
    for (const more of [{ uses: 1 }, { when: 'stuck' }, { when: 'stuck', slot: undefined }, { when: 'stuck', lasts: 0.05 }]) {
      const s = make([rules(paused, out({ keep: 0, ...more }))], wall); go(s, 5, () => CROUCH);
      expect(s.w.bodies[0]!.p.z).toBe(0); go(s, 55);
      expect(s.w.bodies[0]!.stuck, JSON.stringify(more)).toBe(false); expect(-s.w.bodies[0]!.p.z).toBeCloseTo(0.3, 2);
    }
  });
  it('slowing your time slows the push, without a jump next to standing still', () => {
    const way = (moving: number, keep: number): number => { const s = make([rules({ form: 'clock', moving }, out({ keep, share: 0.2 }))], wall); go(s, 1); return -s.w.bodies[0]!.p.z; };
    for (const keep of [0, 0.5, 1]) for (const moving of [0, 0.001, 0.05, 0.5, 1]) expect(way(moving, keep), `${moving}, keep ${keep}`).toBeCloseTo(0.06 * moving, 4);
    const kept = (moving: number): number => { const s = make([rules({ form: 'clock', moving }, out({ keep: 0.25 }))], wall); go(s, 1); return len(s.w.bodies[0]!.v); };
    expect(kept(1)).toBeCloseTo(9, 1); expect(kept(0.001)).toBeLessThan(0.02);
    for (const moving of [2, 15]) expect(way(moving, 0), 'a long step does not carry you past the way out').toBeLessThan(0.31);
  });
  it('several rounds or rules together reach the wished speed once', () => {
    const way = (keep: number, ...l: object[]): number => { const s = make([rules(...l.map((x) => out({ keep, share: 0.2, ...x })))], wall); go(s, 1); return -s.w.bodies[0]!.p.z; };
    for (const keep of [0, 0.5, 1]) for (const l of [[{}], [{ rounds: 4 }], [{}, {}]]) expect(way(keep, ...l), `${keep} ${JSON.stringify(l)}`).toBeCloseTo(0.06, 4);
  });
  it('a loose thing leaves the wall as fast in slow motion as without it', () => {
    const speed = (world: number, keep: number): number => { const s = make([rules({ form: 'clock', world })], air([{ at: [5, 100.5, 1], size: [4, 4, 1] }, box([5, 100.5, 0.3], [out({ share: 0.2, keep })])])); go(s, Math.round(240 / world)); return -s.w.bodies[1]!.v.z; };
    for (const world of [0.5, 0.05]) expect(speed(world, 1), `${world}`).toBeCloseTo(speed(1, 1), 1);
    expect(speed(1, 1)).toBeCloseTo(7.2, 1);
  });
  it('a push-out that never gets you free cannot hold up the page', () => {
    const s = make([rules(out({ share: 0.0001, keep: 0, rounds: 1e7 }))], wall), from = performance.now(); go(s, 1);
    expect(performance.now() - from).toBeLessThan(500);
  });
});

describe('what carries you in every substep', () => {
  it('carries you as far, however many substeps there are', () => {
    for (const substeps of [1, 2, 4, 16]) {
      const s = make([rules({ form: 'clock', substeps }, { form: 'carry', giver: 'wind', as: 'moves you', sideways: 1, each: 'substep' })], air([], { wind: [6, 0, 0] })); go(s, 120);
      expect(s.w.bodies[0]!.p.x, `${substeps}`).toBeCloseTo(6, 6);
    }
  });
});

describe('time that is saved, spent and slowed', () => {
  it('a neutral slider that is written out does not change how long a long step lasts', () => {
    const way = (edits: Record<string, number>): number => {
      const reg = loadAll(), stack = reg.stack([{ id: 'long-tick-launch-ets2', strength: 1, edits }, { id: 'saved-time-burst-source', strength: 1 }], 'person'), s = make(stack.blocks, air(), stack);
      push(s.w, 0, 0, -280); go(s, 25, (i) => (i ? keyBit('swap') : 0)); const z = s.w.bodies[0]!.p.z; go(s, 1, () => keyBit('load')); return z - s.w.bodies[0]!.p.z;
    };
    expect(way({})).toBeGreaterThan(4);
    for (const more of [{ '0.world': 1 }, { '0.bank': 0 }, { '0.spend': 1 }, { '0.world': 0.999 }] as Record<string, number>[]) expect(way(more), JSON.stringify(more)).toBeCloseTo(way({}), 6);
  });
  it('time is held only by a rule that is in force', () => {
    for (const more of [{ if: ['key:alt'] }, { when: 'x:never', lasts: 1 }, { strength: 0 }] as object[]) {
      const s = make([rules(saving, { form: 'clock', bank: 24, spend: 24, hold: ['key:use'], ...more } as RuleData)], air()); go(s, 60, (i) => (i < 40 ? USE : 0));
      expect(Math.round(s.w.yourTime * 120), JSON.stringify(more)).toBe(60);
    }
  });
  it('a delayed slow motion begins on time although your time is held', () => {
    const first = (held: number): number => { const s = make([rules(saving, { form: 'clock', when: 'press:fire', lasts: 0.1, delay: 0.1, world: 0.5 })], air()); let at = -1, n = 0; for (let i = 0; i < 200; i++) { go(s, 1, () => (i === 5 ? FIRE : i > 5 && i <= 5 + held ? CROUCH : 0)); if (s.w.pace < 1) { n++; if (at < 0) at = i; } } expect(n).toBe(12); return at; };
    expect(first(60)).toBe(first(0));
  });
  it('a run that begins inside water with its time held is in the water from its first own step on', () => {
    const s = make([rules(saving, { form: 'memory', if: ['in:water'], name: 'n', add: 1 })], air([{ at: [0, 101, 0], size: [20, 20, 20], zone: true, tags: ['water'] }])); go(s, 20, (i) => (i < 1 ? CROUCH : 0));
    expect(s.w.bodies[0]!.mem.n).toBe(20);
  });
  it('chance in the condition of a clock rule counts half of the steps, and copies that look ahead change nothing', () => {
    let ways = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const st = [rules({ form: 'clock', if: ['[random] < 0.5'], moving: 2 })], a = make(st, air()), b = make(st, air()); a.w.random = b.w.random = seed;
      push(a.w, 0, 0, -400); push(b.w, 0, 0, -400); go(a, 100);
      for (let i = 0; i < 100; i++) { const c = copyWorld(b.w); step(b.P, c, { keys: 0, yaw: 0, pitch: 0 }); go(b, 1); }
      expect(b.w.bodies[0]!.p.z).toBe(a.w.bodies[0]!.p.z); ways += -a.w.bodies[0]!.p.z / (1000 / 120);
    }
    expect(ways / 40).toBeGreaterThan(1.4); expect(ways / 40).toBeLessThan(1.6);
  });
  it('speeds that are thrown away while your time stands still are not counted as causes', () => {
    const s = make([rules({ form: 'clock', moving: 0 }, { form: 'ground', probe: 0.05 }, out({ result: 'position', sum: 1 }), { form: 'carry', giver: 'ground', as: 'moves you', sideways: 1 })], air([
      { at: [0, 99.5, 0], size: [400, 1, 400], flow: { dir: [0, 0, -1], speed: 3 } }, { at: [0, 101, -3], size: [8, 1.9, 1], motion: { by: [0, 0, 1000], every: 1000, shape: 'saw' } }], { spawn: { at: [0, 100.002, 0] } }));
    go(s, 480); expect(Math.abs(s.w.ledger['#contact'] ?? 0)).toBeLessThan(2);
  });
});

describe('loose things', () => {
  it('get the same push from saved-up steps as from ordinary ones', () => {
    const fastest = (held: number): number => { const s = make([rules({ form: 'kick', if: ['key:forward'], axis: 'facing', keep: 0, add: 5 }, saving)], air([box([0, 100.5, -0.95])])); go(s, 5); let most = 0; for (let i = 0; i < 120; i++) { go(s, 1, () => (i < held ? CROUCH : FORWARD)); most = Math.max(most, -s.w.bodies[1]!.v.z); } return most; };
    for (const held of [5, 12, 24]) expect(fastest(held), `${held}`).toBeCloseTo(fastest(0), 1);
  });
  it('share one push by their masses when they meet, whichever comes first in the level', () => {
    const meet = (swap: boolean, va: number, vb: number, heavy = 80): number[] => {
      const a: PieceData = box([-1.5, 100, -30]), b: PieceData = { ...box([1.5, 100, -30]), loose: { mass: heavy, rules: [] } }, s = make([], air(swap ? [b, a] : [a, b])), [i, j] = swap ? [2, 1] : [1, 2];
      s.w.bodies[i!]!.v = { x: va, y: 0, z: 0 }; s.w.bodies[j!]!.v = { x: vb, y: 0, z: 0 }; go(s, 240); return [s.w.bodies[i!]!.v.x, s.w.bodies[j!]!.v.x];
    };
    for (const [va, vb, m] of [[4, -4, 80], [5.56, -1.85, 80], [4, 0, 240], [4, 1, 20]] as const) {
      const together = (va * 80 + vb * m) / (80 + m);
      for (const swap of [false, true]) for (const v of meet(swap, va, vb, m)) expect(v, `${va} ${vb} ${m} ${swap}`).toBeCloseTo(together, 6);
    }
  });
  it('never get faster than the largest speed there is, and places far away do not stop the program', () => {
    const s = make([rules()], air([box([0, 100.5, -5], [{ form: 'kick', axis: 'side', keep: 3, add: 1e5 }])])); go(s, 60);
    expect(len(s.w.bodies[1]!.v)).toBeLessThanOrEqual(SPEED_LIMIT * 1.000001);
    const far = make([rules()], air([box([0, 100.5, -5])])); far.w.bodies[1]!.p = { x: 7e16, y: 100, z: 0 }; far.w.bodies[1]!.v = { x: 5, y: 0, z: 0 }; go(far, 5);
    expect(Number.isFinite(far.w.bodies[1]!.p.x)).toBe(true);
    expect(() => make([], air([{ at: [1e17, 0, 0], size: [100, 1, 100] }]))).not.toThrow();
  });
  it('leave a wall, hover and are held as steadily in a world that runs faster than normal', () => {
    for (const world of [0.5, 1, 1.5, 2, 3, 4]) {
      const fast = (more: RuleData[] = []): StackBlock => rules({ form: 'clock', world }, ...more), spring = (o: object): RuleData => ({ form: 'spring', result: 'speed', share: 1, ...o }) as RuleData;
      const wall = make([fast()], air([{ at: [5, 100.5, 1], size: [4, 4, 1] }, box([5, 100.5, 0.3], [spring({ slot: 'stuck', if: ['stuck'], target: 'overlap', keep: 0 })])])), z = wall.w.bodies[1]!.p.z;
      go(wall, 8); expect(z - wall.w.bodies[1]!.p.z, `out of the wall at ${world}`).toBeCloseTo(0.3, 2);
      const hover = make([fast()], flat([box([5, 1.7, 0], [spring({ target: 'height', rest: 1 })])])); go(hover, 60); expect(hover.w.bodies[1]!.p.y, `hovering at ${world}`).toBeCloseTo(1, 2);
      const held = make([fast([spring({ if: ['holding'], target: 'held', rest: 2, other: 0 })])], air([box([0, 101.5, -4])])); held.w.bodies[0]!.held = 1; go(held, 60); expect(-held.w.bodies[1]!.p.z, `held at ${world}`).toBeCloseTo(2, 2);
    }
  });
  it('do so too when the rule acts on a clock of its own, in slow motion as well', () => {
    const spring = (o: object): RuleData => ({ form: 'spring', result: 'speed', share: 1, ...o }) as RuleData;
    for (const every of [1 / 240, 1 / 120, 1 / 60]) for (const world of [0.25, 1, 2, 3, 4, 5]) {
      const hover = make([rules({ form: 'clock', world })], flat([box([5, 1.7, 0], [spring({ target: 'height', rest: 1, every })])])); go(hover, Math.ceil(30 / Math.min(1, world))); for (let i = 0; i < 20; i++) { go(hover, 1); expect(hover.w.bodies[1]!.p.y, `hovering, ${every} at ${world}`).toBeCloseTo(1, 2); }
      const held = make([rules({ form: 'clock', world }, spring({ if: ['holding'], target: 'held', rest: 2, other: 0, every }))], air([box([0, 101.5, -4])])); held.w.bodies[0]!.held = 1; go(held, 150); for (let i = 0; i < 20; i++) { go(held, 1); expect(-held.w.bodies[1]!.p.z, `held, ${every} at ${world}`).toBeCloseTo(2, 2); }
      const wall = make([rules({ form: 'clock', world })], air([{ at: [5, 100.5, 1], size: [4, 4, 1] }, box([5, 100.5, 0.3], [spring({ slot: 'stuck', if: ['stuck'], target: 'overlap', keep: 0, every })])])), z = wall.w.bodies[1]!.p.z; go(wall, Math.ceil(60 / Math.min(1, world))); expect(z - wall.w.bodies[1]!.p.z, `out of the wall, ${every} at ${world}`).toBeLessThan(0.31);
    }
  });
  it('and as heavy as you or heavier, when you feel the push too', () => {
    for (const mass of [80, 240]) for (const world of [1, 2]) {
      const s = make([rules({ form: 'clock', world }, { form: 'spring', if: ['holding'], target: 'held', rest: 2, result: 'speed', share: 1, other: 1 } as RuleData)], air([{ at: [0, 101.03, -2.5], size: [1, 1, 1], loose: { mass, rules: [] } }])); s.w.bodies[0]!.held = 1; go(s, 600);
      const [b, q] = s.w.bodies as [typeof s.w.bodies[0], typeof s.w.bodies[0]]; expect(len(b!.v), `${mass} at ${world}`).toBeLessThan(0.01); expect(b!.p.z - q!.p.z, `${mass} at ${world}`).toBeCloseTo(2, 2);
    }
  });
  it('do not push you through the floor when they fall on your head', () => {
    const base = loadAll().stack([{ id: 'base', strength: 1 }], 'person'), crate: RuleData[] = [{ form: 'ground', probe: 0.05 }, { form: 'pull', slot: 'before move', if: ['!standing'], measure: 'down', push: 'down', baseBelow: 20 }];
    for (const thick of [0.3, 1, 2]) for (const at of [0.1, 0.9]) {
      const s = make(base.blocks, { id: 'f', name: 'f', spawn: { at: [0, 0.001, 0] }, floor: -1e4, pieces: [{ at: [0, -thick / 2, 0], size: [40, thick, 40] }, { at: [at, 4, 0], size: [2, 1, 2], loose: { mass: 200, rules: crate } }] }, base); let low = 9;
      for (let i = 0; i < 600; i++) { go(s, 1); low = Math.min(low, s.w.bodies[0]!.p.y); } expect(low, `${thick} m thick, crate at ${at}`).toBeGreaterThan(-0.15); expect(s.w.bodies[0]!.p.y).toBeGreaterThan(-0.01); expect(s.w.bodies[0]!.stuck).toBe(false);
    }
  });
});

describe('longer steps of your own', () => {
  it('do not make you swing where you hover', () => {
    for (const moving of [1, 2, 3, 4]) { const s = make([rules({ form: 'clock', moving }, { form: 'spring', target: 'height', rest: 1, result: 'speed', share: 1 } as RuleData)], flat([], [0, 1.7, 0])); go(s, 60); for (let i = 0; i < 20; i++) { go(s, 1); expect(s.w.bodies[0]!.p.y, `${moving}`).toBeCloseTo(1, 2); } }
  });
});
