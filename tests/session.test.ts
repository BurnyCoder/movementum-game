/** A running session as the frame loop drives it: rewinding, slow and fast time, and the view between two ticks. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadAll } from '../tools/data';
import { Rerun, Session, type Replay } from '../src/game/session';
import { keyBit } from '../src/forms/readings';
import type { LevelData } from '../src/rows/schema';

const reg = loadAll(), forward = keyBit('forward'), ahead = { keys: forward, yaw: 0, pitch: 0 }, still = { ...ahead, keys: 0 };
const field: LevelData = { id: 'field', name: 'Field', spawn: { at: [0, 0.01, 0] }, floor: -1e4, pieces: [{ at: [0, -5, 0], size: [4000, 10, 4000] }] };
const make = (...ids: string[]): Session => new Session(reg, { level: field, chosen: ['base', ...ids].map((id) => ({ id, strength: 1 })), body: 'person' });
/** A block that sets this many ticks per second. */
const rate = (n: number): string => reg.data.blocks.find((b) => b.rate === n)!.id;
/** So many seconds of real time at so many pictures per second. */
const pictures = (seconds: number, perSecond: number, each: (seconds: number) => void): void => { for (let i = 0; i < Math.round(seconds * perSecond); i++) each(1 / perSecond); };

afterEach(() => { vi.restoreAllMocks(); });

describe('rewinding', () => {
  const played = (): Session => { const s = make(); for (let i = 0; i < 600; i++) s.tick(ahead); return s; };
  it('goes back equally far at any number of pictures per second', () => {
    for (const perSecond of [30, 60, 144, 240]) {
      const s = played(), from = s.w.time;
      pictures(1, perSecond, (t) => s.back(t * 1.5));
      expect(Math.abs(from - s.w.time - 1.5), `${perSecond} pictures`).toBeLessThanOrEqual(6 * s.P.dt + 1e-9);
    }
  });
  it('answers the first press at once, also after playing on', () => {
    const s = played();
    for (let i = 0; i < 2; i++) { const from = s.w.time; s.back(0.001); expect(s.w.time).toBeLessThan(from); s.tick(ahead); s.tick(ahead); }
  });
  it('is part of the recording, and stops at the oldest stored world', () => {
    const s = played();
    pictures(0.7, 240, (t) => s.back(t * 1.5)); for (let i = 0; i < 100; i++) s.tick({ ...ahead, yaw: 1 });
    pictures(0.4, 60, (t) => s.back(t * 1.5)); for (let i = 0; i < 50; i++) s.tick(ahead);
    expect(new Rerun(reg, JSON.parse(JSON.stringify(s.replay())) as Replay).check()).toBe(true);
    pictures(10, 60, (t) => s.back(t * 1.5));
    const n = s.commands.length; expect(s.w.time).toBe(0);
    s.back(1); expect(s.commands.length).toBe(n);
  });
});

describe('time', () => {
  it('runs as fast as asked, also with very short ticks', () => {
    vi.spyOn(performance, 'now').mockReturnValue(0); // a processor that is never too slow
    const s = make(rate(1000)); s.speed = 4;
    pictures(1, 30, (t) => s.frame(t, () => still));
    expect(s.w.time).toBeCloseTo(4, 2);
  });
  it('falls behind instead of hanging when the processor is too slow', () => {
    let now = 0; vi.spyOn(performance, 'now').mockImplementation(() => (now += 5));
    const s = make(rate(1000)); s.speed = 4;
    s.frame(0.1, () => still);
    expect(s.ticks).toBeGreaterThanOrEqual(60); expect(s.ticks).toBeLessThan(80); // and not the 400 that were asked for
    const n = s.ticks; s.frame(0.001, () => still); expect(s.ticks).toBe(n + 4);
  });
  it('marks a run that was slowed down, until the next start', () => {
    const s = make();
    s.speed = 0.5; pictures(0.2, 60, (t) => s.frame(t, () => still)); expect(s.slowed).toBe(false); // nobody has pressed a key yet
    s.speed = 1; pictures(0.2, 60, (t) => s.frame(t, () => ahead)); expect([s.slowed, s.spoiled]).toEqual([false, false]);
    s.speed = 0.5; s.frame(1 / 60, () => still); expect([s.slowed, s.spoiled]).toEqual([true, true]);
    s.speed = 1; s.frame(1 / 60, () => ahead); expect(s.slowed).toBe(true);
    s.start(); expect([s.slowed, s.spoiled]).toEqual([false, false]);
    s.speed = 4; pictures(0.2, 60, (t) => s.frame(t, () => ahead)); expect(s.slowed).toBe(false);
  });
});

describe('the view between two ticks', () => {
  const DEGREE = Math.PI / 180;
  /** Views at 120 pictures per second while every tick, 20 per second, turns by some degrees. "mouse" turns between the pictures. */
  function views(from: number, by: number, mouse = 0): number[] {
    const s = make(rate(20)), eyes = { yaw: from * DEGREE, pitch: 0 }, seen: number[] = [];
    pictures(0.5, 120, (t) => {
      eyes.yaw += mouse * DEGREE;
      const blend = s.frame(t, () => { eyes.yaw += by * DEGREE; if (eyes.yaw > Math.PI) eyes.yaw -= 2 * Math.PI; return { ...eyes, keys: 0 }; }, eyes);
      seen.push(s.look(eyes, blend).yaw / DEGREE);
    });
    return seen.slice(12); // the first tick has nothing before it to come from
  }
  const steps = (l: number[]): number[] => l.slice(1).map((x, i) => ((x - l[i]! + 540) % 360) - 180);
  it('turns evenly when a demo, a recording or a gamepad turns it', () => { for (const d of steps(views(0, 6))) expect(d).toBeCloseTo(1, 6); });
  it('goes the short way round', () => { for (const d of steps(views(150, 6))) expect(d).toBeCloseTo(1, 6); });
  it('follows the mouse at once', () => { for (const d of steps(views(0, 0, 2))) expect(d).toBeCloseTo(2, 6); });
  it('does not swing round when a run starts again', () => {
    const s = make(rate(20)), eyes = { yaw: 0, pitch: 0 };
    s.frame(0.05, () => ahead, eyes);
    const blend = s.frame(0.06, () => { eyes.yaw = 2; s.start(); return { ...eyes, keys: 0 }; }, eyes);
    expect(blend).toBeGreaterThanOrEqual(0); expect(s.look(eyes, blend).yaw).toBe(2);
  });
});
