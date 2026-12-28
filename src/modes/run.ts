/** Timing of a level: starts with your first key, counts checkpoints, and ends at the goal. Uses only events of the simulation. */
import type { Session } from '../game/session';
import { len, sub, type Vec } from '../sim/vec';
import type { World } from '../sim/types';
import { checkpointsOf } from './records';

/** How far ahead (−) or behind (+) another run you are, in seconds; empty when there is nothing to compare with. */
export const gap = (time: number, other: number | undefined): string => { if (other === undefined) return ''; const d = (time - other).toFixed(2); return Number(d) === 0 ? '±0.00' : d.startsWith('-') ? `−${d.slice(1)}` : `+${d}`; };

/** Where the body is, to the centimetre. */
export const pointOf = (w: World): [number, number, number] => { const p = w.bodies[0]!.p; return [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)]; };

export class Run {
  started: number | null = null; ended: number | null = null; splits: number[] = [];
  private seen = new Set<string>(); private need: number;
  /** Place at every sixth tick, for ghosts. */
  path: number[] = [];
  /** Practice rooms may start in flight, and then nobody waits for your first key: with "rolling" the clock also starts when the body moves by itself. */
  constructor(private s: Session, private rolling = false) { this.need = checkpointsOf(s); this.from = s.w.bodies[0]!.p; }
  get time(): number { const now = this.ended ?? this.s.w.time; return this.started === null ? 0 : now - this.started; }
  get checkpoints(): [number, number] { return [this.splits.length, this.need]; }
  /** Seconds between two stored places. */
  get step(): number { return 6 * this.s.P.dt; }

  tick(): void {
    const w = this.s.w;
    if (this.ended !== null) return;
    if (this.started === null && (w.bodies[0]!.keys !== 0 || (this.rolling && len(sub(w.bodies[0]!.p, this.from)) > 0.1))) { this.started = w.time - this.s.P.dt; this.first = w.tick; }
    if (this.started !== null && (w.tick - this.first) % 6 === 0) this.path.push(...pointOf(w));
    for (const e of w.events) {
      const m = /^enter:#(\d+)$/.exec(e.name);
      if (!m) continue;
      const tags = this.s.level.pieces[Number(m[1])]?.tags ?? [];
      if (tags.includes('checkpoint') && !this.seen.has(m[1]!)) { this.seen.add(m[1]!); this.splits.push(this.time); }
      if (tags.includes('goal') && this.splits.length >= this.need && this.started !== null) this.ended = w.time;
    }
  }
  private first = 0; private from: Vec;
}
