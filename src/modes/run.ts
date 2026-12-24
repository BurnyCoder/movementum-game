/** Timing of a level: starts when you leave the start or first move, counts checkpoints, and ends at the goal. Uses only events of the simulation. */
import type { Session } from '../game/session';
import type { LevelData } from '../rows/schema';
import { packTrack } from '../sim/replay';

export interface Medals { gold: number; silver: number; bronze: number }
export interface Best { time: number; splits: number[]; path: number[]; track: string }
export const bestKey = (l: LevelData, category: string): string => `movementum-best-${l.id}-${category}`;
export const loadBest = (l: LevelData, category: string): Best | null => JSON.parse(localStorage.getItem(bestKey(l, category)) ?? 'null') as Best | null;

export class Run {
  started: number | null = null; ended: number | null = null; splits: number[] = [];
  private seen = new Set<string>(); private need: number;
  /** Place at every sixth tick, for ghosts. */
  path: number[] = [];
  onFinish: (time: number) => void = () => undefined;
  constructor(public level: LevelData, private s: Session) {
    this.need = level.pieces.filter((p) => p.tags?.includes('checkpoint')).length;
  }
  get time(): number { const now = this.ended ?? this.s.w.time; return this.started === null ? 0 : now - this.started; }
  get checkpoints(): [number, number] { return [this.splits.length, this.need]; }

  tick(): void {
    const w = this.s.w;
    if (this.ended !== null) return;
    if (this.started === null && w.bodies[0]!.keys !== 0) this.started = w.time - this.s.P.dt;
    if (this.started !== null && w.tick % 6 === 0) { const p = w.bodies[0]!.p; this.path.push(+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)); }
    for (const e of w.events) {
      const m = /^enter:#(\d+)$/.exec(e.name);
      if (!m) continue;
      const tags = this.s.level.pieces[Number(m[1])]?.tags ?? [];
      if (tags.includes('checkpoint') && !this.seen.has(m[1]!)) { this.seen.add(m[1]!); this.splits.push(this.time); }
      if (tags.includes('goal') && this.splits.length >= this.need) { this.ended = w.time; this.onFinish(this.time); }
    }
  }
  medal(): string | null {
    const m = this.level.medals as Medals | undefined;
    return !m || this.ended === null ? null : this.time <= m.gold ? 'gold' : this.time <= m.silver ? 'silver' : this.time <= m.bronze ? 'bronze' : null;
  }
  /** Keep the run if it is the fastest so far. Returns the earlier best time. */
  store(category: string): number | null {
    const old = loadBest(this.level, category);
    if (!old || this.time < old.time) localStorage.setItem(bestKey(this.level, category), JSON.stringify({ time: this.time, splits: this.splits, path: this.path, track: packTrack(this.s.track) } satisfies Best));
    return old?.time ?? null;
  }
}
