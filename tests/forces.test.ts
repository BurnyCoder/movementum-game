/** Rails, zones, actions, blasts paid out over time: each test pins down one behaviour that a row relied on and once got wrong. */
import { describe, expect, it } from 'vitest';
import { perform } from '../src/hands/perform';
import { keyBit } from '../src/forms/readings';
import { step } from '../src/sim/schedule';
import type { StackBlock } from '../src/rows/compile';
import type { LevelData, PieceData, RuleData } from '../src/rows/schema';
import { hashWorld } from '../src/sim/snapshot';
import { Rerun, Session } from '../src/game/session';
import { loadAll } from '../tools/data';
import { flat, ground, make, push } from './helpers';

const empty = (pieces: PieceData[] = [], at: [number, number, number] = [0, 100, 0]): LevelData => ({ ...flat([], at), pieces: pieces.length ? pieces : [{ at: [0, -500, 0], size: [1, 1, 1] }] });
const rules = (...r: RuleData[]): StackBlock => ({ rules: r });
const pullDown = (accel: number): RuleData => ({ form: 'pull', tag: 'gravity', slot: 'before move', measure: 'down', push: 'down', baseBelow: accel });

describe('portals', () => {
  it('let you out along their exit, whichever side you go in by, with the view turned as far as the speed', () => {
    for (const side of [1, -1]) { // in going -z, and in going +z
      const level: LevelData = { ...loadAll().expand(empty([{ kind: 'portal', at: [0, 100, -20 * side], size: [8, 8, 2], exit: { at: [500, 100, 0], yaw: 90 } }])) };
      const { P, w } = make([rules()], level);
      push(w, 0, 0, -400 * side);
      const yaw = side === 1 ? 0 : Math.PI;
      for (let i = 0; i < 400 && w.bodies[0]!.p.x < 400; i++) step(P, w, { keys: 0, yaw, pitch: 0 });
      const b = w.bodies[0]!;
      expect(b.p.x).toBeGreaterThan(400); expect(b.v.x).toBeCloseTo(-10, 6); expect(b.v.z).toBeCloseTo(0, 6); // yaw 90 looks along -x
      expect(Math.cos(b.yaw - Math.PI / 2)).toBeCloseTo(1, 9);
    }
  });
});

describe('rails', () => {
  const rail = (path: [number, number, number][]): LevelData => empty([{ at: [0, 0, 0], shape: 'rail', path }], [0, path[0]![1], 0]);
  const stay: RuleData = { form: 'spring', target: 'path', result: 'position', letsGoAt: 1 };
  it('cost nothing in bends: twenty bends of ten degrees leave the speed as it was', () => {
    const path: [number, number, number][] = [[0, 100, 0]];
    for (let i = 0, a = 0; i < 20; i++, a += Math.PI / 18) { const [x, y, z] = path[i]!; path.push([x + 4 * Math.sin(a), y, z - 4 * Math.cos(a)]); }
    const { P, w } = make([rules(stay)], rail(path));
    push(w, 0, 0, -800);
    perform(P, w, { steps: [{}] }, 3);
    expect(Math.hypot(w.bodies[0]!.v.x, w.bodies[0]!.v.z)).toBeCloseTo(20, 6);
  });
  it('make no speed on the level, and pay for height like a slope without friction', () => {
    const go = (drop: number): number => { const { P, w } = make([rules(pullDown(20), stay)], rail([[0, 100, 0], [0, 100 - drop, -40]])); push(w, 0, 0, -400); perform(P, w, { steps: [{}] }, 1); return Math.hypot(w.bodies[0]!.v.y, w.bodies[0]!.v.z); };
    expect(go(0)).toBeCloseTo(10, 2); // the fall of the first tick, before you are on the rail, is turned along it
    expect(go(10)).toBeCloseTo(10 + 20 * Math.sin(Math.atan(0.25)), 2); // one second of g sin(a)
  });
  it('let go at their end', () => {
    const { P, w } = make([rules(pullDown(20), stay)], rail([[0, 100, 0], [0, 100, -10]]));
    push(w, 0, 0, -400);
    perform(P, w, { steps: [{}] }, 1.5);
    expect(w.bodies[0]!.p.z).toBeLessThan(-14); expect(w.bodies[0]!.p.y).toBeLessThan(98);
  });
});

