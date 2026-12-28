/** The strength slider from 0 to 3. Each test pins down a fault that the fifth look at the simulation found (reports/reviews/2026-12-25-audit-of-the-game.md). */
import { describe, expect, it } from 'vitest';
import { keyBit } from '../src/forms/readings';
import { picksOf, runDemo } from '../src/hands/demo';
import { morph } from '../src/rows/morph';
import { copyOf } from '../src/rows/own';
import type { StackBlock } from '../src/rows/compile';
import type { PieceData, RuleData } from '../src/rows/schema';
import type { World } from '../src/sim/types';
import { len } from '../src/sim/vec';
import { loadAll } from '../tools/data';
import { air, box, go, make, rules } from './helpers';

const FIRE = keyBit('fire'), JUMP = keyBit('jump'), KS = [0.25, 0.5, 0.999, 1, 1.5, 2, 3];
/** Speeds along the way you face, or upwards, after each of n steps from a given speed. */
const speeds = (strength: number, r: object, from: number, n = 1, up = false, keys: (i: number) => number = () => 0, first: RuleData[] = []): number[] => {
  const s = make([{ strength, rules: [...first, { form: 'kick', axis: up ? 'up' : 'facing', ...r } as RuleData] }], air()); s.w.bodies[0]!.v = up ? { x: 0, y: from, z: 0 } : { x: 0, y: 0, z: -from };
  return Array.from({ length: n }, (_, i) => { go(s, 1, () => keys(i)); const v = s.w.bodies[0]!.v; return up ? v.y : -v.z; });
};
const last = (l: number[]): number => l[l.length - 1]!;

