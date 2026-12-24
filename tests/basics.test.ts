import { describe, expect, it } from 'vitest';
import { perform } from '../src/hands/perform';
import * as D from '../src/sim/dmath';
import { keyBit } from '../src/forms/readings';
import { step } from '../src/sim/schedule';
import type { StackBlock } from '../src/rows/compile';
import type { World } from '../src/sim/types';
import { flat, ground, make, push, speedU, U } from './helpers';

describe('reproducible maths agrees with the built-in functions', () => {
  it('to within 1e-12', () => {
    for (let i = -400; i <= 400; i++) {
      const x = i / 37;
      expect(D.sin(x)).toBeCloseTo(Math.sin(x), 12); expect(D.cos(x)).toBeCloseTo(Math.cos(x), 12);
      expect(D.atan(x)).toBeCloseTo(Math.atan(x), 12); expect(D.exp(x) / Math.exp(x)).toBeCloseTo(1, 12);
      expect(D.atan2(x, 3 - x)).toBeCloseTo(Math.atan2(x, 3 - x), 12);
      if (x > 0) { expect(D.log(x)).toBeCloseTo(Math.log(x), 12); expect(D.pow(x, 1.7) / x ** 1.7).toBeCloseTo(1, 11); }
    }
  });
});

describe('walking and jumping', () => {
  it('settles at the run speed and stops when keys are released', () => {
    const { P, w } = make([{ rules: ground() }]);
    perform(P, w, { steps: [{ hold: ['forward'] }] }, 2);
    expect(speedU(w)).toBeCloseTo(320, 0);
    expect(w.bodies[0]!.standing).toBe(true);
    perform(P, w, { steps: [{}] }, 2);
    expect(speedU(w)).toBeLessThan(0.01);
  });
  it('jumps to about v^2 / 2g and lands', () => {
    const { P, w } = make([{ rules: ground() }]);
    let top = 0;
    perform(P, w, { steps: [{ hold: ['jump'], for: 0.02 }, {}] }, 1.2, (x) => { top = Math.max(top, x.bodies[0]!.p.y); });
    expect(top / U).toBeGreaterThan(43); expect(top / U).toBeLessThan(46);
    expect(w.bodies[0]!.standing).toBe(true); expect(w.bodies[0]!.p.y).toBeLessThan(0.01);
  });
  it('is stopped by a wall and slides along it', () => {
    const { P, w } = make([{ rules: ground() }], flat([{ at: [0, 2, -5], size: [100, 4, 1] }]));
    perform(P, w, { steps: [{ hold: ['forward', 'right'] }] }, 2);
    expect(w.bodies[0]!.p.z).toBeGreaterThan(-4.5 + 0.4 - 0.01); expect(w.bodies[0]!.v.z).toBeCloseTo(0, 6); expect(w.bodies[0]!.v.x).toBeGreaterThan(5);
  });
  it('climbs stairs only with a step height', () => {
    const stairs = flat([{ at: [0, 0.9, -7], size: [4, 1.8, 10], shape: 'stairs', yaw: 90, steps: 10 }]);
    const go = (stepUp: number): number => { const { P, w } = make([{ rules: [...ground(), { form: 'hit', stepUp }] }], stairs); perform(P, w, { steps: [{ hold: ['forward'] }] }, 1.4); return w.bodies[0]!.p.y; };
    expect(go(0)).toBeLessThan(0.1); expect(go(0.45)).toBeGreaterThan(1);
  });
});

