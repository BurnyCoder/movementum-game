/**
 * Turns rows into a runnable Program. This is the border that names cannot cross: the Program holds functions, numbers and opaque keys
 * such as "2.1" (block 2, rule 1); trick and game names stay behind in the data.
 */
import { RuleSet, type Controls, type Ctx, type Dir, type Num, type Piece, type Program, type Rule, type Test, type Thing } from '../forms/context';
import { AMOUNT_LIMIT, curve, parse, tame, type Reader } from '../forms/formula';
import { relieved } from '../forms/memory';
import { direction, fact, history, reading, velocityOf, type DirData } from '../forms/readings';
import { blended } from '../forms/settings';
import { ANSWERS, FORMS, KEYS, READINGS, type Slot } from '../forms/vocabulary';
import { makeBrush, type Brush } from '../sim/brush';
import { SolidGrid, type Solid } from '../sim/collide';
import { cos, sin, PI } from '../sim/dmath';
import type { Body, World } from '../sim/types';
import { mul, sub, unit, vec, ZERO, type Vec } from '../sim/vec';
import { shapesOf } from './shapes';
import type { BodyData, ControlsData, LevelData, PieceData, RuleData, ThingData, Units, Value } from './schema';

export interface StackBlock { strength?: number; units?: Units; rules: RuleData[]; controls?: ControlsData; body?: BodyData; things?: Record<string, ThingData>; rate?: number; replaces?: Record<string, number> }
export interface Stack { body: BodyData; controls: ControlsData; blocks: StackBlock[]; rate?: number }

