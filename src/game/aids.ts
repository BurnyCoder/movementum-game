/**
 * Training aids. They know no trick: the running simulation is copied and played a moment ahead, so they are right for every stack, also for
 * one that nobody has ever tried. They only show something and never press a key.
 */
import type { Program } from '../forms/context';
import { KEYS } from '../forms/vocabulary';
import { step } from '../sim/schedule';
import { copyWorld } from '../sim/snapshot';
import type { Input, World } from '../sim/types';
import { flatLen, type Vec } from '../sim/vec';

const RAD = Math.PI / 180, JUMP = 1 << KEYS.indexOf('jump');
/** View angles that are tried, in degrees to the left of where you look: every degree close by, coarser further out, because good air strafing is a matter of a few degrees. */
const SIDE = [1, 2, 3, 4, 6, 8, 11, 15, 20, 30, 45, 60, 75, 90];
export const ANGLES = [...[...SIDE].reverse(), 0, ...SIDE.map((a) => -a)];

/** What each view angle would do to your flat speed with the keys you hold now, in m/s per second. */
export function angleGains(P: Program, w: World, input: Input, seconds = 0.025): number[] {
  const ticks = Math.max(1, Math.round(seconds / P.dt)), v0 = flatLen(w.bodies[0]!.v);
  return ANGLES.map((a) => {
    const c = copyWorld(w), turned = { ...input, yaw: input.yaw + a * RAD };
    for (let i = 0; i < ticks; i++) step(P, c, turned);
    return (flatLen(c.bodies[0]!.v) - v0) / (ticks * P.dt);
  });
}
/** Where you go if your hands stay as they are: a place every 0.05 s, up to the next landing or the end of the time. */
export function pathAhead(P: Program, w: World, input: Input, seconds = 2.5): { places: Vec[]; lands: boolean } {
  const c = copyWorld(w), places = [c.bodies[0]!.p], every = Math.max(1, Math.round(0.05 / P.dt)), flying = !c.bodies[0]!.standing, still = { ...input, keys: input.keys & ~JUMP };
  for (let i = 1; i <= seconds / P.dt; i++) {
    step(P, c, still);
    const b = c.bodies[0]!, lands = flying && b.standing;
    if (lands || i % every === 0) places.push(b.p);
    if (lands) return { places, lands };
  }
  return { places, lands: false };
}

export interface Gauge { label: string; share: number; text: string }
/** A bar for every stored number with an upper end, and for the fuse of everything you have thrown. */
export function gauges(w: World, ends: Map<string, number>, fuses: Map<number, number>): Gauge[] {
  const b = w.bodies[0]!, out: Gauge[] = [];
  for (const [name, end] of ends) { const x = b.mem[name] ?? 0; if (x !== 0) out.push({ label: name, share: Math.min(1, Math.abs(x) / end), text: x.toFixed(2) }); }
  for (const q of w.projectiles) if (q.owner === 0 && Number.isFinite(q.fuseAt)) { const left = Math.max(0, q.fuseAt - w.pieceTime); if (!fuses.has(q.id)) fuses.set(q.id, left); out.push({ label: 'fuse', share: left / Math.max(1e-6, fuses.get(q.id)!), text: `${left.toFixed(1)} s` }); }
  return out.slice(0, 6);
}

/** How far each jump press was from the landing before or after it. */
export class Timing {
  private landed = -9; private pressed = -9; private before = false; private time = 0;
  /** Late is above zero, early below. In seconds. */
  last: { off: number; at: number } | null = null; all: number[] = [];
  tick(w: World): void {
    const b = w.bodies[0]!, down = (b.keys & JUMP) !== 0, press = down && !this.before, land = w.events.some((e) => e.body === 0 && e.name === 'land');
    this.before = down;
    if (w.time < this.time) this.landed = this.pressed = -9; // a restart or a rewind: what was before has nothing to do with this run
    this.time = w.time;
    if (land) { this.landed = w.time; if (w.time - this.pressed < 0.2) this.put(this.pressed - w.time, w.time); }
    if (press) { this.pressed = w.time; if (!land && w.time - this.landed < 0.2) this.put(w.time - this.landed, w.time); }
  }
  private put(off: number, at: number): void { this.last = { off, at }; this.all.push(off); if (this.all.length > 50) this.all.shift(); this.pressed = this.landed = -9; }
}