describe('air strafing and surfing come from one pull rule', () => {
  const air = (limit: string, accel: number) => ({ form: 'pull' as const, if: ['!standing'], measure: 'keys', limit: `min([wish speed], ${limit})`, baseBelow: `${accel} * [wish speed]`, verticalChanges: 0 });
  const strafe = (limit: string, accel: number, rate = 100): number => {
    const { P, w } = make([{ rules: [...ground({ gravity: 0 }), air(limit, accel)] }], flat([], [0, 50, 0]), { rate });
    push(w, 0, 0, -320);
    perform(P, w, { steps: [{ hold: ['right'], view: 'travel', turn: '0 deg' }] }, 1);
    return speedU(w);
  };
  it('Half-Life 1: 320 to 438.6 u/s in one second of perfect strafing at 100 Hz', () => { expect(strafe('30 u/s', 10)).toBeCloseTo(438.6, 0); });
  it('an air limit of 60 gives 680', () => { expect(strafe('60 u/s', 1000)).toBeCloseTo(680, 0); });
  it('surfing: gravity along a steep ramp turns into speed, and you do not fall off', () => {
    const { P, w } = make([{ rules: [...ground(), air('30 u/s', 150)] }], flat([{ at: [0, 30, -100], size: [12, 9, 240], shape: 'roof' }], [3.2, 32.4, -5]));
    push(w, 0, 0, -400);
    perform(P, w, { steps: [{ hold: ['left'], view: { vec: [0, 0, -1] } }] }, 3);
    const b = w.bodies[0]!;
    expect(b.standing).toBe(false); expect(b.p.y).toBeGreaterThan(26); expect(-b.p.z).toBeGreaterThan(25);
  });
});

describe('back hopping is the hop cap with another push direction', () => {
  // Values of Half-Life 2 (2007): research/reports/quake-source.md
  const hop = (dir: string): number[] => {
    const cap = { form: 'pull' as const, when: 'jump', measure: 'flat', limit: '209 u/s', baseAbove: 'none', push: dir, verticalChanges: 0 };
    const { P, w } = make([{ rules: [...ground({ friction: 0, accel: 0, jump: '160 u/s' }), cap, { form: 'pull', slot: 'end', measure: 'flat', limit: '3500 u/s', baseAbove: 'none' }] }]);
    push(w, 0, 0, -352);
    const out: number[] = [];
    let last = 0;
    perform(P, w, { steps: [{ hold: ['jump'], view: { of: 'travel', rotate: '180 deg' } }] }, 2.4, (x) => { const s = speedU(x); if (Math.abs(s - last) > 1) out.push(Math.round(s)); last = s; });
    return out;
  };
  it('pushes along the view: 495, 781, 1353, 2497, then the top speed 3500', () => { expect(hop('facing')).toEqual([495, 781, 1353, 2497, 3500]); });
  it('pushes along the travel: the ordinary cap', () => { expect(hop('travel')).toEqual([209]); });
});

describe('slopes, floors and edges', () => {
  const slope = (deg: number): ReturnType<typeof flat> => ({ ...flat([], [0, 5 / Math.cos((deg * Math.PI) / 180) - 5 + 0.4 * Math.tan((deg * Math.PI) / 180) + 0.02, 0]), pieces: [{ at: [0, -5, 0], size: [2000, 10, 2000], pitch: deg }] });
  it('walking uphill makes progress in every tick and keeps the run speed', () => {
    const { P, w } = make([{ rules: [...ground(), { form: 'hit', stepUp: '18 u' }] }], slope(20));
    perform(P, w, { steps: [{ hold: ['forward'] }] }, 1);
    let last = w.bodies[0]!.p.z, still = 0;
    perform(P, w, { steps: [{ hold: ['forward'] }] }, 1, (x) => { if (Math.abs(x.bodies[0]!.p.z - last) < 1e-6) still++; last = x.bodies[0]!.p.z; });
    expect(still).toBe(0); expect(speedU(w)).toBeGreaterThan(315);
  });
  it('a body that starts inside the floor is pushed out and stands', () => {
    const { P, w } = make([{ rules: [...ground(), { form: 'spring', slot: 'stuck', if: ['stuck'], target: 'overlap', result: 'position', sum: 1 }] }], flat([], [0, -0.05, 0]));
    perform(P, w, { steps: [{}] }, 0.1);
    expect(w.bodies[0]!.standing).toBe(true); expect(w.bodies[0]!.p.y).toBeGreaterThan(0);
  });
  it('an edge guard stops you at the edge, and only while its condition holds', () => {
    const plate: ReturnType<typeof flat> = { ...flat(), pieces: [{ at: [0, -0.5, 0], size: [4, 1, 4] }] };
    const run = (keys: 'crouch'[]): number => { const { P, w } = make([{ rules: [...ground(), { form: 'hit', if: ['key:crouch'], edgeDrop: 0.6 }] }], plate); perform(P, w, { steps: [{ hold: ['forward', ...keys] }] }, 1); return w.bodies[0]!.p.y; };
    expect(run(['crouch'])).toBeGreaterThan(-0.01); expect(run([])).toBeLessThan(-1);
  });
  it('a second tap right after a jump does not jump again from the same take-off', () => {
    const { P, w } = make([{ rules: [...ground().filter((r) => r.tag !== 'jump'), { form: 'kick', when: 'press:jump', slot: 'jump', if: ['standing'], early: 0.1, late: 0.1, keep: 0, add: '270 u/s', then: ['jump'] }] }]);
    let jumps = 0;
    for (let i = 0; i < 12; i++) { step(P, w, { keys: i % 2 ? keyBit('jump') : 0, yaw: 0, pitch: 0 }); jumps += w.events.filter((e) => e.name === 'jump').length; }
    expect(jumps).toBe(1);
  });
});

