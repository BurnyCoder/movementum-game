/** Every timed course and puzzle ships with a run that solves it. The runs are simulated again here, so a change that breaks a level is noticed. */
import { describe, expect, it } from 'vitest';
import { loadAll } from '../tools/data';
import { needsSolution, stored, timeOf } from '../tools/rerun';

const reg = loadAll();
describe('levels can be finished', () => {
  for (const l of reg.data.levels.filter(needsSolution)) it(l.id, () => {
    const best = stored(l.id);
    expect(best, 'no solution stored: npm run solve').not.toBeNull();
    expect(timeOf(reg, best!)).toBeCloseTo(best!.time, 6);
  });
});
