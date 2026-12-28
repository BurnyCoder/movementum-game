/** One running game: a stack and a level, stepped at a fixed rate, with recording, rewind, saves and events for the interface. */
import type { Program } from '../forms/context';
import { compile, newWorld, type Stack } from '../rows/compile';
import type { Registry, Chosen } from '../rows/registry';
import type { ControlsData, LevelData, PieceData, TuneData } from '../rows/schema';
import { inputs, packTrack, quantize, record, unpackTrack, type Track } from '../sim/replay';
import { step } from '../sim/schedule';
import { copyWorld, hashWorld } from '../sim/snapshot';
import type { Input, World } from '../sim/types';
import { forwardOf } from '../forms/readings';
import { wrapAngle } from '../sim/dmath';
import { mul, ZERO, type Vec } from '../sim/vec';

/**
 * Everything besides the keys that changed the world during a run, with the number of ticks played before it. Together with the start
 * (setup) and the inputs (track) this is a complete replay: all of these actions are deterministic, so playing them again gives the same run.
 */
export type Command = [ticks: number, what: 'stack', chosen: Chosen[], body: string] | [ticks: number, what: 'save' | 'load'] | [ticks: number, what: 'back', seconds: number];
export interface Replay { rules: number; level: string | LevelData; body: string; stack: Chosen[]; controls?: ControlsData; track: string; commands: Command[]; hash: number; time?: number }
/** Written into every replay for people who read the files. Whether a recording still plays as it did is told by its hash (Rerun.check), not by this number. */
export const RULES = 1;

export interface Setup { level: LevelData; chosen: Chosen[]; body: string; controls?: ControlsData }

/** Where somebody looks, in radians. */
export interface Look { yaw: number; pitch: number }
const STILL: Look = { yaw: 0, pitch: 0 };
/** Milliseconds that one picture may spend on ticks. A processor that needs more lets the world go more slowly instead of falling further behind. */
const BUDGET = 30;

/** A stored world and the version of the rules it was made with. */
interface Kept { w: World; version: number }

