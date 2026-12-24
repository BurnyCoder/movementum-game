/** What a rule can see while it runs, and the compiled shape of rules. Shared by all forms. */
import type { SolidGrid, Solid } from '../sim/collide';
import type { Body, World } from '../sim/types';
import type { Vec } from '../sim/vec';
import type { FormId, Slot } from './vocabulary';

export type Num = (c: Ctx) => number;
export type Dir = (c: Ctx) => Vec;
export type Test = (c: Ctx) => boolean;

export interface KickPart { axis: Dir; keep: Num; add: Num; floor: Num; ceiling: Num }
export interface Rule {
  /** Position in the body's rule list, and an opaque key for the ledger. Names of tricks never get here. */
  index: number; key: string;
  form: FormId; tag: string;
  /** Piece this rule belongs to, or -1. */
  piece: number;
  on: string[]; tick: boolean; atOnce: boolean;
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
  key: string; speed: Num; up: Num; inherits: Num; aim: Dir; from: Num; prestep: Num; gravity: number; bounce: number; friction: number; arm: number; fuse: Num;
  goesOff: Set<string>; sticks: boolean; most: number; tooMany: string; reach: Num; hold: boolean; rules: Rule[]; half: number; look: string;
}
export interface Piece {
  tags: string[]; solids: Solid[]; zone: Solid[]; exit: { at: Vec; yaw: number } | null; mover: number; loose: number;
  motion: ((time: number) => { offset: Vec; velocity: Vec }) | null; path: Vec[] | null; look: Record<string, unknown>;
}
export interface Controls {
  forward: Num; back: Num; side: Num; up: Num; combine: string; plane: string; opposite: string; upCounts: boolean;
  diagonal: Num; keepUp: Num; shortest: Num; longest: Num; against: Num; snap: number; faces: string; turnRate: Num; allowed: number;
}
export interface Program {
  dt: number;
  controls: Controls;
  sets: Rule[][];
  things: Thing[];
  pieces: Piece[];
  solids: Solid[]; grid: SolidGrid;
  signed: boolean; lock: boolean;
  /** Longest look into the past that any rule needs, in ticks. */
  memory: number;
  floorY: number;
  wind: Vec;
}
export interface Ctx {
  P: Program; w: World; b: Body; dt: number;
  /** Raises an event on the current body. Set by the schedule. */
  raise: (name: string) => void;
}
export const solidOf = (c: Ctx, i: number): Solid | null => (i >= 0 ? c.P.solids[i] ?? null : null);