describe('kicks with limits', () => {
  it('a lowest speed lifts you as far, however fast you fall', () => {
    for (const [k, v] of [[1, 5], [1.5, 7.5], [2, 10]] as const) for (const from of [-3, -4.99, -5.01, -9, -30]) if (k === 2 || from <= -5) {
      expect(speeds(k, { floor: 5 }, from, 1, true)[0], `${k} from ${from}`).toBeCloseTo(v, 9); expect(speeds(k, { ceiling: -5 }, -from, 1, true)[0]).toBeCloseTo(-v, 9);
    }
  });
  it('a kick never goes past its own ceiling', () => {
    for (const k of KS) {
      expect(speeds(k, { add: 5, ceiling: 10 }, 8)[0], `add once at ${k}`).toBeLessThanOrEqual(10 + 1e-9);
      for (const v of speeds(k, { add: 1, ceiling: 12 }, 8.5, 60)) expect(v, `add at ${k}`).toBeLessThanOrEqual(12 + 1e-9);
      for (const v of speeds(k, { keep: 0, add: 8, ceiling: 10 }, 0, 60)) expect(v, `set at ${k}`).toBeLessThanOrEqual(10 + 1e-9);
    }
    expect(last(speeds(2, { keep: 0, add: 8, ceiling: 10 }, 0, 60))).toBeCloseTo(10, 9); expect(last(speeds(2, { add: 1, ceiling: 12 }, 8.5, 60))).toBeCloseTo(12, 9);
    expect(speeds(2, { add: 5, ceiling: 40 }, 8)[0]).toBeCloseTo(18, 9); // far from it, twice the kick
  });
  it('a weak kick does not get you past its "total" either', () => {
    for (const k of [0.25, 0.5, 0.999, 1, 2]) { expect(speeds(k, { add: 10, total: 12 }, 10)[0], `once at ${k}`).toBeCloseTo(12, 9); expect(last(speeds(k, { add: 2, total: 12 }, 5, 60)), `always at ${k}`).toBeCloseTo(12, 9); }
    expect(speeds(0.5, { add: 0, total: 12 }, 20)[0]).toBeCloseTo(16, 9); // from outside it only takes you half of the way back
    expect(speeds(1e-6, { add: 1, total: 12 }, 20)[0]).toBeCloseTo(20, 3);
  });
  it('one that sets your speed anew holds it, also for a time span and from a stored number', () => {
    for (const k of [1, 1.5, 2]) {
      for (const v of speeds(k, { when: 'press:jump', lasts: 0.2, keep: 0, add: 20 }, 8, 24, false, () => JUMP).slice(1)) expect(v, `span at ${k}`).toBeCloseTo(20 * k, 9);
      for (const v of speeds(k, { keep: 0, add: '[mem:x]' }, 0, 20, false, undefined, [{ form: 'memory', slot: 'input', name: 'x', set: 5 }])) expect(v, `stored at ${k}`).toBeCloseTo(5 * k, 9);
      // but a stored speed of your own is not multiplied again and again
      for (const v of speeds(k, { keep: 0, add: '[mem:x]' }, 7, 20, false, undefined, [{ form: 'memory', slot: 'input', name: 'x', set: '[flat speed]' }])) expect(v, `own speed at ${k}`).toBeCloseTo(7, 9);
    }
  });
  it('that holds for every reading that is not your own speed', () => {
    for (const add of ['20 * [throttle]', 'if([standing], 5, 20)', '20 + 0 * [time]', '20 + 0 * [height]', '20 + 0 * [body height]', '20 * [in:water]', '[mem:from a piece]', '20 * cos([view pitch])']) {
      const s = make([{ strength: 2, rules: [{ form: 'kick', axis: 'facing', keep: 0, add } as RuleData] }], air([{ at: [0, 100, 0], size: [500, 500, 500], zone: true, tags: ['water'], rules: [{ form: 'memory', slot: 'input', name: 'from a piece', set: 20 }] }]));
      for (let i = 0; i < 6; i++) { go(s, 1, () => keyBit('forward')); expect(-s.w.bodies[0]!.v.z, `${add}, step ${i}`).toBeCloseTo(40, 9); }
    }
  });
  it('and whichever block or number in between has stored your own speed', () => {
    for (const k of [1, 1.25, 2]) for (const between of [[{ form: 'memory', slot: 'input', name: 'x', set: '[flat speed]' }], [{ form: 'memory', slot: 'input', name: 'y', set: '[flat speed]' }, { form: 'memory', slot: 'input', name: 'x', set: '[mem:y]' }]] as unknown as RuleData[][]) {
      const s = make([{ strength: k, rules: [{ form: 'memory', when: 'press:fire', name: 'x', set: 5 }, { form: 'kick', slot: 'force', axis: 'facing', keep: 0, add: '[mem:x]' } as RuleData] }, { rules: between }], air());
      s.w.bodies[0]!.v = { x: 0, y: 0, z: -7 }; go(s, 60); expect(-s.w.bodies[0]!.v.z, `${k}`).toBeCloseTo(7, 9);
    }
  });
  it('a lowest speed that pushes you stops at the highest one of the same kick', () => {
    for (const [k, v] of [[1, 5], [1.5, 7.5], [2, 8], [3, 8]] as const) { expect(speeds(k, { floor: 5, ceiling: 8 }, 0)[0], `${k}`).toBeCloseTo(v, 9); expect(speeds(k, { floor: -8, ceiling: -5 }, 0)[0], `${k}`).toBeCloseTo(-v, 9); }
  });
  it('your speed in a direction, a speed worked out from places, and names with odd signs count as your own speed too', () => {
    const mem = (name: string, set: string): RuleData => ({ form: 'memory', slot: 'input', name, set }) as RuleData, was = { form: 'memory', slot: 'landing', name: 'was', set: '[height]' } as RuleData;
    for (const k of [1, 1.001, 2]) {
      for (const [add, first] of [['[along facing]', []], ['[along travel]', []], ['past([along facing], 0.01)', []], ['[mem:x]', [mem('x', '[along facing]')]], ['[mem:a"b]', [mem('a"b', '[flat speed]')]], ['[mem:a[b]', [mem('a[b', '[flat speed]')]]] as [string, RuleData[]][])
        for (const v of speeds(k, { keep: 0, add }, 7, 12, false, undefined, first)) expect(v, `${add} at ${k}`).toBeCloseTo(7, 9);
      expect(last(speeds(k, { keep: 0, add: 'if([mem:was] > 0, ([height] - [mem:was]) / [dt], 3)' }, 3, 12, true, undefined, [was])), `places at ${k}`).toBeLessThan(3 * k + 0.01);
    }
  });
  it('only what makes the wished speed counts for it, and only what really stores a number', () => {
    const held = (k: number, add: string, others: StackBlock[], first: RuleData[] = [], pieces: PieceData[] = []): number[] => { const s = make([{ strength: k, rules: [...first, { form: 'kick', slot: 'force', axis: 'facing', keep: 0, add } as RuleData] }, ...others], air(pieces)); return Array.from({ length: 6 }, () => { go(s, 1, () => keyBit('forward')); return -s.w.bodies[0]!.v.z; }); };
    const x: RuleData = { form: 'memory', slot: 'input', name: 'x', set: 20 }, stores: RuleData = { form: 'memory', slot: 'input', name: 'x', set: '[flat speed]' } as RuleData;
    for (const k of [1, 2, 3]) {
      for (const v of held(k, '[wish speed]', [{ rules: [], controls: { turnRate: 'curve([flat speed], 0, 2, 20, 1)' } }])) expect(v, `wish at ${k}`).toBeCloseTo(8 * k, 9);
      for (const v of held(k, '[mem:x]', [], [x], [box([0, 100, -300], [stores])])) expect(v, `crate at ${k}`).toBeCloseTo(20 * k, 9);
      for (const v of held(k, '[mem:x]', [rules({ ...stores, tag: 'off' } as RuleData), { rules: [], replaces: { off: 0 } }], [x])) expect(v, `switched off at ${k}`).toBeCloseTo(20 * k, 9);
    }
    for (const v of held(2, '[wish speed]', [{ rules: [], controls: { forward: 'max([flat speed], 8)' } }]).slice(1)) expect(v).toBeLessThan(17); // a wished speed that follows your own is not doubled in every step
  });
  it('a kick in the blast of a thrown thing comes once', () => {
    const up = (strength: number, add: string | number): number => {
      const s = make([{ strength, rules: [{ form: 'memory', slot: 'input', name: 'x', set: 10 }, { form: 'action', when: 'press:fire', name: 'a', longest: 0.01, then: ['throw:bomb'] }] as unknown as RuleData[], things: { bomb: { speed: 0, fuse: 0.001, goesOff: ['fuse'], reach: 5, rules: [{ form: 'kick', axis: 'up', keep: 0, add } as RuleData] } } }], air());
      s.w.bodies[0]!.v = { x: 0, y: 10, z: 0 }; go(s, 8, (i) => (i === 1 ? FIRE : 0)); return s.w.bodies[0]!.v.y;
    };
    for (const k of [1, 1.5, 2]) for (const add of [10, '[mem:x]']) expect(up(k, add), `${add} at ${k}`).toBeCloseTo(10, 9);
  });
  it('numbers that all read each other do not hold up the start', () => {
    const names = Array.from({ length: 40 }, (_, i) => `n${i}`), at = Date.now();
    make([{ rules: [...names.map((name) => ({ form: 'memory', name, set: names.map((x) => `[mem:${x}]`).join(' + ') }) as unknown as RuleData), { form: 'kick', keep: 0, add: '[mem:n0]' } as RuleData] }], air());
    expect(Date.now() - at).toBeLessThan(1000);
  });
});