describe('one pull per direction of the world', () => {
  it('fills up a slow direction even when the speed along the keys is already full', () => {
    const climb = (eachAxis: boolean): number => { const { P, w } = make([{ rules: [{ form: 'pull', measure: { vec: [0, 0.6, -0.8] }, limit: 10, baseBelow: 50, eachAxis }] }], flat([], [0, 100, 0])); w.bodies[0]!.v = { x: 0, y: 0, z: -20 }; perform(P, w, { steps: [{}] }, 0.5); return w.bodies[0]!.v.y; };
    expect(climb(false)).toBeCloseTo(0, 6); expect(climb(true)).toBeCloseTo(6, 6);
  });
});

describe('stuck, blasts and memory', () => {
  it('a jump key held through 100 ticks gives one jump event per landing', () => {
    const { P, w } = make([{ rules: ground() }]);
    let jumps = 0;
    for (let i = 0; i < 240; i++) { step(P, w, { keys: keyBit('jump'), yaw: 0, pitch: 0 }); jumps += w.events.filter((e) => e.name === 'jump').length; }
    expect(jumps).toBeGreaterThanOrEqual(2); expect(jumps).toBeLessThanOrEqual(4);
  });
  it('five blasts saved up while stuck are paid out together', () => {
    const { P, w } = make([{ rules: [{ form: 'kick', when: 'press:fire', add: '250 u/s' }, { form: 'hit', if: ['stuck'], blocked: 'stay', whenStuck: 1 }] }], flat([{ at: [0, 1, 0], size: [2, 2, 2] }]));
    for (let i = 0; i < 40; i++) step(P, w, { keys: i % 8 === 1 ? keyBit('fire') : 0, yaw: 0, pitch: 0 });
    expect(w.bodies[0]!.stuck).toBe(true); expect(w.bodies[0]!.p.y).toBeCloseTo(0.001, 6); expect(w.bodies[0]!.v.y / U).toBeCloseTo(1250, 6);
  });
});

describe('the slider list', () => {
  it('has no form slider that shadows a shared card setting', async () => {
    const { CARD, FORMS } = await import('../src/forms/vocabulary');
    for (const [id, f] of Object.entries(FORMS)) for (const s of Object.keys(f.sliders)) expect(CARD[s], `${id}.${s}`).toBeUndefined();
  });
});