/** Seconds of the past that are kept, as soon as any formula looks back. Spans may be formulas themselves, so their size is not known in advance. */
const PAST = 6;
let longest = 0;
const lookBack = (span?: Num): void => {
  longest = PAST;
  if (span?.fixed && span(undefined as unknown as Ctx) > PAST) throw new Error(`Only the last ${PAST} seconds are stored, so no rule can look back further`);
};
const reader: Reader<Ctx> = {
  reading,
  history: (name, how, span) => { lookBack(span); return history(name, how, span); },
};
const constant = (x: number): Num => Object.assign(() => x, { fixed: true as const });
export function num(v: Value | undefined, units: Units = {}, fallback = 0): Num {
  if (v === undefined) return constant(fallback);
  if (typeof v === 'number') return constant(v);
  if (v === 'none') return constant(Infinity);
  if (v === '-none') return constant(-Infinity);
  const f = parse(v, reader, units), read = (c: Ctx): number => { const x = f(c); return x === Infinity || x === -Infinity ? Math.sign(x) * AMOUNT_LIMIT : tame(x); };
  return /[[(]/.test(v) ? read : constant(read(undefined as unknown as Ctx)); // without a reading or a function it is a number with a unit
}
const plain = (v: Value | undefined, units: Units, fallback: number): number => num(v, units, fallback)(undefined as unknown as Ctx);
/** A direction may be built from others, and any of them may be one of the past. */
function seePast(d: DirData, units: Units): void {
  if (typeof d === 'string' || 'vec' in d) return;
  if ('past' in d) lookBack(num(d.ago, units));
  else if ('blend' in d) for (const [part] of d.blend) seePast(part, units);
  else { seePast(d.of, units); if (d.mirror !== undefined) seePast(d.mirror, units); }
}
const dir = (d: DirData, units: Units): Dir => { seePast(d, units); return direction(d, (x) => num(x, units)); };
const list = (v: unknown): string[] => (v === undefined || v === null ? [] : Array.isArray(v) ? (v as string[]) : [v as string]);

function test(conditions: unknown, units: Units): Test {
  const one = (t: string): Test => { if (/[<>=]/.test(t)) { const f = parse(t, reader, units); return (c) => f(c) !== 0; } return fact(t); };
  const groups = ((conditions ?? []) as (string | string[])[]).map((g) => { const any = (Array.isArray(g) ? g : [g]).map(one); return any.length === 1 ? any[0]! : (c: Ctx) => any.some((f) => f(c)); });
  return (c) => { for (const g of groups) if (!g(c)) return false; return true; };
}

/** Each [reading] that a value names, however deep it stands in it. */
const namesRead = (v: unknown): string[] => (typeof v === 'string' ? [...v.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]!.trim()) : typeof v === 'object' && v !== null ? Object.values(v).flatMap(namesRead) : []);
/** The rules of the things that a block throws. */
const thrown = (b: Pick<StackBlock, 'things'>): RuleData[] => Object.values(b.things ?? {}).flatMap((t) => t.rules ?? []);
const CONDITIONS = new Set(['if', 'hold', 'keepIf']);
/**
 * Stored numbers that a block changes by one each time and only asks for in conditions: "after the second key press", "while one is left". There is nothing to
 * make stronger: with 0.999 per press, a trick that needs two would never start.
 */
function countsOf(b: Pick<StackBlock, 'rules' | 'things' | 'controls'>): Set<string> {
  const asked = new Set<string>(), used = new Set<string>();
  const look = (v: unknown, into: Set<string>): void => { if (typeof v === 'object' && v !== null) for (const [key, x] of Object.entries(v)) look(x, CONDITIONS.has(key) ? asked : into); else for (const x of namesRead(v)) into.add(x); };
  look([b.rules, Object.values(b.things ?? {}), b.controls], used);
  const byOne = [...b.rules, ...thrown(b)].filter((r) => r.form === 'memory' && Math.abs(Number(r.add)) === 1).map((r) => String(r.name));
  return new Set(byOne.filter((x) => asked.has(`mem:${x}`) && !used.has(`mem:${x}`)));
}
/** Does this rule let a number run down that the same block sets: a timer (leak), or a count that loses one each time? */
const runsDown = (r: RuleData, all: RuleData[]): boolean => r.form === 'memory' && r.fill === undefined && (r.add === undefined ? r.leak !== undefined : r.add === -1)
  && all.some((o) => o.form === 'memory' && o.name === r.name && o.set !== undefined && o.set !== 0);
/** Does a value with these readings hang on your own speed? */
type Own = (names: string[]) => boolean;
/**
 * A reading of your speed, also in a direction ("along facing"), or of your place per step; a stored number into which one of these goes, on whatever way;
 * or the wished speed, if the keys ask for a share of your speed. "rules" are all those that write into the same memory.
 */
function ownSpeeds(rules: RuleData[], controls: ControlsData[] = []): Own {
  const own = new Set<string>(), dim = (x: string): string | undefined => READINGS[x]?.dim;
  const is: Own = (names) => names.some((x) => own.has(x) || x.startsWith('along ') || (dim(x) === 'speed' && x !== 'wish speed' && x !== 'giver speed')) || (names.includes('dt') && names.some((x) => dim(x) === 'length'));
  const goesIn = ['set', 'add', 'keep', 'fill', 'leak', 'leakShare', 'smallest', 'largest'], flows = rules.filter((r) => r.form === 'memory').map((r) => ({ into: `mem:${String(r.name)}`, from: namesRead(goesIn.map((x) => r[x])) }));
  for (const c of controls) flows.push({ into: 'wish speed', from: namesRead({ ...c, turnRate: 0 }) }); // how fast you turn is no wished speed
  for (let before = -1; before !== own.size;) { before = own.size; for (const f of flows) if (is(f.from)) own.add(f.into); }
  return is;
}
/** What a rule must know of its block: all its rules, and what it counts. */
interface Near { rules: RuleData[]; counts: Set<string> }
/** And of all the others: what hangs on your own speed. */
interface Around extends Near { own: Own }
const ALONE: Around = { rules: [], counts: new Set(), own: ownSpeeds([]) };
/** Timers and counts are only on or off: half as strong, they would go on for twice as long or need twice as many key presses. */
const keepsPace = (r: RuleData, a: Near): boolean => r.form === 'memory' && (a.counts.has(String(r.name)) || runsDown(r, a.rules));
/** What a clock rule says about the time of the world. All its other sliders are about your own steps. */
const WORLDLY = ['world', 'bank', 'spend', 'hold'];
/** A time span about both is measured by two clocks, so such a rule is compiled as two. Otherwise writing out the neutral "world: 1" would change how long a long step lasts. */
function perClock(r: RuleData): RuleData[] {
  const own = Object.keys(FORMS.clock.sliders).filter((x) => !WORLDLY.includes(x)), has = (l: string[]): boolean => l.some((x) => r[x] !== undefined);
  if (r.form !== 'clock' || list(r.when ?? 'tick').includes('tick') || !has(own) || !has(WORLDLY)) return [r];
  return [WORLDLY, own].map((l) => Object.fromEntries(Object.entries(r).filter(([x]) => !l.includes(x))) as RuleData);
}
/** Rules that are only on or off, whatever their strength. */
const onOff = (r: RuleData): boolean => r.form === 'action' || r.form === 'place' || (r.form === 'memory' && r.set !== undefined);
const jumps = (r: RuleData): boolean => list(r.then).includes('jump');
/** One rule row becomes one Rule. names maps the block's own thing names to their numbers. */
export function compileRule(d: RuleData, index: number, key: string, units: Units, strength: number, names: Record<string, number>, piece = -1, around = ALONE): Rule {
  const info = FORMS[d.form], n: Rule['n'] = {}, s: Rule['s'] = {}, f: Rule['f'] = {}, dirs: Rule['d'] = {}, given = new Set<string>();
  for (const [name, slider] of Object.entries(info.sliders)) {
    const v = d[name];
    if (v !== undefined) given.add(name);
    switch (slider.kind) {
      case 'number': n[name] = num((v ?? slider.neutral ?? undefined) as Value | undefined, units); break;
      case 'choice': case 'text': s[name] = String(v ?? slider.neutral ?? ''); break;
      case 'flag': f[name] = Boolean(v ?? slider.neutral); break;
      case 'direction': {
        const x = (v ?? slider.neutral) as DirData | null;
        if (typeof x === 'string') s[name] = x;
        dirs[name] = x === null || x === 'flat' || x === 'speed' || x === 'drive' ? null : name === 'relativeTo' && typeof x === 'string' ? velocityOf(x) ?? dir(x, units) : dir(x, units);
      }
    }
  }
  const rename = (e: string): string => {
    const [head, ...rest] = e.split(':'), arg = rest.join(':');
    if (head === 'throw' && arg in names) return `throw:${names[arg]}`;
    if (e.startsWith('x:fire ') && e.slice(7) in names) return `x:fire#${names[e.slice(7)]}`;
    return piece >= 0 && (e === 'enter' || e === 'leave') ? `${e}:#${piece}` : e;
  };
  const on = list(d.when ?? 'tick').map(rename), tick = on.includes('tick'), later = ['delay', 'lasts', 'early', 'late'].some((k) => d[k] !== undefined);
  const parts = (d.parts as Record<string, unknown>[] | undefined) ?? (d.form === 'kick' ? [{ axis: d.axis, keep: d.keep, add: d.add, floor: d.floor, ceiling: d.ceiling }] : []);
  const inside: Test | null = piece >= 0 ? (c) => c.b.inside.includes(piece) : null, base = test(d.if, units);
  const passing = on.some((e) => e.startsWith('leave:'));
  if (d.giver === 'trail') lookBack(); // your own trail is read from the recorded past
  const waits = d.form === 'spring' && d.target === 'overlap' && d.result === 'speed';
  const fall = d.falloff as [number, number][] | undefined, reach = n.reach, offset = d.offset as [DirData, Value] | undefined;
  return {
    index, key, form: d.form, tag: String(d.tag ?? d.form), piece, on, tick, waits, relieves: false, aboutTime: d.form === 'clock' && WORLDLY.some((x) => d[x] !== undefined),
    atOnce: !tick && !waits && !later && d.slot === undefined && !(ANSWERS as readonly string[]).includes(d.form),
    slots: new Set((d.each === 'substep' ? ['move'] : d.slot === undefined ? (d.form === 'ground' ? ['ground', 'landing'] : [info.slot]) : list(d.slot)) as Slot[]),
    test: inside && !passing ? (c) => inside(c) && base(c) : base,
    k: ((x, steady) => (c: Ctx) => { const k = x(c) * strength; return steady && k > 0 ? 1 : k; })(num((d.strength ?? 1) as Value, units), keepsPace(d, around)),
    n, s, f, d: dirs, given,
    parts: parts.map((p) => ({ axis: dir((p.axis ?? 'up') as DirData, units), keep: num((p.keep ?? 1) as Value, units), add: num((p.add ?? 0) as Value, units), floor: num((p.floor ?? '-none') as Value, units), ceiling: num((p.ceiling ?? 'none') as Value, units), sets: (tick || d.lasts !== undefined) && !around.own(namesRead(p.add)) })),
    mutes: Object.entries((d.mutes ?? {}) as Record<string, Value>).map(([tag, v]) => [tag, num(v, units)]),
    search: ((d.search ?? []) as DirData[]).map((x) => dir(x, units)),
    offset: offset ? { dir: dir(offset[0], units), length: num(offset[1], units) } : null,
    hold: d.hold ? test(d.hold, units) : null,
    falloff: fall ? (c) => curve(reach!(c) > 0 ? c.b.blastDistance / reach!(c) : 0, fall.flat()) : null,
    delay: num((d.delay ?? 0) as Value, units), lasts: num((d.lasts ?? 0) as Value, units), spread: num((d.spread ?? 0) as Value, units),
    early: num((d.early ?? 0) as Value, units), late: num((d.late ?? 0) as Value, units), cooldown: num((d.cooldown ?? 0) as Value, units),
    every: num((d.every ?? 0) as Value, units), repeat: num((d.repeat ?? 1) as Value, units),
    uses: d.uses === undefined ? null : plain(d.uses as Value, units, 1), refill: list(d.refill).map(rename), reset: list(d.reset).map(rename),
    keepIf: d.keepIf ? [num(`[${(d.keepIf as string[])[0]}]`), (d.keepIf as ['', 'up'])[1]] : null,
    then: list(d.then).map(rename), each: String(d.each ?? 'tick'), clock: String(d.clock ?? 'time'), target: String(d.on ?? 'self'),
  };
}

function compileThing(t: ThingData, key: string, units: Units, strength: number, around: Around): Thing {
  const rules = (t.rules ?? []).map((r, i) => compileRule(r, i, `${key}.${i}`, units, strength, {}, -1, around));
  for (const r of rules) for (const p of r.parts) p.sets = false; // a blast comes once
  return {
    key, speed: num(t.speed, units), up: num(t.up, units), inherits: num(t.inherits, units), aim: dir(t.aim ?? 'view', units), from: num(t.from, units, 0.85), prestep: num(t.prestep, units),
    gravity: plain(t.gravity, units, 0), engine: plain(t.engine, units, 0), engineAfter: plain(t.engineAfter, units, 0), topSpeed: plain(t.topSpeed ?? 'none', units, 0), bounce: plain(t.bounce, units, 0), friction: plain(t.friction, units, 0), arm: plain(t.arm, units, 0), fuse: num(t.fuse ?? 'none', units),
    goesOff: new Set(t.goesOff ?? ['contact']), sticks: t.sticks ?? false, most: t.most ?? 20, tooMany: t.tooMany ?? 'oldest vanishes',
    reach: t.reach === undefined ? rules.find((r) => r.form === 'blast')?.n.reach ?? constant(3) : num(t.reach, units), hold: false, rules, half: plain(t.size, units, 0.1) / 2, look: t.look ?? 'ball',
  };
}

/** Each value is read with the units of the block it came from (unitsOf); two games may use the same unit name for different lengths. */
function compileControls(d: ControlsData, unitsOf: Record<string, Units>): Omit<Controls, 'times'> {
  const v = (name: keyof ControlsData, fallback: number): Num => num(d[name] as Value | undefined, unitsOf[name], fallback);
  const walk = (name: 'back' | 'side'): Num => v(d[name] === undefined ? 'forward' : name, 6.25);
  return {
    forward: v('forward', 6.25), back: walk('back'), side: walk('side'), up: v('up', 0), combine: d.combine ?? 'normalised', plane: d.plane ?? 'flat',
    opposite: d.opposite ?? 'cancel', upCounts: d.upCounts ?? false, diagonal: v('diagonal', 1), keepUp: v('keepUp', 0), shortest: v('shortest', 0), longest: v('longest', Infinity), against: v('against', 1),
    snap: d.snap ?? 0, faces: d.faces ?? 'view', turnRate: v('turnRate', 0), allowed: d.allowed ? d.allowed.reduce((m, k) => m | (1 << KEYS.indexOf(k as 'jump')), 0) : (1 << KEYS.length) - 1,
  };
}

/** Fixed directions in the rules of a world piece turn with the piece, so that one booster works in any direction. */
function turned<T>(x: T, yaw: number): T {
  if (yaw === 0 || typeof x !== 'object' || x === null) return x;
  if (Array.isArray(x)) return x.map((y) => turned(y as unknown, yaw)) as T;
  const v = (x as { vec?: [number, number, number] }).vec;
  if (v) return { ...x, vec: [v[0] * cos(yaw) + v[2] * sin(yaw), v[1], v[2] * cos(yaw) - v[0] * sin(yaw)] };
  return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, turned(y as unknown, yaw)])) as T;
}

