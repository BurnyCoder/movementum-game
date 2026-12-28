/** What a rule can see while it runs, and the compiled shape of rules. Shared by all forms. */
import type { SolidGrid, Solid } from '../sim/collide';
import type { Body, World } from '../sim/types';
import type { Vec } from '../sim/vec';
import { SLOTS, type FormId, type Slot } from './vocabulary';

/** A number that a rule asks for. "fixed" marks one that is always the same. */
export interface Num { (c: Ctx): number; fixed?: true }
export type Dir = (c: Ctx) => Vec;
export type Test = (c: Ctx) => boolean;

export interface KickPart { axis: Dir; keep: Num; add: Num; floor: Num; ceiling: Num; /** Sets a speed anew in every step, to a value that does not depend on how fast you are. */ sets: boolean }
export interface Rule {
  /** Position in the body's rule list, and an opaque key for the ledger. Names of tricks never get here. */
  index: number; key: string;
  form: FormId; tag: string;
  /** Piece this rule belongs to, or -1. */
  piece: number;
  on: string[]; tick: boolean; atOnce: boolean;
  /** Stands in for an ordinary rule that stores the same number, and tells it to give way as soon as it has stored one itself. */
  relieves: boolean;
  /** A push out of a wall with a wished speed. It is your own motion, so it waits while your time stands still. */
  waits: boolean;
  /** Does it hold, save or spend time? Its time spans then run on the clock of the world. */
  aboutTime: boolean;
  slots: Set<Slot>;
  test: Test;
  k: Num;
  n: Record<string, Num>; s: Record<string, string>; f: Record<string, boolean>; d: Record<string, Dir | null>;
  given: Set<string>;
  parts: KickPart[]; mutes: [string, Num][]; search: Dir[]; offset: { dir: Dir; length: Num } | null; hold: Test | null; falloff: Num | null;
  delay: Num; lasts: Num; spread: Num; early: Num; late: Num; cooldown: Num; every: Num; repeat: Num;
  uses: number | null; refill: string[]; reset: string[]; keepIf: [Num, 'up' | 'down'] | null; then: string[];
  each: string; clock: string; target: string;
}

export interface Thing {
  key: string; speed: Num; up: Num; inherits: Num; aim: Dir; from: Num; prestep: Num; gravity: number; engine: number; engineAfter: number; topSpeed: number; bounce: number; friction: number; arm: number; fuse: Num;
  goesOff: Set<string>; sticks: boolean; most: number; tooMany: string; reach: Num; hold: boolean; rules: Rule[]; half: number; look: string;
}
export interface Piece {
  tags: string[]; solids: Solid[]; zone: Solid[]; exit: { at: Vec; yaw: number } | null; mover: number; loose: number;
  motion: ((time: number) => { offset: Vec; velocity: Vec }) | null; path: Vec[] | null; look: Record<string, unknown>;
}
export interface Controls {
  forward: Num; back: Num; side: Num; up: Num; combine: string; plane: string; opposite: string; upCounts: boolean;
  diagonal: Num; keepUp: Num; shortest: Num; longest: Num; against: Num; snap: number; faces: string; turnRate: Num; allowed: number; /** Factors on the wished speed, one per block that has one. */ times: Num[];
}
/**
 * The rules of one kind of body, with lists prepared for the questions asked every tick: who acts in this slot, who listens to this event.
 * All lists keep the stack order, because order counts.
 */
export class RuleSet {
  /** Rules that run by themselves once per tick, one list per slot in the order of SLOTS, and those that run once per substep of the move. */
  readonly tick: Rule[][]; readonly substep: Rule[]; private events = new Map<string, Rule[]>();
  readonly settings: Record<'ground' | 'hit' | 'clock', Rule[]>;
  /** Room for settings() to keep what it has worked out. */
  readonly questions = { ground: new Map<string, unknown>(), hit: new Map<string, unknown>(), clock: new Map<string, unknown>() };
  /** Rules without a limit that pull because they play the part of gravity, for the reading of that name. */
  readonly gravity: Rule[];
  constructor(readonly all: Rule[]) {
    const of = (form: FormId): Rule[] => all.filter((r) => r.form === form);
    this.settings = { ground: of('ground'), hit: of('hit'), clock: of('clock') };
    const own = (each: 'tick' | 'substep', slot: Slot): Rule[] => all.filter((r) => r.each === each && !r.atOnce && r.slots.has(slot) && !(r.form in this.settings));
    this.tick = SLOTS.map((s) => own('tick', s)); this.substep = own('substep', 'move');
    this.gravity = of('pull').filter((r) => r.tag === 'gravity' && !r.given.has('limit') && r.tick);
  }
  /** Rules that an event starts, refills or resets. */
  hearing(event: string): Rule[] {
    let l = this.events.get(event);
    if (!l) this.events.set(event, l = this.all.filter((r) => r.refill.includes(event) || r.reset.includes(event) || (!r.tick && r.on.includes(event))));
    return l;
  }
}
export interface Program {
  dt: number;
  controls: Controls;
  sets: RuleSet[];
  things: Thing[];
  pieces: Piece[]; /** Pieces with a motion of their own, and loose things. */ moving: Piece[]; /** Numbers of the pieces that are zones. */ zoned: number[];
  solids: Solid[]; grid: SolidGrid;
  signed: boolean; lock: boolean;
  /** Longest look into the past that any rule needs, in ticks. */
  memory: number;
  floorY: number;
  wind: Vec;
}
export interface Ctx {
  P: Program; w: World; b: Body;
  /** Seconds that one use of a rule stands for right now, and how long the whole step of this body is. */
  dt: number; step: number;
  /** This body's own clock. Loose things live on the one that slow motion slows; yours is behind by the time you have saved up. */
  now: number;
  /** Raises an event on the current body. Set by the schedule. */
  raise: (name: string) => void;
}
export const solidOf = (c: Ctx, i: number): Solid | null => (i >= 0 ? c.P.solids[i] ?? null : null);
