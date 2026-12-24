/** Collision cases that once went wrong: seams between plates, walls that move into you by a hair, and two walls within one step. */
import { describe, expect, it } from 'vitest';
import { perform } from '../src/hands/perform';
import { overlaps } from '../src/sim/collide';
import type { PieceData, RuleData } from '../src/rows/schema';
import { flat, make } from './helpers';

const air = (pieces: PieceData[], at: [number, number, number]): ReturnType<typeof flat> => ({ ...flat([], at), pieces });
const wallAt = (x: number): PieceData => ({ at: [x, 50, 0], size: [1, 100, 400] });

describe('collision', () => {
  it('a body slides through a round half-pipe without catching on the seams of its plates', () => {
    const down: RuleData = { form: 'pull', slot: 'before move', measure: 'down', push: 'down', baseBelow: 20 };
    const { P, w } = make([{ rules: [down] }], air([{ shape: 'halfpipe', at: [0, 10, 0], radius: 10, size: [20, 10, 60], steps: 96 }], [0, 0.03, 0]));
    w.bodies[0]!.v = { x: 5, y: 0, z: 0 };
    let bottom = 0;
    perform(P, w, { steps: [{}] }, 6, (x) => { const b = x.bodies[0]!; if (x.time > 5 && b.p.y < 0.2) bottom = Math.max(bottom, Math.abs(b.v.x)); });
    expect(bottom).toBeGreaterThan(4.2); // the box changes from one lower edge to the other at the bottom, which costs about one percent each time
  });
  it('a body that bounces without loss between two close walls keeps its speed', () => {
    const { P, w } = make([{ rules: [{ form: 'hit', where: 'wall', bounce: 2 }] }], air([wallAt(-1.3), wallAt(1.3)], [0.05, 10, 0]));
    w.bodies[0]!.v = { x: 150, y: 0, z: 0 };
    perform(P, w, { steps: [{}] }, 1);
    expect(Math.abs(w.bodies[0]!.v.x)).toBeCloseTo(150, 6);
  });
  it('a wall that moved half a millimetre into you still stops you', () => {
    const { P, w } = make([{ rules: [] }], air([wallAt(1)], [0.0995, 10, 0])); // the body reaches 0.4 m, the wall begins at 0.5
    w.bodies[0]!.v = { x: 40, y: 0, z: 0 };
    perform(P, w, { steps: [{}] }, 0.1);
    const b = w.bodies[0]!;
    expect(b.p.x).toBeLessThan(0.11); expect(overlaps(P.grid, b.p, b.half, b.height)[0]?.depth ?? 0).toBeLessThan(0.002);
  });
});
