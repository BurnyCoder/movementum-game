/** One running game: a stack and a level, stepped at a fixed rate, with recording, rewind, saves and events for the interface. */
import type { Program } from '../forms/context';
import { compile, newWorld, type Stack } from '../rows/compile';
import type { Registry, Chosen } from '../rows/registry';
import type { ControlsData, LevelData } from '../rows/schema';
import { inputs, packTrack, quantize, record, unpackTrack, type Track } from '../sim/replay';
import { step } from '../sim/schedule';
import { copyWorld, hashWorld } from '../sim/snapshot';
import type { Input, World } from '../sim/types';
import { forwardOf } from '../forms/readings';
import { mul } from '../sim/vec';

/**
 * Everything besides the keys that changed the world during a run, with the number of ticks played before it. Together with the start
 * (setup) and the inputs (track) this is a complete replay: all of these actions are deterministic, so playing them again gives the same run.
 */
export type Command = [ticks: number, what: 'stack', chosen: Chosen[], body: string] | [ticks: number, what: 'save' | 'load'] | [ticks: number, what: 'back', seconds: number];
export interface Replay { rules: number; level: string | LevelData; body: string; stack: Chosen[]; controls?: ControlsData; track: string; commands: Command[]; hash: number; time?: number }
/** Goes up when a change to the simulation or the data makes old replays play differently. */
export const RULES = 1;

export interface Setup { level: LevelData; chosen: Chosen[]; body: string; controls?: ControlsData }

export class Session {
  P!: Program; w!: World; before!: World; stack!: Stack; level!: LevelData;
  track: Track = []; commands: Command[] = []; ticks = 0; private left = 0; private rewind: World[] = [];
  private first!: Setup;
  /** Set when time or the stack was changed during a run. Such a run can be replayed but does not count for a record. */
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
    this.first = structuredClone(this.setup);
    this.before = copyWorld(this.w); this.track = []; this.commands = []; this.ticks = 0; this.rewind = []; this.history = []; this.left = 0; this.touched = false; this.saved = null;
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
    const last = this.commands[this.commands.length - 1], entry: Command = [this.ticks, 'stack', structuredClone(chosen), body];
    // Dragging a slider changes the stack many times between two ticks; only the last one matters.
    if (last && last[0] === this.ticks && last[1] === 'stack') this.commands[this.commands.length - 1] = entry; else this.commands.push(entry);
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
    record(this.track, input); this.ticks++;
    step(this.P, this.w, input);
    this.onTick(this.w);
  }
  /** Go back by about the given time. */
  back(seconds: number): void {
    this.commands.push([this.ticks, 'back', seconds]);
    const target = this.w.time - seconds;
    let w: World | undefined;
    while (this.rewind.length && (w = this.rewind.pop())!.time > target);
    if (w) { this.w = copyWorld(w); this.before = copyWorld(w); this.touched = true; }
  }
  save(): void { this.saved = copyWorld(this.w); this.commands.push([this.ticks, 'save']); }
  load(): void { if (this.saved) { this.w = copyWorld(this.saved); this.before = copyWorld(this.w); this.touched = true; this.commands.push([this.ticks, 'load']); } }

  /** The run so far as data. */
  replay(time?: number): Replay {
    const s = this.first, known = this.reg.level(s.level.id) !== undefined;
    return { rules: RULES, level: known ? s.level.id : s.level, body: s.body, stack: s.chosen, ...(s.controls ? { controls: s.controls } : {}), track: packTrack(this.track), commands: this.commands, hash: hashWorld(this.w), ...(time === undefined ? {} : { time }) };
  }
}

/** Plays a replay tick by tick. Without a watcher it is a check: does the run really give what it claims? */
export class Rerun {
  session: Session; private input: Iterator<Input>; private next = 0;
  constructor(reg: Registry, private r: Replay, level?: LevelData) {
    const l = level ?? (typeof r.level === 'string' ? reg.level(r.level) : r.level);
    if (!l) throw new Error(`No level "${String(r.level)}"`);
    this.session = new Session(reg, { level: l, chosen: r.stack, body: r.body, controls: r.controls });
    this.input = inputs(unpackTrack(r.track));
  }
  /** Input of the next tick, or null when the recording has ended. */
  read(): Input | null { this.obey(); const i = this.input.next(); return i.done ? null : i.value; }
  /** One tick. False when the recording has ended. */
  step(): boolean { const i = this.read(); if (i) this.session.tick(i); return i !== null; }
  private obey(): void {
    const s = this.session;
    for (let c = this.r.commands[this.next]; c && c[0] <= s.ticks; c = this.r.commands[++this.next]) {
      if (c[1] === 'stack') s.restack(c[2], c[3]); else if (c[1] === 'back') s.back(c[2]); else if (c[1] === 'save') s.save(); else s.load();
    }
  }
  /** Is the world now exactly as it was at the end of the recording? */
  same(): boolean { return hashWorld(this.session.w) === this.r.hash; }
  /** Play to the end; true when the final state is the recorded one. */
  check(): boolean { while (this.step()); return this.same(); }
}