describe('thrown things', () => {
  const thing = (speed: number, damage: number) => ({ speed, from: 0.5, goesOff: ['fuse'], fuse: 0.05, reach: 20, rules: [{ form: 'blast' as const, damage, perPoint: 0.1, reach: 20 }] });
  it('throws the thing that the rule names, also when there are several', () => {
    const { P, w } = make([{ rules: ground() }, { rules: [{ form: 'memory', name: 'x', when: 'press:fire', then: ['throw:fast'] }], things: { slow: thing(1, 0), fast: thing(50, 0) } }]);
    perform(P, w, { steps: [{ hold: ['fire'] }] }, 2 * P.dt);
    expect(w.projectiles.map((q) => Math.round(Math.hypot(q.v.x, q.v.y, q.v.z)))).toEqual([50]);
  });
  it('lets the oldest one go off when there are too many, and you feel it once', () => {
    const { P, w } = make([{ rules: ground() }, { rules: [{ form: 'memory', name: 'x', slot: 'end', when: 'press:fire', then: ['throw:mine'] }], things: { mine: { ...thing(0, 100), fuse: 100, from: 0, most: 1, tooMany: 'oldest goes off' } } }]);
    const speeds: number[] = [];
    perform(P, w, { steps: [{ hold: ['fire'], for: 0.1 }, { for: 0.1 }, { hold: ['fire'] }] }, 0.3, (x) => speeds.push(x.bodies[0]!.v.y));
    expect(Math.max(...speeds)).toBeGreaterThan(9); expect(Math.max(...speeds)).toBeLessThan(10.01);
  });
});

describe('thrown things and blasts', () => {
  const thrower = (blast: Record<string, unknown>, thing: Record<string, unknown> = {}): StackBlock => ({ rules: [{ form: 'memory', slot: 'end', name: 'shots', add: 1, uses: 1, then: ['throw:shell'] }], things: { shell: { speed: 40, aim: 'view', ...thing, rules: [{ form: 'blast', damage: 1, perPoint: 10, reach: 8, ...blast }] } } });
  const after = (block: StackBlock, level: ReturnType<typeof flat>, seconds: number): World => { const { P, w } = make([block], level); perform(P, w, { steps: [{}] }, seconds); return w; };
  it('pushes away from the spot that was hit, even if the blast is measured from a lifted point', () => {
    const wall: ReturnType<typeof flat> = { ...flat([], [0, 100, 0]), pieces: [{ at: [0, 100, -2.4], size: [20, 20, 2] }] };
    const push = (aimedFrom: string): number => after(thrower({ lift: 2, aimedFrom }), wall, 0.08).bodies[0]!.v.z;
    expect(push('lifted point')).toBeLessThan(0);
    expect(push('where it hit')).toBeGreaterThan(0);
  });
  it('speeds a rocket up along its flight, but not beyond its top speed', () => {
    const v = after(thrower({}, { speed: 10, engine: 100, topSpeed: 60 }), flat([], [0, 100, 0]), 1).projectiles[0]!.v;
    expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(60, 6);
  });
  it('starts the engine of a rocket only after its delay', () => {
    const speed = (seconds: number): number => { const v = after(thrower({}, { speed: 10, engine: 100, engineAfter: 0.3 }), flat([], [0, 100, 0]), seconds).projectiles[0]!.v; return Math.hypot(v.x, v.y, v.z); };
    expect(speed(0.25)).toBeCloseTo(10, 6);
    expect(speed(0.5)).toBeGreaterThan(25);
  });
  it('lets a wall protect you if the blast says so', () => {
    // A shell flies four metres ahead and waits there while a wall comes down in between.
    const gate: ReturnType<typeof flat> = flat([{ at: [0, 24, -2], size: [20, 20, 0.5], motion: { by: [0, -14, 0], every: 1, shape: 'triangle' } }]);
    const push = (walls: string): number => { const v = after(thrower({ walls }, { speed: 8, goesOff: ['fuse'], fuse: 0.5 }), gate, 0.52).bodies[0]!.v; return Math.hypot(v.x, v.z); };
    expect(push('do not matter')).toBeGreaterThan(4);
    expect(push('block it')).toBeCloseTo(0, 6);
  });
  it('stops a shell at a surface that its head start would skip', () => {
    const wall: ReturnType<typeof flat> = { ...flat([], [0, 100, 0]), pieces: [{ at: [0, 100, -1.5], size: [20, 20, 0.5] }] };
    const q = after(thrower({}, { prestep: 0.1, goesOff: ['button'] }), wall, 0.05).projectiles[0]!;
    expect(q.p.z).toBeGreaterThan(-1.25);
  });
});