/** How a mover's place depends on time. Its velocity is the change over the last tick, so standing on it adds up exactly. */
function motionOf(m: NonNullable<PieceData['motion']>, dt: number): Piece['motion'] {
  const by = vec(...(m.by ?? [0, 0, 0])), at = (time: number): Vec => {
    const phase = time / m.every + (m.phase ?? 0), f = phase - Math.floor(phase);
    if (m.circle) return vec(m.circle * (cos(2 * PI * f) - 1), 0, m.circle * sin(2 * PI * f));
    const x = m.shape === 'triangle' ? 1 - Math.abs(2 * f - 1) : m.shape === 'saw' ? f : m.shape === 'pulse' ? Math.max(0, 1 - Math.abs(f - 0.15) / 0.15) : (1 - cos(2 * PI * f)) / 2;
    return mul(by, x);
  };
  return (time) => { const now = at(time); return { offset: now, velocity: mul(sub(now, at(time - dt)), 1 / dt) }; };
}

const strengthOf = (b: StackBlock): number => b.strength ?? 1;
/** A clock rule may set the tick rate like the block itself does. It must be a plain number, because the rate cannot change during a run. */
export const fixedRate = (b: StackBlock): number | undefined => (strengthOf(b) > 0 ? b.rules.map((r) => (r.form === 'clock' && r.rate !== undefined && r.rate !== null ? plain(r.rate as Value, b.units ?? {}, 120) : undefined)).findLast((x) => x !== undefined) : undefined);

