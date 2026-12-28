/** The data format of rows, blocks, bodies, controls, things and levels, and the checker that every file must pass. */
import { ANSWERS, CARD, EVENTS, EVENT_PREFIXES, FORMS, FORM_IDS, idle, KEYS, MOVERS, SLOTS, type FormId, type Slider } from '../forms/vocabulary';
import { parse, UNITS, type Reader } from '../forms/formula';
import { direction, fact, history, isEvent, reading, type DirData } from '../forms/readings';
import type { Ctx } from '../forms/context';
import type { Hands } from '../hands/perform';

export type Value = number | string;
/** One rule: a form, the shared card settings, and that form's sliders. Every other key must exist in the vocabulary. */
export type RuleData = { form: FormId } & Record<string, unknown>;
/** Length and tick of the original game, so that rows can be written in its own numbers: "4 w/t" is 4 of its units per tick. */
export type Units = Record<string, number>;

export interface ThingData { speed?: Value; up?: Value; inherits?: Value; aim?: DirData; from?: Value; prestep?: Value; gravity?: Value; /** Speeds up (or brakes, if negative) along its flight, up to topSpeed. */ engine?: Value; /** Seconds until the engine starts. */ engineAfter?: Value; topSpeed?: Value; bounce?: Value; friction?: Value; arm?: Value; fuse?: Value; goesOff?: string[]; sticks?: boolean; most?: number; tooMany?: string; reach?: Value; size?: Value; look?: string; rules?: RuleData[] }
export interface ControlsData { forward?: Value; back?: Value; side?: Value; up?: Value; combine?: string; plane?: string; opposite?: string; upCounts?: boolean; diagonal?: Value; keepUp?: Value; shortest?: Value; longest?: Value; against?: Value; /** Multiplies the wished speed; the factors of several blocks multiply. */ times?: Value; snap?: number; faces?: string; turnRate?: Value; allowed?: string[] }
export interface BodyData { id?: string; name?: string; half?: Value; height?: Value; mass?: number; stores?: 'velocity' | 'drive'; lock?: 'none' | 'sideways'; look?: string; camera?: string; eye?: number }
export type Badge = 'source code' | 'documented' | 'model';
/** Why speed (or height, or a way through a wall) can grow at all. Used to compare tricks that share a cause with tricks that do not. */
export const CAUSES = ['one-way limit', 'missing limit', 'skipped loss', 'misdirected correction', 'repeated bonus', 'height into speed', 'uncapped push', 'stale or coarse number'] as const;
export type Cause = (typeof CAUSES)[number];

/** Everything needed to run a trick. The first group is shown to people only; the simulation receives the second group. */
export interface Block {
  id: string; name: string; game: string; family: string; badge: Badge; plain: string; how?: string; why?: string; sources: string[]; note?: string; links?: string[];
  /** Other blocks or world pieces this one cannot work without. The card shows them and can add what is missing. */
  needs?: string[]; idea?: boolean; /** The row writes the result itself instead of letting it come out of rules. */ typedIn?: boolean; exclusive?: string; /** The block that this one is a game variant of. */ variantOf?: string;
  /** Goes through walls, teleports, or gains something from saving and loading. Loading that only undoes a loss does not count. Runs with such a block have a list of their own (src/modes/records.ts). */
  clip?: boolean;
  units?: Units; rules: RuleData[]; controls?: ControlsData; body?: BodyData; things?: Record<string, ThingData>; rate?: number;
  /** Factor on rules of other blocks, by tag: { "air cap": 0 } switches them off. Fades with this block's strength. */
  replaces?: Record<string, number>;
  /** What the hands do to perform it, and what must come out. */
  demo?: Demo;
  /** The predicted root cause; demo.control sets it to its ordinary value. Rivals are other explanations: changing them should not remove the gain. */
  cause?: Cause; rivals?: { rule: number | string; set: Record<string, unknown>; why: string }[];
}
/** A small room, a start, what the hands do, and the result that proves the trick. "control" changes one slider and must remove the effect. */
export interface Demo {
  on?: string; with?: string[]; body?: string; room?: string | { pieces: PieceData[]; spawn?: [number, number, number] };
  start?: { speed?: Value; up?: Value; yaw?: number; at?: [number, number, number]; face?: number }; seconds: number; hands: Hands;
  read?: string; take?: 'end' | 'most' | 'least'; expect?: [number | null, number | null];
  control?: { /** A number for the block's own rules, "rocket.0" for the first rule of its thing "rocket". */ rule?: number | string; set?: Record<string, unknown>; off?: boolean; expect: [number | null, number | null] };
}

