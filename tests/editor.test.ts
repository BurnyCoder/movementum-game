/** The map editor works on plain level data; every part it offers must give a level that runs. */
import { describe, expect, it } from 'vitest';
import { loadAll } from '../tools/data';
import { change, copyMap, duplicate, emptyMap, isOwnMap, move, partsOf, place, remove } from '../src/modes/editor';
import { checkLevel } from '../src/rows/share';
import { Session } from '../src/game/session';
import { vec } from '../src/sim/vec';

const reg = loadAll(), kinds = reg.kinds, parts = partsOf(kinds.values()), chosen = [{ id: 'base', strength: 1 }];
describe('map editor', () => {
  it('every part can be put down, shared and run', () => {
    for (const part of parts) {
      const l = checkLevel(JSON.parse(JSON.stringify(place(emptyMap(), part, vec(0, 0, -12), 0.6, kinds))));
      const s = new Session(reg, { level: l, chosen, body: 'person' });
      for (let i = 0; i < 60; i++) s.frame(1 / 60, () => ({ keys: 1, yaw: 0, pitch: 0 }));
      expect(Number.isFinite(s.w.bodies[0]!.p.x), part.id).toBe(true);
    }
  });
  it('moves rails and exits along with their piece', () => {
    let l = place(emptyMap(), parts.find((p) => p.id === 'shape-rail')!, vec(0, 0, -5), 0, kinds);
    l = move(l, 1, vec(2, 1, 0));
    expect(l.pieces[1]!.path![0]![0]).toBeCloseTo(2); expect(l.pieces[1]!.path![1]![1]).toBeCloseTo(1.5);
    const gate = parts.find((p) => kinds.get(p.id)?.rules?.some((r) => r.to === 'exit'))!;
    l = move(place(l, gate, vec(0, 0, -5), 0, kinds), 2, vec(3, 0, 0));
    expect(l.pieces[2]!.exit!.at[0]).toBeCloseTo(3);
  });
  it('copies, changes and removes pieces without touching the original level', () => {
    const l = reg.data.levels[0]!, before = JSON.stringify(l), mine = copyMap(l);
    const more = duplicate(change(mine, 0, { yaw: 90 }), 0, kinds);
    expect(isOwnMap(mine)).toBe(true); expect(more.pieces).toHaveLength(l.pieces.length + 1); expect(remove(more, 0).pieces).toHaveLength(l.pieces.length);
    expect(JSON.stringify(l)).toBe(before); expect(mine.medals ?? mine.puzzle).toBeUndefined();
  });
  it('keeps the body in place when the world around it changes', () => {
    const s = new Session(reg, { level: emptyMap(), chosen, body: 'person' });
    s.carry(vec(1, 5, -3), 1, 0);
    s.relevel(place(s.setup.level, parts.find((p) => p.id === 'shape-box')!, vec(0, 0, -20), 0, kinds));
    expect(s.w.bodies[0]!.p).toEqual({ x: 1, y: 5, z: -3 }); expect(s.touched).toBe(true);
  });
});