/**
 * Which rules of these blocks act when all of them are used together, and how strongly. A stack asks this in each run, and so does a mix when it
 * presses blocks into one (combine in ./own.ts), so that both move alike.
 */
export function together(blocks: StackBlock[]): { near: Near[]; acting: { r: RuleData; n: number; f: number; gives: boolean }[][]; relieving: Set<RuleData> } {
  const near = blocks.map((b): Near => ({ rules: [...b.rules, ...thrown(b)], counts: countsOf(b) }));
  // Two jumps cannot share one take-off, and the first one to act takes it. So the ordinary jump goes altogether as soon as a block brings its own.
  // The same goes for rules that are only on or off, if the block brings its own for the same action or stored number: turned down to a thousandth they would still act fully next to it.
  const kind = (r: RuleData): string => [r.form, r.set === undefined, ...['name', 'what'].map((x) => r[x] ?? FORMS[r.form].sliders[x]?.neutral)].join('\n'); // a neutral value that is written out makes no other kind
  const fully = (r: RuleData, i: number): boolean => onOff(r) || keepsPace(r, near[i]!);
  /** The rules of another block that stand in for this ordinary one. */
  const standIns = (r: RuleData, i: number, tag: string) => (o: StackBlock, j: number): RuleData[] => (j === i || strengthOf(o) <= 0 || !((o.replaces?.[tag] ?? 1) < 1) || blocks[i]!.replaces?.[tag] !== undefined ? []
    : o.rules.filter((x) => (jumps(r) && jumps(x)) || (fully(r, i) && fully(x, j) && kind(r) === kind(x))));
  // Only an ordinary number that is set gives way later, when the other block has stored one itself: until then the ordinary rules that read it would find a 0.
  const relieving = new Set<RuleData>();
  /** The rules of a block that act at all, with their strengths; "gives" are those that will have to give way. */
  const acting = blocks.map((b, i) => b.rules.flatMap((r, n) => {
    const tag = String(r.tag ?? r.form), others = blocks.map(standIns(r, i, tag)), gives = others.some((l) => l.length > 0);
    if (gives && (r.form !== 'memory' || r.set === undefined || r.then !== undefined)) return [];
    // Other blocks may turn a rule down by tag; the effect fades with their strength. Blocks that replace the same tag leave each other alone: both
    // stand in for the ordinary rule, and both act. Otherwise two tricks with their own air control would cancel each other.
    const f = blocks.reduce((x, o, j) => (j === i || !o.replaces || b.replaces?.[tag] !== undefined || others[j]!.length > 0 ? x : x * (1 + ((o.replaces[tag] ?? 1) - 1) * Math.min(1, strengthOf(o)))), strengthOf(b));
    if (f === 0) return [];
    for (const x of others.flat()) relieving.add(x);
    return [{ r, n, f, gives }];
  }));
  return { near, acting, relieving };
}