describe('zones and moving solids', () => {
  it('a stream turns with its piece', () => {
    const v = (yaw: number): { x: number; z: number } => { const { P, w } = make([rules()], empty([{ at: [0, 100, 0], size: [20, 20, 20], zone: true, yaw, flow: { dir: [0, 0, -1], speed: 5 }, rules: [{ form: 'carry', giver: 'zone', sideways: 1, already: 1, as: 'your speed' }] }])); perform(P, w, { steps: [{}] }, 0.1); return w.bodies[0]!.v; };
    expect(v(0).z).toBeCloseTo(-5, 6); expect(v(90).x).toBeCloseTo(-5, 6); expect(v(90).z).toBeCloseTo(0, 6);
  });
  it('a wall that runs into you tells the rules about it', () => {
    const { P, w } = make([rules({ form: 'memory', when: 'wall', name: 'hits', add: 1 })], empty([{ at: [-3, 101, 0], size: [2, 6, 6], motion: { by: [4, 0, 0], every: 4, shape: 'triangle' } }]));
    perform(P, w, { steps: [{}] }, 1.5);
    expect(w.bodies[0]!.mem.hits).toBeGreaterThan(0);
  });
});

describe('readings', () => {
  it('gravity is the sum of all pulls that carry its name', () => {
    const { P, w } = make([rules(pullDown(20), pullDown(5), { form: 'memory', name: 'g', set: '[gravity]' })], empty());
    perform(P, w, { steps: [{}] }, 0.1);
    expect(w.bodies[0]!.mem.g).toBeCloseTo(25, 6);
  });
  it('sees the drop in front of the feet', () => {
    const drop = (z: number): number => { const { P, w } = make([rules(...ground(), { form: 'memory', name: 'd', set: '[drop ahead:1]' })], { ...flat([], [0, 0.001, z]), pieces: [{ at: [0, -0.5, 0], size: [10, 1, 10] }, { at: [0, -2.5, -10], size: [10, 1, 10] }] }); push(w, 0, 0, -40); step(P, w, { keys: 0, yaw: 0, pitch: 0 }); return w.bodies[0]!.mem.d!; };
    expect(drop(0)).toBeLessThan(0.1); expect(drop(-4.5)).toBeCloseTo(2, 1);
  });
});

describe('actions and kicks', () => {
  it('two actions side by side both turn a rule down, and each ends on its own', () => {
    const { P, w } = make([rules({ form: 'kick', tag: 'engine', slot: 'force', axis: 'up', add: '8 * [dt]' },
      { form: 'action', name: 'one', mutes: { engine: 0.5 } }, { form: 'action', name: 'two', beside: true, mutes: { engine: 0.5 } },
      { form: 'action', name: 'two', beside: true, end: true, if: ['[time] > 1'] })], empty());
    const speed = (seconds: number): number => { const v = w.bodies[0]!.v.y; perform(P, w, { steps: [{}] }, seconds); return w.bodies[0]!.v.y - v; };
    speed(0.5);
    expect(speed(0.25)).toBeCloseTo(0.5, 1);
    expect(w.bodies[0]!.also).toHaveProperty('two');
  });
  it('a kick spread over time adds up to the whole kick', () => {
    const { P, w } = make([rules({ form: 'kick', when: 'press:fire', axis: 'up', add: 6, spread: 0.25 })], empty());
    perform(P, w, { steps: [{ hold: ['fire'], for: 0.05 }, {}] }, 1);
    expect(w.bodies[0]!.v.y).toBeCloseTo(6, 9);
  });
  it('friction may shrink the whole speed, upward part included', () => {
    const v = (wholeShrinks: boolean): number => { const { P, w } = make([rules({ form: 'pull', slot: 'friction', measure: 'flat', limit: 0, shareAbove: 5, verticalChanges: 0, wholeShrinks })], empty()); w.bodies[0]!.v = { x: 0, y: 3, z: -4 }; perform(P, w, { steps: [{}] }, 0.2); return w.bodies[0]!.v.y; };
    expect(v(false)).toBeCloseTo(3, 9); expect(v(true)).toBeLessThan(1.2);
  });
});

