/** One running game: a stack and a level, stepped at a fixed rate, with recording, rewind, saves and events for the interface. */
import type { Program } from '../forms/context';
import { compile, newWorld, type Stack } from '../rows/compile';
import type { Registry, Chosen } from '../rows/registry';
import type { ControlsData, LevelData } from '../rows/schema';
import { quantize, record, type Track } from '../sim/replay';
import { step } from '../sim/schedule';
import { copyWorld } from '../sim/snapshot';
import type { Input, World } from '../sim/types';
import { forwardOf } from '../forms/readings';
import { mul } from '../sim/vec';

export interface Setup { level: LevelData; chosen: Chosen[]; body: string; controls?: ControlsData }

export class Session {
  P!: Program; w!: World; before!: World; stack!: Stack; level!: LevelData;
  track: Track = []; private left = 0; private rewind: World[] = [];
  /** Set when the stack changed during a run, so that a replay of only the inputs would not reproduce it. */
  touched = false;
  paused = false; speed = 1; saved: World | null = null;
  onTick: (w: World) => void = () => undefined;
  error: string | null = null;
  /** Total speed ten times a second, for the graph. */
  history: number[] = [];

  constructor(public reg: Registry, public setup: Setup) { this.start(); }

  start(): void {
    this.level = this.reg.expand(this.setup.level);
    this.build();
    this.w = newWorld(this.P, this.stack, this.level);
    const s = this.level.spawn.speed;
    if (s) { const b = this.w.bodies[0]!; b.v = mul(forwardOf(b.yaw), s); b.drive = s; }
    this.before = copyWorld(this.w); this.track = []; this.rewind = []; this.history = []; this.left = 0; this.touched = false; this.saved = null;
  }
  private build(): void {
    this.stack = this.reg.stack(this.setup.chosen, this.setup.body, this.setup.controls);
    this.P = compile(this.stack, this.level);
  }
  /** Change the stack while running. The world goes on; rules start with a fresh memory of uses and cooldowns. */
  restack(chosen: Chosen[], body = this.setup.body): void {
    const old = this.setup;
    this.setup = { ...this.setup, chosen, body };
    try { this.build(); this.error = null; } catch (e) { this.setup = old; this.error = (e as Error).message; this.build(); return; }
    const fresh = newWorld(this.P, this.stack, this.level), b = this.w.bodies[0]!, f = fresh.bodies[0]!;
    this.w = { ...this.w, bodies: [{ ...f, p: b.p, p0: b.p, v: b.v, v0: b.v, yaw: b.yaw, yawBefore: b.yaw, pitch: b.pitch, face: b.face, drive: b.drive, standing: b.standing, mem: b.mem, seen: b.seen, keys: b.keys }, ...this.w.bodies.slice(1).map((x, i) => ({ ...x, rules: fresh.bodies[i + 1]?.rules ?? x.rules }))], movers: fresh.movers, projectiles: [], ledger: {} };
    this.before = copyWorld(this.w); this.touched = true;
  }
  /** Advance by real time. Returns how far we are between two ticks (0 to 1) for smooth drawing. */
  frame(seconds: number, read: (dt: number) => Input): number {
    if (this.paused) return 1;
    this.left += Math.min(0.1, seconds) * this.speed;
    let steps = 0;
    while (this.left >= this.P.dt && steps < 60) { this.tick(read(this.P.dt)); this.left -= this.P.dt; steps++; }
    if (steps === 60) this.left = 0;
    return this.left / this.P.dt;
  }
  tick(raw: Input): void {
    const input = quantize(raw);
    this.before = copyWorld(this.w);
    if (this.w.tick % 6 === 0) { this.rewind.push(this.before); if (this.rewind.length > 400) this.rewind.shift(); }
    record(this.track, input);
    step(this.P, this.w, input);
    this.onTick(this.w);
  }
  /** Go back by about the given time. */
  back(seconds: number): void {
    const target = this.w.time - seconds;
    let w: World | undefined;
    while (this.rewind.length && (w = this.rewind.pop())!.time > target);
    if (w) { this.w = copyWorld(w); this.before = copyWorld(w); this.touched = true; }
  }
  save(): void { this.saved = copyWorld(this.w); }
  load(): void { if (this.saved) { this.w = copyWorld(this.saved); this.before = copyWorld(this.w); this.touched = true; } }
}
