/** Every row in data/ must be well formed; every demo must show its trick, and its control must remove it. */
import { describe, expect, it } from 'vitest';
import { registry } from '../src/rows/load';
import { checkBlock } from '../src/rows/schema';
import { runControl, runDemo, within } from '../src/hands/demo';

describe('all rows', () => {
  for (const b of registry.data.blocks) {
    it(`${b.id} is well formed`, () => { expect(checkBlock(b)).toEqual([]); });
    if (b.demo?.expect) it(`${b.id} works, and its control does not`, () => {
      const { value, world } = runDemo(registry, b);
      expect(Number.isFinite(value)).toBe(true);
      expect(within(value, b.demo!.expect!), `demo gave ${value}, expected ${JSON.stringify(b.demo!.expect)}; ${JSON.stringify({ p: world.bodies[0]!.p, v: world.bodies[0]!.v })}`).toBe(true);
      const c = runControl(registry, b);
      if (c !== null) expect(within(c, b.demo!.control!.expect), `control gave ${c}, expected ${JSON.stringify(b.demo!.control!.expect)}`).toBe(true);
    });
  }
});