/** "like" is a program of the same level: its solids are used again, which saves most of the work. Do not run both side by side, moving solids are shared. */
export function compile(stack: Stack, level: LevelData, like?: Program): Program {
  longest = 0;
  const dt = 1 / (stack.blocks.reduce<number | undefined>((r, b) => fixedRate(b) ?? b.rate ?? r, stack.rate) ?? 120);
  const things: Thing[] = [], rules: Rule[] = [], sets: Rule[][] = [rules], zoned: number[] = [];
  const times: Num[] = [];
  let controls: ControlsData = { ...stack.controls }, body: BodyData = { ...stack.body };
  const unitsOf: Record<string, Units> = {}, blocks = stack.blocks;
  const { near, acting, relieving } = together(blocks), arounds = near.map((x): Around => ({ ...x, own: (names) => own(names) }));
  const on = blocks.filter((b) => strengthOf(b) > 0), own = ownSpeeds([...acting.flat().map((x) => x.r), ...on.flatMap(thrown), ...level.pieces.flatMap((d) => d.rules ?? [])], [controls, ...on.flatMap((b) => b.controls ?? [])]);
  blocks.forEach((b, i) => {
    const u = b.units ?? {}, k = strengthOf(b), names: Record<string, number> = {}, around = arounds[i]!;
    for (const [name, t] of Object.entries(b.things ?? {})) { names[name] = things.length; things.push(compileThing(t, `${i}.${name}`, u, k, around)); }
    for (const { r, n, f, gives } of acting[i]!) for (const x of perClock(r)) {
      const rule = compileRule(x, rules.length, `${i}.${n}`, u, f, names, -1, around);
      rules.push({ ...rule, relieves: relieving.has(r), test: gives ? (c) => c.b.mem[relieved(rule.s.name!)] === undefined && rule.test(c) : rule.test });
    }
    if (b.controls?.times !== undefined && k > 0) { const t = num(b.controls.times, u); times.push((c) => blended(1, t(c), k)); }
    if (b.controls && k > 0) { controls = { ...controls, ...b.controls }; for (const name of Object.keys(b.controls)) unitsOf[name] = u; }
    if (b.body && k > 0) body = { ...body, ...b.body };
  });
  const grid = like?.grid ?? new SolidGrid(), solids: Solid[] = like?.solids ?? [], pieces: Piece[] = like?.pieces ?? [];
  let movers = 0, loose = 0;
  level.pieces.forEach((d, i) => {
    const u = d.units ?? {}, moves = d.motion !== undefined, isLoose = d.loose !== undefined, isZone = d.zone ?? false, rad = PI / 180;
    if (isZone) zoned.push(i);
    if (isLoose) { loose++; const its = { ...ALONE, own: ownSpeeds(d.loose!.rules ?? []) }; sets.push((d.loose!.rules ?? []).map((r, j) => compileRule(r, j, `p${i}.${j}`, u, 1, {}, -1, its))); } // a loose thing has a memory of its own
    (d.rules ?? []).forEach((r, j) => { for (const x of perClock(r)) rules.push(compileRule(turned(x, (d.yaw ?? 0) * rad), rules.length, `p${i}.${j}`, u, 1, {}, i, { ...ALONE, own })); });
    if (like) return;
    const flow = d.flow ? mul(unit(vec(...turned({ vec: d.flow.dir }, ((d.yaw ?? 0) * PI) / 180).vec)), plain(d.flow.speed, u, 0)) : undefined;
    const shapes = shapesOf(isLoose ? { ...d, at: [0, (d.size?.[1] ?? 1) / 2, 0], yaw: 0 } : d);
    const brushes: Solid[] = shapes.map((s, j) => {
      const brush: Brush = makeBrush(isZone ? -1 - j : solids.length + j, s);
      return { ...brush, offset: ZERO, velocity: flow ?? ZERO, tags: d.tags ?? [], friction: d.friction ?? 1, piece: i, oneSided: d.oneSided ?? false };
    });
    if (!isZone) { solids.push(...brushes); for (const s of brushes) grid.add(s, moves || isLoose); }
    pieces.push({
      tags: d.tags ?? [], solids: isZone ? [] : brushes, zone: isZone ? brushes : [], exit: d.exit ? { at: vec(...d.exit.at), yaw: (d.exit.yaw ?? 0) * rad } : null,
      mover: moves ? movers++ : -1, loose: isLoose ? loose : -1, motion: moves ? motionOf(d.motion!, dt) : null, path: d.shape === 'rail' && d.path ? d.path.map((p) => vec(p[0] + d.at[0], p[1] + d.at[1], p[2] + d.at[2])) : null,
      look: { flow, yaw: (d.yaw ?? 0) * rad, pitch: (d.pitch ?? 0) * rad, exitPitch: (d.exit?.pitch ?? 0) * rad },
    });
  });
  return {
    dt, controls: { ...compileControls(controls, unitsOf), times }, sets: sets.map((r) => new RuleSet(r)), things, pieces, moving: pieces.filter((p) => p.mover >= 0 || p.loose >= 0 || p.look.flow !== undefined), zoned, solids, grid, signed: body.stores === 'drive', lock: body.lock === 'sideways',
    memory: Math.ceil(longest / dt), floorY: level.floor ?? -100, wind: level.wind ? vec(...level.wind) : ZERO,
  };
}

