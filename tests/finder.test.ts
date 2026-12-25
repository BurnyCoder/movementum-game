/** The glitch finder: its map, its breeding and its look into a find. */
import { describe, expect, it } from 'vitest';
import { loadAll } from '../tools/data';
import { cellOf, Finder, SIZE } from '../src/finder/elites';
import { describe as told } from '../src/finder/recipe';
import type { LevelData } from '../src/rows/schema';

const reg = loadAll(), start = [{ id: 'base', strength: 1 }, { id: 'bhop', strength: 1 }];
const field: LevelData = { id: 'field', name: 'Field', spawn: { at: [0, 0.001, 0], speed: 5 }, floor: -1e4, pieces: [{ at: [0, -5, 0], size: [20000, 10, 20000] }] };
const options = { sliders: true, mix: true, ceiling: 100, steerable: false };
const results = (f: Finder): string => JSON.stringify(f.cells.map((c) => c && [c.result.held, c.chosen]));

describe('glitch finder', () => {
  it('puts a run into the cell of its kind', () => {
    const r = { held: 1, highest: 1, runaway: false };
    expect(cellOf({ ...r, air: 0, turning: 0 })).toBe(0); expect(cellOf({ ...r, air: 1, turning: 0 })).toBe(SIZE - 1); expect(cellOf({ ...r, air: 1, turning: 5000 })).toBe(SIZE * SIZE - 1);
  });
  it('fills more cells and never loses a better find; the same seed gives the same map', () => {
    const f = new Finder(reg, field, 'person', start, options, 3), before = f.cells.map((c) => c?.result.held ?? 0), first = f.filled.length;
    for (let i = 0; i < 150; i++) f.step();
    expect(f.filled.length).toBeGreaterThan(first); f.cells.forEach((c, i) => { expect(c?.result.held ?? 0).toBeGreaterThanOrEqual(before[i]!); });
    for (const c of f.filled) { expect(c.result.highest).toBeLessThanOrEqual(options.ceiling); expect(told(reg, c.chosen, start).every((t) => t.length > 3 && !t.includes('[object'))).toBe(true); }
    const g = new Finder(reg, field, 'person', start, options, 3);
    for (let i = 0; i < 150; i++) g.step();
    expect(results(g)).toBe(results(f));
  }, 90_000); // two searches: 17 s alone, longer while other programs run
  it('knows what named pieces do', () => {
    const wind: LevelData = { ...field, id: 'windy', pieces: [...field.pieces, { kind: 'thrust-zone', at: [0, 50, 0], size: [20000, 100, 20000] }] };
    const fastest = (map: LevelData): number => Math.max(...new Finder(reg, map, 'person', start, { ...options, ceiling: 1e4 }, 1).filled.map((c) => c.result.held));
    expect(fastest(wind)).toBeGreaterThan(2 * fastest(field));
  });
  it('only changes the hands when nothing else is allowed', () => {
    const f = new Finder(reg, field, 'person', start, { ...options, sliders: false, mix: false }, 1);
    for (let i = 0; i < 60; i++) f.step();
    for (const c of f.filled) expect(c.chosen).toEqual(start);
  });
});
