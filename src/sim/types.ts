/**
 * The state of a running world. Everything here is plain data (numbers, strings, arrays), so a snapshot is a deep copy and a
 * replay can start from any saved moment. Compiled rules live separately in the Program (see src/rows/compile.ts).
 */
import type { Vec } from './vec';

/** What the player's hands did this tick. Angles in radians; keys is a bit mask over KEYS in vocabulary.ts. */
export interface Input { keys: number; yaw: number; pitch: number }

export interface ActionState {
  /** Index of the rule that started it. */
  rule: number;
  name: string; since: number; longest: number; shortest: number; priority: number;
  /** Factor per rule tag while the action lasts; missing means 1. */
  mutes: Record<string, number>;
  standing: 'as measured' | 'always' | 'never';
  height: number; headStays: number;
}
/** A change that is paid out over time. */
export interface Payment { /** What one step of the length "step" pays. */ dv: Vec; step: number; /** How many such parts are still to be paid. */ left: number; source: string }
/** Memory of one rule on one body. */
/** window is the length of the time span that an event starts (0: none), due the moments from which it may begin, windowEnd the end of the one that has. */
export interface RuleState { due: number[]; window: number; windowEnd: number; readyAt: number; usesLeft: number; clock: number; okAt: number }

export interface Body {
  id: number;
  /** Which rule list this body uses: 0 is the player's stack, others belong to loose pieces. */
  set: number;
  /** Middle of the feet, own velocity, and motion that only moves you during this tick. */
  p: Vec; v: Vec; carry: Vec;
  /** Position and velocity at the start of the tick. */
  p0: Vec; v0: Vec;
  yaw: number; pitch: number; yawBefore: number; face: number;
  /** Signed speed along the facing, for bodies that store their motion that way. */
  drive: number;
  tilt: number; tiltRate: number;
  half: number; height: number; full: number; mass: number;
  keys: number; keysBefore: number; wish: Vec;
  standing: boolean; floorN: Vec; floorSolid: number;
  touchWall: boolean; touchCeiling: boolean; wallN: Vec; hitN: Vec; touched: number; contacts: number;
  impact: number; lost: number; moved: number;
  stuck: boolean; depth: number; stuckSince: number; wayOut: Vec;
  airSince: number; groundSince: number; highest: number; travelled: number;
  mem: Record<string, number>;
  /** When each event last happened, for "since:event". */
  seen: Record<string, number>;
  action: ActionState | null;
  /** Actions that run beside the main one, by name. */
  also: Record<string, { since: number; longest: number; rule: number; mutes: Record<string, number> }>;
  anchor: Vec | null; saved: Vec | null; held: number;
  /** Pieces whose zone the body is inside of, or whose surface it touched. */
  inside: number[];
  /** Until when solids are ignored, and which piece only (-1: all of them). */
  ghostUntil: number; ghostPiece: number;
  /** Last speed of the thing that carried you, and when. */
  giver: Vec; giverAt: number;
  blastFrom: Vec; /** Where the thing was when it went off, before any lift. */ blastHit: Vec; blastDistance: number; blastSource: number;
  payments: Payment[];
  rules: RuleState[];
  /** Past positions and velocities, newest last, six numbers per tick. */
  past: number[];
}

export interface Projectile {
  id: number; thing: number; owner: number; p: Vec; v: Vec; born: number; fuseAt: number;
  /** The solid it sticks to (-1: none), and where on it. */
  stuckTo: number; grip: Vec; fire: boolean; strength: number;
}
/** A blast waits until everybody has felt it: you may be saving up time, or the rest of the world may stand still. */
export interface Blast { p: Vec; hit: Vec; thing: number; owner: number; strength: number; direct: number; feltByYou: boolean; feltByThings: boolean }

export interface World {
  tick: number; time: number;
  /** The clock of everything but you, which slow motion slows down, and how fast it runs right now (1 is normal). */
  pieceTime: number; pace: number;
  /** Your own clock, which stands still while you save up time. */
  yourTime: number;
  random: number;
  bodies: Body[]; projectiles: Projectile[]; blasts: Blast[]; /** How many of the blasts, from the front, are felt in this tick. */ due: number;
  /** Offset and velocity of each moving solid. */
  movers: { offset: Vec; velocity: Vec }[];
  nextId: number;
  /** Ticks saved up instead of used. */
  bank: number;
  /** Net change of total speed per cause since the start, for the player. */
  ledger: Record<string, number>;
  /** Set when the safety limit was reached: which cause did it. */
  runaway: string | null;
  /** Events of the last tick, for sounds, effects, splits and tests. */
  events: { name: string; body: number; p: Vec }[];
  finished: number;
}

/** No speed may exceed this (m/s), so that every number stays finite. */
export const SPEED_LIMIT = 1e6;
