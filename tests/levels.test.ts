/** Every timed course and puzzle ships with a run that solves it. The runs are simulated again here, so a change that breaks a level is noticed. */
import { describe, expect, it } from 'vitest';
import { loadAll } from '../tools/data';
import { needsSolution, stored, timeOf } from '../tools/rerun';
import { medalsOf } from '../tools/medals';
import { MEDALS } from '../src/modes/finish';
import { puzzleOf, refuse } from '../src/modes/puzzle';
import { readReplay } from '../src/rows/share';
import { Rerun } from '../src/game/session';
import presets from '../data/presets.json';

const reg = loadAll();
describe('levels can be finished', () => {
  for (const l of reg.data.levels.filter(needsSolution)) it(l.id, () => {
    const best = stored(l.id);
    expect(best, 'no solution stored: npm run solve').not.toBeNull();
    expect(timeOf(reg, best!)).toBeCloseTo(best!.time, 6);
  });
});

describe('around the levels', () => {
  it('every famous glitch on the menu opens something', () => {
    for (const p of presets as { game: string; blocks?: string[]; level?: string }[]) { expect((p.blocks?.length ?? 0) + (p.level ? 1 : 0), p.game).toBeGreaterThan(0); for (const id of p.blocks ?? []) expect(reg.block(id).demo, id).toBeDefined(); if (p.level) expect(reg.level(p.level), p.game).toBeDefined(); }
  });
  it('medals are made from the runs that ship today', () => { expect(medalsOf()).toEqual(MEDALS); });
  it('the stored run of a puzzle uses only what the puzzle allows', () => {
    for (const l of reg.data.levels.filter((x) => x.mode === 'puzzle')) { const b = stored(l.id); if (b) expect(refuse(l, b.replay.stack), l.id).toBeNull(); expect(puzzleOf(l), l.id).not.toBeNull(); }
  });
  it('a replay file gives the same run, and anything else is refused', () => {
    const b = stored('course-hop')!, r = readReplay(JSON.stringify(b.replay)), run = new Rerun(reg, r);
    while (run.step()) { /* to the end */ }
    expect(run.same()).toBe(true);
    expect(() => readReplay(JSON.stringify({ ...b.replay, track: 'zzzzzzzzzz,0,0,0' }))).toThrow('too long');
    for (const bad of ['{}', '[]', 'null', '{"level":"course-hop","body":"person","stack":[],"track":"","commands":[[1,"fly"]],"hash":1}', '{"level":"course-hop","body":"person","stack":[{"id":5}],"track":"","commands":[],"hash":1}']) expect(() => readReplay(bad), bad).toThrow();
  });
});