describe('held things', () => {
  it('come to the hand and stay there at every strength', () => {
    for (const strength of [0.5, 1, 1.5, 2, 3]) for (const more of [{}, { largest: 25 }]) {
      const s = make([{ strength, rules: [{ form: 'spring', target: 'held', rest: 2, result: 'speed', share: 1, letsGoAt: 'none', ...more } as RuleData] }], air([box([0.4, 101, -3])])); s.w.bodies[0]!.held = 1; go(s, 600);
      const q = s.w.bodies[1]!; expect(len(q.v), `${strength}`).toBeLessThan(0.01); expect(-q.p.z, `${strength}`).toBeCloseTo(2, 2);
    }
  });
  it('the box of the object boost can be held at strength 2', () => {
    const reg = loadAll(), b = reg.data.blocks.find((x) => x.id === 'object-boost-half-life')!, at = (strength: number): number => runDemo(reg, b, [...(Array.isArray(b.demo!.on) ? b.demo!.on : [b.demo!.on]).map((id) => ({ id: String(id), strength: 1 })), { id: b.id, strength }]).value;
    expect(Number.isFinite(at(2))).toBe(true);
  });
});

describe('on and off', () => {
  const fall: RuleData = { form: 'pull', slot: 'before move', if: ['!standing'], measure: 'down', push: 'down', baseBelow: 20 };
  it('a block that replaces an action, a place or a stored number with its own does so at every strength', () => {
    const run = (strength: number): number[] => {
      const s = make([rules({ form: 'memory', tag: 'mark', name: 'm', set: 1 }, { form: 'memory', tag: 'mark', name: 'other', set: 3 }, { form: 'action', tag: 'duck', when: 'press:fire', name: 'duck', longest: 5, height: 0.5 } as unknown as RuleData, fall),
        { strength, replaces: { mark: 0, duck: 0 }, rules: [{ form: 'memory', tag: 'mark', slot: 'input', name: 'm', set: 7 }, { form: 'action', tag: 'duck', when: 'press:fire', name: 'duck', longest: 7 } as unknown as RuleData] }], air());
      go(s, 10, (i) => (i === 3 ? FIRE : 0)); const b = s.w.bodies[0]!; return [b.mem.m!, b.action?.longest ?? 0, b.mem.other ?? 0];
    };
    // A stored number that nothing stands in for fades out like everything else, so it stays until strength 1.
    for (const k of [0.001, 0.5, 0.999]) expect(run(k), `${k}`).toEqual([7, 7, 3]);
    for (const k of [1, 2]) expect(run(k), `${k}`).toEqual([7, 7, 0]);
    expect(run(0)).toEqual([1, 5, 3]);
  });
  it('a count that only conditions look at counts whole steps at every strength', () => {
    const after = (strength: number): number => { const s = make([{ strength, rules: [{ form: 'memory', when: 'press:jump', name: 'n', add: 1 }, { form: 'memory', if: ['[mem:n] >= 2'], name: 'on', set: 1 }] }], air()); let n = 0; while (!s.w.bodies[0]!.mem.on && n < 40) { go(s, 1, () => (n % 4 === 1 ? JUMP : 0)); n++; } return n; };
    for (const k of KS) expect(after(k), `${k}`).toBe(after(1));
    const amount = (strength: number): number => { const s: { w: World } = make([{ strength, rules: [{ form: 'memory', when: 'press:jump', name: 'n', add: 1 }, { form: 'kick', when: 'press:fire', axis: 'up', add: '[mem:n]' }] }], air()); go(s as ReturnType<typeof make>, 4, (i) => (i === 1 ? JUMP : 0)); return s.w.bodies[0]!.mem.n!; };
    expect(amount(2)).toBe(2); expect(amount(0.5)).toBe(0.5); // a count that something is multiplied by grows as before
  });
  it('charges that are counted up and down again are used up at every strength', () => {
    const uses = (strength: number): number => {
      const s = make([{ strength, rules: [{ form: 'memory', when: 'press:fire', name: 'n', add: 1, largest: 2 }, { form: 'action', when: 'press:jump', if: ['[mem:n] >= 1'], name: 'air jump', longest: 0.01, then: ['x:used'] }, { form: 'memory', when: 'x:used', name: 'n', add: -1 }] as unknown as RuleData[] }], air()); let used = 0;
      for (let i = 0; i < 200; i++) { go(s, 1, () => (i % 4 !== 1 ? 0 : i < 8 ? FIRE : JUMP)); used += s.w.events.filter((e) => e.name === 'x:used').length; } return used;
    };
    for (const k of KS) expect(uses(k), `${k}`).toBe(2);
  });
  it('a count that leaks away does so at the pace at which it is counted', () => {
    const presses = (strength: number, own = 1): number => {
      const s = make([{ strength, rules: [{ form: 'memory', when: 'press:fire', name: 'n', add: 1, strength: own }, { form: 'memory', name: 'n', leak: 6 }, { form: 'memory', if: ['[mem:n] >= 3'], name: 'on', set: 1 }] }], air()); let p = 0;
      for (let i = 0; i < 400 && !s.w.bodies[0]!.mem.on; i++) { if (i % 12 === 1) p++; go(s, 1, () => (i % 12 === 1 ? FIRE : 0)); } return p;
    };
    for (const k of KS) expect(presses(k), `${k}`).toBe(presses(1));
    expect(presses(1)).toBeLessThan(10); expect(presses(1, 2)).toBe(presses(1)); // a strength that is written on the rule itself is no other
  });
  it('a rule that writes out who is moved is the same kind as one that leaves it out', () => {
    for (const k of KS) for (const what of [{}, { what: 'you' }]) {
      const blink = (up: number, more: object = {}): RuleData => ({ form: 'place', tag: 'blink', when: 'press:fire', offset: ['up', up], ...more }) as unknown as RuleData, s = make([rules(blink(1)), { strength: k, replaces: { blink: 0 }, rules: [blink(3, what)] }], air());
      go(s, 3, (i) => (i === 1 ? FIRE : 0)); expect(s.w.bodies[0]!.p.y, `${k}`).toBeCloseTo(103, 9);
    }
  });
  it('until a stored number gets its first value from the block, the ordinary rule gives it one', () => {
    const row = (set: number): RuleData[] => [{ form: 'memory', tag: 'boost', slot: 'accelerate', name: 'share', set }, { form: 'kick', tag: 'boost', slot: 'accelerate', axis: 'travel', keep: '[mem:share]' } as RuleData];
    for (const k of [0, 1e-6, 0.25, 0.999, 1]) { const s = make([rules(...row(1)), { strength: k, replaces: { boost: 0 }, rules: row(1) }], air()); s.w.bodies[0]!.v = { x: 0, y: 0, z: -10 }; for (let i = 0; i < 3; i++) { go(s, 1); expect(-s.w.bodies[0]!.v.z, `${k}, step ${i}`).toBeCloseTo(10, 9); } }
  });
  it('the ordinary rule goes on doing so until then', () => {
    const grip = (k: number): number[] => {
      const s = make([rules({ form: 'memory', tag: 'grip', slot: 'timers', name: 'grip', set: 'if([time] > 0.05, 0.2, 1)' } as RuleData), { strength: k, replaces: { grip: 0 }, rules: [{ form: 'memory', tag: 'grip', when: 'press:fire', name: 'grip', set: 5 }] }], air());
      return [1, 29, 3].map((n, j) => { go(s, n, () => (j === 2 ? FIRE : 0)); return s.w.bodies[0]!.mem.grip!; });
    };
    expect(grip(0)).toEqual([1, 0.2, 0.2]); for (const k of KS) expect(grip(k), `${k}`).toEqual([1, 0.2, 5]);
    const kept = (k: number): number => { const s = make([rules({ form: 'memory', tag: 'boost', slot: 'accelerate', name: 'share', set: 1 }, { form: 'kick', tag: 'other', slot: 'accelerate', axis: 'travel', keep: '[mem:share]' } as RuleData), { strength: k, replaces: { boost: 0 }, rules: [{ form: 'memory', tag: 'boost', when: 'press:fire', name: 'share', set: 1 }] }], air()); s.w.bodies[0]!.v = { x: 0, y: 0, z: -10 }; go(s, 3); return -s.w.bodies[0]!.v.z; };
    for (const k of [0, ...KS]) expect(kept(k), `${k}`).toBeCloseTo(10, 9);
    // but a rule that a third block switches off stays off
    const s = make([rules({ form: 'memory', tag: 'm', name: 'x', set: 1 }), { replaces: { m: 0 }, rules: [{ form: 'memory', tag: 'm', when: 'press:fire', name: 'x', set: 7 }] }, { replaces: { m: 0 }, rules: [] }], air()); go(s, 3); expect(s.w.bodies[0]!.mem.x).toBeUndefined();
  });
  it('a block with a timer or count of its own does not make the ordinary one run twice as fast', () => {
    const both = (k: number, row: RuleData[], keys: (i: number) => number): number => { const s = make([rules(...row), { strength: k, replaces: { t: 0 }, rules: row }], air()); go(s, 60, keys); return s.w.bodies[0]!.mem.n!; };
    const timer: RuleData[] = [{ form: 'memory', tag: 't', when: 'press:fire', name: 'n', set: 2 }, { form: 'memory', tag: 't', slot: 'timers', name: 'n', leak: 1 }], count = [{ form: 'memory', tag: 't', when: 'press:fire', name: 'n', add: 1 }, { form: 'memory', tag: 't', if: ['[mem:n] >= 2'], name: 'on', set: 1 }] as unknown as RuleData[];
    for (const k of [0, 0.001, ...KS]) { expect(both(k, timer, (i) => (i === 1 ? FIRE : 0)), `timer at ${k}`).toBeCloseTo(both(1, timer, (i) => (i === 1 ? FIRE : 0)), 9); expect(both(k, count, (i) => (i === 1 ? FIRE : 0)), `count at ${k}`).toBe(1); }
  });
  it('being moved out of a wall takes you out of it and no further, however strong', () => {
    const out = (strength: number, pieces: PieceData[]): number => { const s = make([{ strength, rules: [{ form: 'spring', slot: 'stuck', if: ['stuck'], target: 'overlap', result: 'position', sum: 1 } as RuleData] }], air(pieces)); go(s, 20); return s.w.bodies[0]!.p.x; };
    const wall: PieceData = { at: [-1.35, 101, 0], size: [2, 4, 4] }, corridor: PieceData[] = [wall, { at: [1.65, 101, 0], size: [2, 4, 4] }];
    for (const k of [1.5, 2, 3]) { expect(out(k, [wall]), `${k}`).toBeCloseTo(out(1, [wall]), 9); expect(Math.abs(out(k, corridor)), `${k}`).toBeLessThan(0.3); }
  });
  it('the push on the other one grows with the strength as yours does', () => {
    for (const k of [0.001, 0.5, 1, 2]) {
      const s = make([{ strength: k, rules: [{ form: 'spring', slot: 'stuck', if: ['stuck'], target: 'overlap', result: 'speed', share: 0.2, other: 1, keep: 1 } as RuleData] }], air([box([0, 101, -0.6])])); go(s, 1);
      expect(len(s.w.bodies[0]!.v)).toBeGreaterThan(0); expect(len(s.w.bodies[1]!.v), `${k}`).toBeCloseTo(len(s.w.bodies[0]!.v), 6);
    }
  });
});

