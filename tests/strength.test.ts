/** The strength slider from 0 to 3. Each test pins down a fault that the fifth look at the simulation found (reports/reviews/2026-12-25-audit-of-the-game.md). */
import { describe, expect, it } from 'vitest';
import { keyBit } from '../src/forms/readings';
import { runDemo } from '../src/hands/demo';
import type { RuleData } from '../src/rows/schema';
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
  it('the push on the other one grows with the strength as yours does', () => {
    for (const k of [0.001, 0.5, 1, 2]) {
      const s = make([{ strength: k, rules: [{ form: 'spring', slot: 'stuck', if: ['stuck'], target: 'overlap', result: 'speed', share: 0.2, other: 1, keep: 1 } as RuleData] }], air([box([0, 101, -0.6])])); go(s, 1);
      expect(len(s.w.bodies[0]!.v)).toBeGreaterThan(0); expect(len(s.w.bodies[1]!.v), `${k}`).toBeCloseTo(len(s.w.bodies[0]!.v), 6);
    }
  });
});