export type Shape = 'box' | 'wedge' | 'roof' | 'loop' | 'halfpipe' | 'tube' | 'stairs' | 'curve' | 'rail';
/** A slider that a level puts under the mouse wheel. "best" is the value the solver uses. */
export interface TuneData { id: string; path: string; lo: number; hi: number; label: string; unit?: string; best?: unknown }
export interface PieceData {
  kind?: string; shape?: Shape; at: [number, number, number]; size?: [number, number, number]; yaw?: number; pitch?: number; roll?: number; tags?: string[]; friction?: number;
  zone?: boolean; oneSided?: boolean; color?: string; rules?: RuleData[]; units?: Units; flow?: { dir: [number, number, number]; speed: Value };
  exit?: { at: [number, number, number]; yaw?: number; pitch?: number }; motion?: { by?: [number, number, number]; every: number; shape?: 'sine' | 'triangle' | 'saw' | 'pulse'; phase?: number; circle?: number };
  loose?: { mass: number; rules?: RuleData[] }; steps?: number; path?: [number, number, number][]; label?: string; radius?: number;
  /** Shown while you are inside; blocks switched on or off when you enter. Used by the first run and the lessons. */
  hint?: string; /** Not drawn; for zones that only tell you something. */ hidden?: boolean; gives?: string[]; takes?: string[]; tune?: TuneData;
}
export interface LevelData { id: string; name: string; mode?: string; spawn: { at: [number, number, number]; yaw?: number; speed?: number }; floor?: number; wind?: [number, number, number]; pieces: PieceData[]; [extra: string]: unknown }

const CARD_VALUES = new Set(['strength', 'delay', 'lasts', 'spread', 'early', 'late', 'cooldown', 'every', 'repeat']);
const reader: Reader<Ctx> = { reading, history };

/** The rules of a thrown thing act once, on everybody in reach, in the moment it goes off. So nothing that says when or how often has a meaning there. */
const NOT_THROWN = ['when', 'slot', 'each', 'delay', 'lasts', 'early', 'late', 'cooldown', 'uses', 'refill', 'reset', 'every', 'repeat', 'keepIf', 'then'];

