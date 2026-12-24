/** The training aids look ahead with the running rules, so they must agree with what the rules then do. */
import { describe, expect, it } from 'vitest';
import { loadAll } from '../tools/data';
import { Session } from '../src/game/session';
import { ANGLES, angleGains, pathAhead, Timing } from '../src/game/aids';
import { hashWorld } from '../src/sim/snapshot';
import { KEYS } from '../src/forms/vocabulary';
import type { LevelData } from '../src/rows/schema';

const reg = loadAll(), key = (k: (typeof KEYS)[number]): number => 1 << KEYS.indexOf(k);
const field: LevelData = { id: 'field', name: 'Field', spawn: { at: [0, 20, 0], speed: 10 }, floor: -1e4, pieces: [{ at: [0, -5, 0], size: [4000, 10, 4000] }] };
const make = (): Session => new Session(reg, { level: field, chosen: ['base-quake', 'bhop-quake'].map((id) => ({ id, strength: 1 })), body: 'person' });

describe('training aids', () => {
  it('change nothing in the running world', () => {
    const s = make(), before = hashWorld(s.w);
    angleGains(s.P, s.w, { keys: key('left'), yaw: 0, pitch: 0 }); pathAhead(s.P, s.w, { keys: 0, yaw: 0, pitch: 0 });
    expect(hashWorld(s.w)).toBe(before);
  });
  it('point an air strafer to the side of the pressed key', () => {
    // With "left" held, speed grows only when that key points almost straight away from the flight: the view turns left of it by a few degrees.
    const s = make(), g = angleGains(s.P, s.w, { keys: key('left'), yaw: 0, pitch: 0 }), best = ANGLES[g.indexOf(Math.max(...g))]!;
    expect(Math.max(...g)).toBeGreaterThan(1); expect(Math.abs(best)).toBeLessThanOrEqual(12);
  });
  it('show the place where the body then really lands', () => {
    const s = make(), told = pathAhead(s.P, s.w, { keys: 0, yaw: 0, pitch: 0 });
    expect(told.lands).toBe(true);
    while (!s.w.bodies[0]!.standing) s.tick({ keys: 0, yaw: 0, pitch: 0 });
    const end = told.places[told.places.length - 1]!, p = s.w.bodies[0]!.p;
    expect(Math.hypot(end.x - p.x, end.y - p.y, end.z - p.z)).toBeLessThan(1e-9);
  });
  it('tell early presses from late ones', () => {
    const t = new Timing(), w = make().w, at = (time: number, down: boolean, land: boolean): void => { w.time = time; w.bodies[0]!.keys = down ? key('jump') : 0; w.events = land ? [{ name: 'land', body: 0, p: w.bodies[0]!.p }] : []; t.tick(w); };
    at(1, false, true); at(1.05, true, false); expect(t.last!.off).toBeCloseTo(0.05);
    at(1.1, false, false); at(2, true, false); at(2.03, false, true); expect(t.last!.off).toBeCloseTo(-0.03);
  });
});