describe('copies and blends', () => {
  const reg = loadAll(), result = (b: Parameters<typeof runDemo>[1], strength: number): number => runDemo(reg, b, picksOf(b).map((c) => (c.id === b.id ? { ...c, strength } : c))).value;
  it('a copy does what the block did at its strength', () => {
    for (const id of ['superslide', 'hess', 'line-rider-fling', 'rocket-jump-quake', 'grenade-jump-quake', 'superswim', 'tm-drift', 'crouch-jump-kztimer', 'bhop-quake-3', 'short-charge']) for (const k of [0.5, 2]) {
      const b = reg.data.blocks.find((x) => x.id === id); if (!b) throw new Error(`No block ${id}`);
      const c = { ...copyOf(reg, { id, strength: k }, 'copy'), id, demo: b.demo }, own = (strength: number): number => runDemo(reg, c, picksOf(b).map((q) => (q.id === id ? { ...q, own: c, strength } : q))).value;
      expect(own(1), `${id} at ${k}`).toBeCloseTo(result(b, k), 6);
    }
  });
  it('a copy fades what it switches off as the block does', () => { const b = reg.data.blocks.find((x) => x.replaces && Object.values(x.replaces).includes(0))!, tag = Object.keys(b.replaces!).find((t) => b.replaces![t] === 0)!; expect([0.25, 1, 3].map((k) => copyOf(reg, { id: b.id, strength: k }, 'copy').replaces![tag])).toEqual([0.75, 0, 0]); });
  it('a trick that needs two key presses needs two after the first step of a blend', () => {
    const tap: RuleData[] = [{ form: 'memory', when: 'press:jump', name: 'n', add: 1 }, { form: 'memory', if: ['[mem:n] >= 2'], name: 'on', set: 1 }], block = (id: string, r: RuleData[]): Parameters<typeof morph>[0] => ({ ...copyOf(reg, { id: 'dash', strength: 1 }, id), units: {}, rules: r }) as Parameters<typeof morph>[0];
    for (const t of [0, 0.001, 0.4]) { const m = morph(block('a', tap), block('b', []), t), s = make([{ rules: m.rules, units: m.units }], air()); let presses = 0; while (!s.w.bodies[0]!.mem.on && presses < 9) { presses++; go(s, 4, (i) => (i === 1 ? JUMP : 0)); } expect(presses, `${t}`).toBe(2); }
  });
});