/** Checks one rule and returns a list of problems, empty when it is fine. "thrown" marks a rule of a thrown thing. */
export function checkRule(r: RuleData, units: Units = {}, thrown = false): string[] {
  const bad: string[] = [];
  if (!FORM_IDS.includes(r.form)) return [`unknown form "${String(r.form)}"`];
  const info = FORMS[r.form], attempt = (what: string, f: () => unknown): void => { try { f(); } catch (e) { bad.push(`${what}: ${(e as Error).message}`); } };
  const value = (key: string, v: unknown): void => { if (typeof v === 'string') attempt(key, () => parse(v, reader, units)); else if (typeof v !== 'number') bad.push(`${key} must be a number or formula`); };
  const slider = (key: string, s: Slider, v: unknown): void => {
    if (s.kind === 'number') value(key, v);
    else if (s.kind === 'choice') { if (!s.choices!.includes(v as string)) bad.push(`${key} cannot be "${String(v)}"`); }
    else if (s.kind === 'direction') { if (!['flat', 'speed', 'drive'].includes(v as string) && !(key === 'relativeTo' && (v as string) in MOVERS)) attempt(key, () => direction(v as DirData, (x) => (typeof x === 'number' ? () => x : parse(x, reader, units)))); }
    else if (s.kind === 'flag') { if (typeof v !== 'boolean') bad.push(`${key} must be true or false`); }
  };
  for (const [key, v] of Object.entries(r)) {
    if (key === 'form' || key === 'note') continue;
    const s = info.sliders[key] ?? CARD[key];
    if (!s) { bad.push(`"${key}" is not a slider of ${r.form}`); continue; }
    if (CARD_VALUES.has(key)) value(key, v); else slider(key, s, v);
    if (thrown ? NOT_THROWN.includes(key) : key === 'on' && v !== 'self') bad.push(`"${key}" does nothing ${thrown ? 'in' : 'outside'} the rules of a thrown thing`);
    if (idle(r.form, key)) bad.push(`"${key}" does nothing in a rule of the form "${info.title}"`);
  }
  for (const e of [r.when ?? [], r.then ?? [], r.refill ?? [], r.reset ?? []].flat() as string[])
    {
    const [head, arg] = e.split(':');
    if (!isEvent(e) && !(head! in EVENTS) && !EVENT_PREFIXES.includes(head as 'x')) bad.push(`unknown event "${e}"`);
    if ((head === 'press' || head === 'release') && !KEYS.includes(arg as 'jump')) bad.push(`unknown key in event "${e}"`);
  }
  for (const t of ((r.if ?? []) as (string | string[])[]).flat()) attempt(`if "${t}"`, () => (/[<>=]/.test(t) ? parse(t, reader, units) : fact(t)));
  for (const s of [r.slot ?? []].flat() as string[]) if (!SLOTS.includes(s as 'move')) bad.push(`unknown slot "${s}"`);
  for (const p of (r.parts ?? []) as Record<string, unknown>[]) for (const [k, v] of Object.entries(p)) {
    if (k === 'axis') attempt('part axis', () => direction(v as DirData, (x) => (typeof x === 'number' ? () => x : parse(x, reader, units))));
    else if (['keep', 'add', 'floor', 'ceiling'].includes(k)) value(`part ${k}`, v); else bad.push(`unknown part value "${k}"`);
  }
  if (r.uses !== undefined && typeof r.uses !== 'number' && r.uses !== 'none') bad.push('uses must be a plain number or "none"');
  if ((ANSWERS as readonly string[]).includes(r.form) && ![r.when ?? 'tick'].flat().includes('tick') && r.lasts === undefined) bad.push(`a rule of the form "${info.title}" that an event starts needs "lasts", or it would never count`);
  if ((r.form === 'memory' || r.form === 'action') && typeof r.name !== 'string') bad.push(`${r.form} needs a name`);
  return bad;
}
/** Which rule is meant: a number for the block's own rules, "rocket.0" for the first rule of its thing "rocket", or the block's "controls" or "body". */
export function ruleAt(b: Block, at: number | string): RuleData | undefined {
  if (typeof at === 'number') return b.rules[at];
  if (at === 'controls' || at === 'body') return b[at] as unknown as RuleData | undefined;
  const dot = at.lastIndexOf('.');
  return b.things?.[at.slice(0, dot)]?.rules?.[Number(at.slice(dot + 1))];
}
export function checkBlock(b: Block): string[] {
  const bad = b.rules.flatMap((r, i) => checkRule(r, b.units).map((p) => `rule ${i + 1} (${r.form}): ${p}`));
  for (const [name, t] of Object.entries(b.things ?? {})) for (const r of t.rules ?? []) bad.push(...checkRule(r, b.units, true).map((p) => `thing ${name} (${r.form}): ${p}`));
  for (const k of ['id', 'name', 'game', 'family', 'badge', 'plain'] as const) if (!b[k]) bad.push(`"${k}" is missing`);
  if (!['source code', 'documented', 'model'].includes(b.badge)) bad.push(`badge "${b.badge}" is unknown`);
  if (b.badge !== 'model' && !b.idea && !b.sources?.length) bad.push('needs a source');
  if (b.typedIn && b.badge !== 'model') bad.push('a typed-in result needs the badge "model"');
  const steps = b.demo?.hands?.steps ?? [];
  for (const k of steps.flatMap((s) => [...(s.hold ?? []), ...(s.tap ?? []), ...(s.when ?? []).flatMap((w) => w.hold), ...(s.seek?.keys ?? []).flat()])) if (!KEYS.includes(k)) bad.push(`demo presses an unknown key "${k}"`);
  if (b.demo && (b.demo.room as { spawn?: unknown[] } | undefined)?.spawn?.some((x) => typeof x !== 'number')) bad.push('demo: spawn takes plain numbers');
  for (const k of b.controls?.allowed ?? []) if (!KEYS.includes(k as 'jump')) bad.push(`unknown key "${k}"`);
  if (b.cause && !CAUSES.includes(b.cause)) bad.push(`cause "${b.cause}" is unknown`);
  for (const r of b.rivals ?? []) if (!ruleAt(b, r.rule) || !r.why) bad.push('a rival needs an existing rule and a reason');
  else if (typeof r.rule === 'number' || r.rule.includes('.')) bad.push(...checkRule({ ...ruleAt(b, r.rule)!, ...Object.fromEntries(Object.entries(r.set).filter(([, v]) => v !== null)) }, b.units, typeof r.rule === 'string').map((p) => `rival: ${p}`));
  if (b.demo?.control?.set && !ruleAt(b, b.demo.control.rule ?? 0)) bad.push('the control names a rule that does not exist');
  if (b.exclusive && !['base', 'body', 'style'].includes(b.exclusive)) bad.push('only base, body and style may be exclusive; everything else stacks');
  for (const u of Object.keys(b.units ?? {})) if (u in UNITS || u === 'none') bad.push(`unit "${u}" already has a meaning`);
  return bad;
}