describe('a level that hands out tricks', () => {
  const reg = loadAll();
  const level: LevelData = { ...flat([], [0, 0.001, 0]), id: 'lesson', pieces: [{ at: [0, -5, 0], size: [40, 10, 400] },
    { at: [0, 5, -5], size: [40, 10, 2], zone: true, gives: ['bhop', 'hop-cap'] },
    { at: [0, 5, -10], size: [40, 10, 2], zone: true, tune: { id: 'hop-cap', path: '0.push.rotate', lo: 0, hi: 180, label: 'x', unit: 'deg' } },
    { at: [0, 5, -45], size: [40, 10, 4], zone: true, takes: ['hop-cap'] }] };
  const run = (by: (s: Session) => void = () => undefined): Session => {
    const s = new Session(reg, { level, chosen: [{ id: 'base', strength: 1 }], body: 'person' });
    for (let i = 0; i < 960; i++) { s.tick({ keys: keyBit('forward') | (i < 450 ? keyBit('sprint') : 0) | keyBit('jump'), /* without sprinting the cap is lower, so there is something to correct */ yaw: 0, pitch: 0 }); by(s); }
    return s;
  };
  it('gives and takes on its own, and a replay does the same without being told', () => {
    const s = run(), r = s.replay();
    expect(r.commands).toEqual([]); expect(s.touched).toBe(false);
    expect(r.stack.map((c) => c.id)).toEqual(['base']); expect(s.setup.chosen.map((c) => c.id)).toEqual(['base', 'bhop']);
    const again = new Rerun(reg, r, level);
    expect(again.check()).toBe(true); expect(hashWorld(again.session.w)).toBe(r.hash);
  });
  it('lets you turn the offered slider without spoiling the run, and no other', () => {
    const turn = (path: string, value: unknown) => (s: Session): void => { const c = s.setup.chosen.find((x) => x.id === 'hop-cap'); if (c && s.w.bodies[0]!.p.z < -15 && !c.edits) s.restack(s.setup.chosen.map((x) => (x === c ? { ...x, edits: { [path]: value } } : x))); };
    const good = run(turn('0.push.rotate', '180 deg')), bad = run(turn('0.limit', 100)), plain = run();
    expect(good.touched).toBe(false); expect(bad.touched).toBe(true);
    expect(Math.abs(good.w.bodies[0]!.v.z)).toBeGreaterThan(Math.abs(plain.w.bodies[0]!.v.z) * 1.5);
    expect(new Rerun(reg, good.replay(), level).check()).toBe(true);
  });
});

describe('a zone without weapons', () => {
  it('lets nobody fire inside, and gives the weapon back outside', () => {
    const reg = loadAll(), highest = (pieces: PieceData[]): number => {
      const level: LevelData = { ...flat([], [0, 0.01, 0]), id: 'range', pieces: [{ at: [0, -0.5, 0], size: [40, 1, 40] }, ...pieces] };
      const s = new Session(reg, { level, chosen: ['base-tf2', 'rocket-jump-tf2'].map((id) => ({ id, strength: 1 })), body: 'person' });
      let top = 0;
      for (let i = 0; i < 300; i++) { s.tick({ keys: i < 10 ? 0 : keyBit('fire') | keyBit('crouch') | (i < 14 ? keyBit('jump') : 0), yaw: 0, pitch: -Math.PI / 2 }); top = Math.max(top, s.w.bodies[0]!.p.y); }
      return top;
    };
    const free = highest([]), banned = highest([{ kind: 'no-weapons', at: [0, 20, 0], size: [40, 40, 40] }]), beside = highest([{ kind: 'no-weapons', at: [10, 20, 0], size: [10, 40, 40] }]);
    expect(free).toBeGreaterThan(8); expect(banned).toBeLessThan(2); expect(beside).toBeCloseTo(free, 9);
  });
});