/** The first body of a compiled stack: sizes come from the body data and any block that changes it. */
export function bodyOf(stack: Stack): BodyData { return stack.blocks.reduce<BodyData>((b, x) => (x.body && (x.strength ?? 1) > 0 ? { ...b, ...x.body } : b), stack.body); }

function newBody(id: number, set: number, at: Vec, yaw: number, d: BodyData, rules: Rule[]): Body {
  const height = plain(d.height, {}, 1.8), half = plain(d.half, {}, 0.4);
  return {
    id, set, p: at, v: ZERO, carry: ZERO, p0: at, v0: ZERO, yaw, pitch: 0, yawBefore: yaw, face: yaw, drive: 0, tilt: 0, tiltRate: 0, half, height, full: height, mass: d.mass ?? 80,
    keys: 0, keysBefore: 0, wish: ZERO, standing: false, floorN: vec(0, 1, 0), floorSolid: -1, touchWall: false, touchCeiling: false, wallN: ZERO, hitN: vec(0, 1, 0), touched: -1, contacts: 0,
    impact: 0, lost: 0, moved: 0, stuck: false, depth: 0, stuckSince: 0, wayOut: ZERO, airSince: 0, groundSince: 0, highest: at.y, travelled: 0, mem: {}, seen: {}, action: null, also: {}, anchor: null, saved: null, held: -1,
    inside: [], ghostUntil: -1, ghostPiece: -1, giver: ZERO, giverAt: -1e5, blastFrom: ZERO, blastHit: ZERO, blastDistance: 0, blastSource: -1, payments: [], past: [],
    rules: rules.map((r) => ({ due: [], window: 0, windowEnd: -1e5, readyAt: 0, usesLeft: r.uses ?? Infinity, clock: 0, okAt: -1e5 })),
  };
}

export function newWorld(P: Program, stack: Stack, level: LevelData, seed = 1): World {
  const yaw = ((level.spawn.yaw ?? 0) * PI) / 180, player = newBody(0, 0, vec(...level.spawn.at), yaw, bodyOf(stack), P.sets[0]!.all);
  const bodies = [player];
  level.pieces.forEach((d, i) => {
    const j = P.pieces[i]!.loose;
    if (j > 0) bodies.push(newBody(j, j, vec(d.at[0], d.at[1] - (d.size?.[1] ?? 1) / 2, d.at[2]), 0, { half: (d.size?.[0] ?? 1) / 2, height: d.size?.[1] ?? 1, mass: d.loose!.mass }, P.sets[j]!.all));
  });
  return {
    tick: 0, time: 0, yourTime: 0, pieceTime: 0, pace: 1, random: seed | 0, bodies, projectiles: [], blasts: [], due: 0, movers: P.pieces.filter((p) => p.mover >= 0).map(() => ({ offset: ZERO, velocity: ZERO })),
    nextId: 1, bank: 0, ledger: {}, runaway: null, events: [], finished: -1,
  };
}
