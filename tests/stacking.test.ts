/** Everything can be put together with everything. Pairs are drawn with a fixed seed, so a failure can be repeated. */
import { describe, expect, it } from 'vitest';
import { loadAll } from '../tools/data';
import { picksOf, runDemo } from '../src/hands/demo';
import { FORMS, KEYS } from '../src/forms/vocabulary';
import type { Program } from '../src/forms/context';
import { compile, newWorld } from '../src/rows/compile';
import type { Block } from '../src/rows/schema';
import { random } from '../src/sim/dmath';
import { step } from '../src/sim/schedule';
import { isFinite3, len } from '../src/sim/vec';
import { make, flat } from './helpers';

const reg = loadAll();
let seed = 20261225;
const draw = (n: number): number => { const [s, x] = random(seed); seed = s; return Math.floor(x * n); };

describe('stacking', () => {
  it('250 random pairs of tricks run on the playground with random keys, without errors and with finite numbers', () => {
    const tricks = reg.data.blocks.filter((b) => b.demo), level = reg.level('playground')!, faults: string[] = [];
    let like: Program | undefined;
    for (let n = 0; n < 250; n++) {
      const a = tricks[draw(tricks.length)]!, b = tricks[draw(tricks.length)]!, names = `${a.id} + ${b.id}`;
      try {
        const stack = reg.stack([...picksOf(a), { id: b.id, strength: 1 }]), P: Program = compile(stack, level, like), w = newWorld(P, stack, level);
        like ??= P;
        let keys = 0;
        for (let i = 0; i < 60; i++) {
          if (i % 7 === 0) keys = draw(1 << KEYS.length);
          step(P, w, { keys, yaw: i * 0.05, pitch: (draw(100) - 50) / 60 });
          for (const q of [...w.bodies, ...w.projectiles]) if (!isFinite3(q.p) || !isFinite3(q.v)) throw new Error(`not finite at tick ${i}`);
        }
      } catch (e) { faults.push(`${names}: ${(e as Error).message}`); }
    }
    expect(faults).toEqual([]);
  });
  it('writing out the neutral value of every slider that a trick leaves alone changes nothing', () => {
    // Ground check, Hit response and Clock are left out: there a value that is written down replaces the one of an earlier block, so it is not the same as none.
    const settings = new Set(['ground', 'hit', 'clock']), changed: string[] = [];
    for (const b of reg.data.blocks) if (b.demo) {
      const c: Block = structuredClone(b);
      for (const r of c.rules as Record<string, unknown>[]) if (!settings.has(r.form as string)) for (const [name, s] of Object.entries(FORMS[r.form as 'pull'].sliders)) {
        if (r[name] === undefined && s.neutral !== null && s.neutral !== undefined && s.kind !== 'text' && !(r.form === 'kick' && r.parts !== undefined)) r[name] = s.neutral;
      }
      const x = runDemo(reg, b).value, y = runDemo(reg, c).value;
      if (x !== y) changed.push(`${b.id}: ${x} became ${y}`);
    }
    expect(changed).toEqual([]);
  }, 180_000); // two runs of every trick
  it('a body wedged between closing walls for a minute, with everything pushing on it, stays finite', () => {
    const push = { form: 'spring', target: 'overlap', result: 'force', stiffness: 1e6 }, wall = (x: number) => ({ at: [x, 1, 0] as [number, number, number], size: [1, 4, 4] as [number, number, number], motion: { by: [-Math.sign(x) * 0.5, 0, 0] as [number, number, number], every: 3, shape: 'triangle' as const } });
    const { P, w } = make([{ rules: [push, { ...push, result: 'speed', share: 3 }, { form: 'pull', measure: 'facing', baseBelow: 500 }, { form: 'kick', when: 'stuck', axis: 'normal', add: 50 }, { form: 'hit', bounce: 2 }] as never }], flat([wall(-1), wall(1)]));
    let most = 0;
    for (let i = 0; i < 7200; i++) { step(P, w, { keys: 0, yaw: Math.PI / 2, pitch: 0 }); const b = w.bodies[0]!; if (!isFinite3(b.p) || !isFinite3(b.v)) throw new Error(`not finite at tick ${i}`); most = Math.max(most, len(b.v)); }
    expect(most).toBeGreaterThan(1);
  });
});
