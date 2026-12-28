/**
 * New names for the units of a block. Two games often use one name, such as "w", for different lengths. When their tricks become one block,
 * one of them has to call its unit something else. A unit may also be called like a direction, a choice or a function ("up", "flat", "min"),
 * so the text of a block is changed only where src/rows/compile.ts reads a formula, and there only where the formula reader sees a unit.
 */
import { UNITS } from '../forms/formula';
import type { DirData } from '../forms/readings';
import { CARD, FORMS } from '../forms/vocabulary';
import type { Block, RuleData, ThingData, Units } from './schema';

type Change = <T>(value: T) => T;
/** Settings outside the rules that hold formulas (see the types in ./schema.ts). Everything else there is a name, a choice or a plain number. A body is always given in metres, never in the units of a block. */
const THING = ['speed', 'up', 'inherits', 'from', 'prestep', 'gravity', 'engine', 'engineAfter', 'topSpeed', 'bounce', 'friction', 'arm', 'fuse', 'reach', 'size'];
const CONTROLS = ['forward', 'back', 'side', 'up', 'diagonal', 'keepUp', 'shortest', 'longest', 'against', 'times', 'turnRate'];
const PART = ['keep', 'add', 'floor', 'ceiling'];

/** A copy in which "change" was applied to the settings with these names. */
const only = <T extends object>(x: T, keys: string[], change: Change): T => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, keys.includes(k) ? change(v as unknown) : v])) as T;
/** The word that names a direction stays. Its angles, its weights and how long ago it was are formulas. It can be built from other directions. */
function inDirection(d: DirData, change: Change): DirData {
  if (typeof d !== 'object' || d === null) return d;
  if ('blend' in d) return { ...d, blend: d.blend.map(([part, weight]) => [inDirection(part, change), change(weight)]) };
  return only(only(d, ['ago', 'rotate', 'tilt'], change), ['of', 'mirror', 'past'], ((x: DirData) => inDirection(x, change)) as Change);
}
/** A condition is a formula if it compares something. Otherwise it names a fact, such as "ground". */
const inConditions = (x: unknown, change: Change): unknown => Array.isArray(x) ? x.map((y) => inConditions(y, change)) : typeof x === 'string' && /[<>=]/.test(x) ? change(x) : x;

function inRule(r: RuleData, change: Change): RuleData {
  const setting = (key: string, v: unknown): unknown => {
    if (v === null || v === undefined) return v; // counts as "not set", also for lists and maps
    const kind = (FORMS[r.form].sliders[key] ?? CARD[key])?.kind;
    if (kind === 'number') return change(v);
    if (kind === 'direction') return inDirection(v as DirData, change);
    switch (key) { // lists and maps, each with a layout of its own
      case 'if': case 'hold': return inConditions(v, change);
      case 'mutes': return only(v as object, Object.keys(v as object), change);
      case 'search': return (v as DirData[]).map((d) => inDirection(d, change));
      case 'offset': { const [d, length] = v as [DirData, unknown]; return [inDirection(d, change), change(length)]; }
      case 'parts': return (v as { axis?: DirData }[]).map((p) => only(only(p, PART, change), ['axis'], ((d: DirData) => inDirection(d, change)) as Change));
      default: return v;
    }
  };
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, setting(k, v)])) as RuleData;
}

/**
 * The block, ready to be put together with one that has the units "taken": a unit whose name has another size there gets a longer name.
 * The parts that no mix keeps, "demo" and "rivals", stay as they are.
 */
export function renameUnits(b: Block, taken: Units = {}): Block {
  const units = b.units ?? {}, names = new Set(Object.keys(units).filter((n) => (taken[n] ?? units[n]) !== units[n]));
  if (names.size === 0) return b;
  let end = 'q';
  while ([...names].some((n) => [taken, units, UNITS].some((known) => n + end in known))) end += 'q';
  // The parts of a formula as the reader in src/forms/formula.ts splits them: [readings], numbers (also 1e3) and words. A word before "(" is a function.
  const change: Change = (v) => (typeof v !== 'string' ? v : v.replace(/\[[^\]]*\]|\d*\.?\d+(?:e[+-]?\d+)?|[a-zA-Z]+(?![a-zA-Z]|\s*\()/g, (part) => (names.has(part) ? part + end : part))) as typeof v;
  const inThing = (t: ThingData): ThingData => ({ ...only(t, THING, change), ...(t.aim !== undefined ? { aim: inDirection(t.aim, change) } : {}), ...(t.rules ? { rules: t.rules.map((r) => inRule(r, change)) } : {}) });
  return {
    ...b, rules: b.rules.map((r) => inRule(r, change)), units: Object.fromEntries(Object.entries(units).map(([k, v]) => [names.has(k) ? k + end : k, v])),
    ...(b.controls ? { controls: only(b.controls, CONTROLS, change) } : {}),
    ...(b.things ? { things: Object.fromEntries(Object.entries(b.things).map(([k, t]) => [k, inThing(t)])) } : {}),
  };
}