/** A running world under other rules: place and speed stay, the rules start with a fresh memory of uses and cooldowns. What the old rules had done is forgotten too, because their keys ("2.1") now mean other rules. */
export function refit(P: Program, stack: Stack, level: LevelData, w: World): World {
  const fresh = newWorld(P, stack, level), b = w.bodies[0]!, f = fresh.bodies[0]!;
  return copyWorld({ ...w, bodies: [{ ...f, p: b.p, p0: b.p, v: b.v, v0: b.v, yaw: b.yaw, yawBefore: b.yaw, pitch: b.pitch, face: b.face, drive: b.drive, standing: b.standing, mem: b.mem, seen: b.seen, keys: b.keys }, ...w.bodies.slice(1).map((x, i) => ({ ...x, rules: fresh.bodies[i + 1]?.rules ?? x.rules }))], movers: fresh.movers, projectiles: [], blasts: [], due: 0, ledger: {}, runaway: null });
}
/** The pieces you came into during the last tick. */
export const entered = (w: World, level: LevelData): PieceData[] => w.events.flatMap((e) => { const m = e.body === 0 && /^enter:#(\d+)$/.exec(e.name), p = m && level.pieces[Number(m[1])]; return p ? [p] : []; });
/** The stack after a piece has given and taken its blocks; the same list when nothing changes. */
export function handed(chosen: Chosen[], p: PieceData): Chosen[] {
  const gives = (p.gives ?? []).filter((id) => !chosen.some((c) => c.id === id)), stay = chosen.filter((c) => !p.takes?.includes(c.id));
  return gives.length || stay.length < chosen.length ? [...stay, ...gives.map((id) => ({ id, strength: 1 }))] : chosen;
}
/** Was only the slider moved that the level offers? */
function onlyTuned(a: Setup, b: Setup, free: TuneData | null): boolean {
  if (!free || a.body !== b.body) return false;
  const rest = (s: Setup): string => JSON.stringify(s.chosen.map((c) => ({ ...c, edits: Object.fromEntries(Object.entries(c.edits ?? {}).filter(([path]) => c.id !== free.id || path !== free.path)) })));
  return rest(a) === rest(b);
}

export class Session {
  P!: Program; w!: World; before!: World; stack!: Stack; level!: LevelData;
  track: Track = []; commands: Command[] = []; ticks = 0; private left = 0; private rewind: Kept[] = [];
  /** What was switched on when the run began. */
  begun!: Setup;
  /** Goes up whenever the rules change: a world kept from before then must be fitted to the new rules. */
  private version = 0;
  /** The slider that the level lets you turn. Moving only this one does not spoil the run. */
  private free: TuneData | null = null;
  /** Set when time or the stack was changed during a run. Such a run can be replayed but does not count for a record. */
  touched = false;
  /** Set when the player changed the stack during a run, not when the level handed something out. The next attempt then keeps that stack. */
  restacked = false;
  /** Set when a helper pressed or turned for the player (src/game/helpers.ts). Such a run does not count either. */
  helped = false;
  /** Set when time ran more slowly than real time during a run, after its first key. Such a run does not count either. */
  slowed = false;
  get spoiled(): boolean { return this.touched || this.helped || this.slowed; }
  paused = false; speed = 1; saved: Kept | null = null;
  onTick: (w: World) => void = () => undefined;
  error: string | null = null;
  /** Total speed ten times a second, for the graph. */
  history: number[] = [];

  constructor(public reg: Registry, public setup: Setup) { this.level = reg.expand(setup.level); this.start(); }

  /** Begin again. "level" stays the same object, which tells the picture that it need not be built anew. */
  start(): void {
    this.build();
    this.w = newWorld(this.P, this.stack, this.level);
    const s = this.level.spawn.speed;
    if (s) { const b = this.w.bodies[0]!; b.v = mul(forwardOf(b.yaw), s); b.drive = s; }
    this.begun = structuredClone(this.setup); this.free = null;
    this.before = copyWorld(this.w); this.track = []; this.commands = []; this.ticks = 0; this.rewind = []; this.history = []; this.left = 0; this.restacked = this.touched = this.helped = this.slowed = false; this.saved = null; this.tooFar = 0; this.turn = STILL;
  }
  private build(): void {
    this.stack = this.reg.stack(this.setup.chosen, this.setup.body, this.setup.controls);
    this.P = compile(this.stack, this.level); this.version++;
  }
  /** Change the stack while running. The world goes on; rules start with a fresh memory of uses and cooldowns. */
  restack(chosen: Chosen[], body = this.setup.body): void {
    const old = this.setup;
    if (!this.change(chosen, body)) return;
    if (!onlyTuned(old, this.setup, this.free)) this.touched = this.restacked = true;
    const last = this.commands[this.commands.length - 1], entry: Command = [this.ticks, 'stack', structuredClone(chosen), body];
    // Dragging a slider changes the stack many times between two ticks; only the last one matters.
    if (last && last[0] === this.ticks && last[1] === 'stack') this.commands[this.commands.length - 1] = entry; else this.commands.push(entry);
  }
  /** New rules for the running world. False, and nothing changed, when they do not compile. */
  private change(chosen: Chosen[], body: string): boolean {
    const old = this.setup;
    this.setup = { ...this.setup, chosen, body };
    try { this.build(); this.error = null; } catch (e) { this.setup = old; this.error = (e as Error).message; this.build(); }
    this.w = refit(this.P, this.stack, this.level, this.w); this.before = copyWorld(this.w);
    return this.error === null;
  }
  /** Other pieces around the running body. The run no longer counts until it is started again. */
  relevel(level: LevelData): void {
    this.setup = { ...this.setup, level }; this.level = this.reg.expand(level); this.build();
    const b = this.w.bodies[0]!;
    this.w = newWorld(this.P, this.stack, this.level); this.rewind = []; this.saved = null;
    this.carry(b.p, b.yaw, b.pitch);
  }
  /** Carry the body somewhere, through anything, while time stands still. */
  carry(to: Vec, yaw: number, pitch: number): void {
    const b = this.w.bodies[0]!;
    b.p = b.p0 = to; b.v = b.v0 = ZERO; b.yaw = b.yawBefore = yaw; b.pitch = pitch; b.standing = false; this.touched = true; this.before = copyWorld(this.w);
  }
  /** The level itself may hand out blocks and take them away. A replay does the same on its own, so this is not one of the commands. */
  private gifts(): void {
    for (const p of entered(this.w, this.level)) {
      if (p.tune) this.free = p.tune;
      const next = handed(this.setup.chosen, p);
      if (next !== this.setup.chosen) this.change(next, this.setup.body);
    }
  }
  private keep(): Kept { return { w: copyWorld(this.w), version: this.version }; }
  private restore(k: Kept): void { this.w = k.version === this.version ? copyWorld(k.w) : refit(this.P, this.stack, this.level, k.w); this.before = copyWorld(this.w); }
  /** Advance by real time. Returns how far we are between two ticks (0 to 1) for smooth drawing. "eyes" is the view on screen, which "read" may turn. */
  frame(seconds: number, read: (dt: number) => Input, eyes: Look = STILL): number {
    if (this.paused) return 1;
    this.left += Math.min(0.1, seconds) * this.speed;
    const end = performance.now() + BUDGET;
    for (let steps = 0; this.left >= this.P.dt && (steps < 60 || performance.now() < end); steps++) {
      this.left -= this.P.dt; // before reading, because that may start the run again
      const { yaw, pitch } = eyes, input = read(this.P.dt);
      this.turn = this.ticks === 0 ? STILL : { yaw: wrapAngle(eyes.yaw - yaw), pitch: eyes.pitch - pitch };
      this.tick(input);
    }
    if (this.left >= this.P.dt) this.left = 0;
    if (this.speed < 1) this.slowed ||= this.track.some(([, keys]) => keys !== 0);
    return this.left / this.P.dt;
  }
  /** How far the last tick turned the view. A demo, a recording, a gamepad or a helper does that; the mouse turns it between the ticks. */
  private turn = STILL;
  /** The view to draw: the turn of the last tick is blended like the places are, and the mouse counts at once. */
  look(eyes: Look, blend: number): Look { return { yaw: eyes.yaw - this.turn.yaw * (1 - blend), pitch: eyes.pitch - this.turn.pitch * (1 - blend) }; }
  tick(raw: Input): void {
    const input = quantize(raw); this.tooFar = 0;
    this.before = copyWorld(this.w);
    if (this.w.tick % 6 === 0) { this.rewind.push({ w: this.before, version: this.version }); if (this.rewind.length > 400) this.rewind.shift(); }
    record(this.track, input); this.ticks++;
    step(this.P, this.w, input);
    this.onTick(this.w);
    this.gifts();
  }
  /** Seconds that rewinding has gone further back than asked. */
  private tooFar = 0;
  /** Rewind by this much, once per picture while the key is held. Worlds are stored some ticks apart: what one jump goes too far is taken off the next wishes, so the pace is the same at any number of pictures per second. */
  back(seconds: number): void {
    this.tooFar -= seconds;
    if (this.tooFar >= 0 || !this.rewind.length) return;
    const from = this.w.time;
    this.stepBack(-this.tooFar); this.tooFar += from - this.w.time;
  }
  /** Go back to the first stored world that is at least so many seconds old. */
  stepBack(seconds: number): void {
    this.commands.push([this.ticks, 'back', seconds]);
    const target = this.w.time - seconds;
    let k: Kept | undefined;
    while (this.rewind.length && (k = this.rewind.pop())!.w.time > target);
    if (k) { this.restore(k); this.touched = true; }
  }
  save(): void { this.saved = this.keep(); this.commands.push([this.ticks, 'save']); }
  load(): void { if (this.saved) { this.restore(this.saved); this.touched = true; this.commands.push([this.ticks, 'load']); } }

  /** The run so far as data. */
  replay(time?: number): Replay {
    const s = this.begun, known = this.reg.level(s.level.id) !== undefined;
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
      if (c[1] === 'stack') s.restack(c[2], c[3]); else if (c[1] === 'back') s.stepBack(c[2]); else if (c[1] === 'save') s.save(); else s.load();
    }
  }
  /** Is the world now exactly as it was at the end of the recording? */
  same(): boolean { return hashWorld(this.session.w) === this.r.hash; }
  /** Play to the end; true when the final state is the recorded one. */
  check(): boolean { while (this.step()); return this.same(); }
}
