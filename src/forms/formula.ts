/**
 * The small formula language of slider values, for example "0.2 * [flat speed] + 40 u/s".
 * - Numbers may carry units: 250 u/s, 80 ms, 90 deg, 600 km/h, 4 w/t (w and t are the game's own length and tick, set per row).
 * - Square brackets read the world: [flat speed], [mem:charge], [since:land], and facts as 1 or 0: [key:jump].
 * - Functions: min max abs exp pow sqrt sin cos asin acos atan round floor sign clamp div(a, b, ifZero) if(test, a, b)
 *   curve(x, x1, y1, x2, y2, ...) past(reading, ago) mean/low/high(reading, span)
 * Formulas are parsed once into functions; nothing is evaluated as program text, so shared stacks cannot run code.
 */
import { acos, asin, atan2, cos, exp, pow, sin, PI } from '../sim/dmath';

/** 1 u = 2.5 cm, so a 72 u hull is 1.8 m tall. */
export const UNITS: Record<string, number> = {
  m: 1, cm: 0.01, km: 1000, u: 0.025, s: 1, ms: 0.001, h: 3600, deg: PI / 180, rad: 1, kg: 1, mph: 0.44704, kmh: 1 / 3.6,
};
/** "fixed" marks one that is always the same. */
export interface Fn<C> { (c: C): number; fixed?: true }
export interface Reader<C> {
  reading(name: string): Fn<C>;
  /** Value of a reading some seconds ago, or its mean, low or high over a span. */
  history(name: string, how: 'past' | 'mean' | 'low' | 'high', span: Fn<C>): Fn<C>;
}

type Token = { kind: 'num' | 'read' | 'word' | 'op' | 'end'; text: string };
const TOKEN = /\s*(?:(\d*\.?\d+(?:e[+-]?\d+)?)|\[([^\]]+)\]|([a-zA-Z]+)|(<=|>=|!=|[-+*/^(),<>=%]))/y;

function tokens(src: string): Token[] {
  const out: Token[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < src.length) {
    if (/^\s*$/.test(src.slice(TOKEN.lastIndex))) break;
    const at = TOKEN.lastIndex, m = TOKEN.exec(src);
    if (!m) throw new Error(`Cannot read "${src.slice(at)}" in formula "${src}"`);
    out.push(m[1] !== undefined ? { kind: 'num', text: m[1] } : m[2] !== undefined ? { kind: 'read', text: m[2].trim() }
      : m[3] !== undefined ? { kind: 'word', text: m[3] } : { kind: 'op', text: m[4]! });
  }
  out.push({ kind: 'end', text: '' });
  return out;
}

/** Two numbers this close count as equal: thirty steps of 1/60 s are half a second, although their rounded sum is a hair off. */
const SAME = 1e-9;
const COMPARE: Record<string, (a: number, b: number) => boolean> = {
  '<': (a, b) => a < b - SAME, '>': (a, b) => a > b + SAME, '<=': (a, b) => a <= b + SAME, '>=': (a, b) => a >= b - SAME,
  '=': (a, b) => a === b || Math.abs(a - b) <= SAME, '!=': (a, b) => a !== b && !(Math.abs(a - b) <= SAME),
};
const ONE: Record<string, (x: number) => number> = {
  abs: Math.abs, exp, sqrt: (x) => Math.sqrt(Math.max(0, x)), sin, cos, round: Math.round, atan: (x) => atan2(x, 1),
  asin: (x) => asin(Math.max(-1, Math.min(1, x))), acos: (x) => acos(Math.max(-1, Math.min(1, x))), floor: Math.floor, sign: Math.sign,
};

/** Straight lines between the given points, flat beyond both ends. */
export function curve(x: number, pts: number[]): number {
  if (x <= pts[0]!) return pts[1]!;
  for (let i = 2; i < pts.length; i += 2) {
    const x1 = pts[i]!, x0 = pts[i - 2]!;
    if (x <= x1) return pts[i - 1]! + ((x - x0) / (x1 - x0)) * (pts[i + 1]! - pts[i - 1]!);
  }
  return pts[pts.length - 1]!;
}

/** Parse a formula. A comparison gives 1 or 0. */
export function parse<C>(src: string, read: Reader<C>, local: Record<string, number> = {}): Fn<C> {
  const ts = tokens(src);
  let i = 0;
  const units = { ...UNITS, ...local };
  const fail = (why: string): never => { throw new Error(`${why} in formula "${src}"`); };
  const isOp = (t: string): boolean => ts[i]!.kind === 'op' && ts[i]!.text === t;
  const need = (t: string): void => { if (!isOp(t)) fail(`Expected "${t}"`); i++; };
  const unitAt = (k: number): number | null => {
    const t = ts[k]!;
    if (t.kind !== 'word' || (ts[k + 1]!.kind === 'op' && ts[k + 1]!.text === '(')) return null;
    return units[t.text] ?? null;
  };
  /** Reads a unit such as u, w/t or m/s2 starting at i; returns its size in SI. */
  const unit = (): number => {
    let size = 1;
    const one = (): number => {
      const u = unitAt(i)!; i++;
      const e = ts[i]!;
      if (e.kind === 'num' && /^\d$/.test(e.text)) { i++; return pow(u, Number(e.text)); }
      return u;
    };
    size *= one();
    while (isOp('/') && unitAt(i + 1) !== null) { i++; size /= one(); }
    return size;
  };

  const primary = (): Fn<C> => {
    const t = ts[i]!;
    if (t.kind === 'num') {
      i++;
      let x = Number(t.text);
      if (isOp('%')) { i++; x /= 100; }
      else if (unitAt(i) !== null) x *= unit();
      return () => x;
    }
    if (t.kind === 'read') { i++; return read.reading(t.text); }
    if (t.kind === 'word') {
      if (unitAt(i) !== null) { const x = unit(); return () => x; }
      i++;
      if (t.text === 'none') return () => Infinity;
      need('(');
      if (['past', 'mean', 'low', 'high'].includes(t.text)) {
        const r = ts[i]!; if (r.kind !== 'read') fail(`${t.text}() needs a [reading]`);
        i++; need(',');
        const from = i, span = sum(), plain = ts.slice(from, i).every((x) => x.kind !== 'read'); need(')');
        if (plain) span.fixed = true;
        return read.history(r.text, t.text as 'past', span);
      }
      const args: Fn<C>[] = [compare()];
      while (isOp(',')) { i++; args.push(compare()); }
      need(')');
      return call(t.text, args);
    }
    if (isOp('(')) { i++; const x = compare(); need(')'); return x; }
    return fail(`Unexpected "${t.text || 'end'}"`);
  };
  const call = (name: string, a: Fn<C>[]): Fn<C> => {
    const [p, q, r] = a as [Fn<C>, Fn<C>, Fn<C>];
    const want = (n: number): void => { if (a.length !== n) fail(`${name}() takes ${n} values`); };
    if (ONE[name]) { want(1); const f = ONE[name]!; return (c) => f(p(c)); }
    switch (name) {
      case 'min': return (c) => Math.min(...a.map((f) => f(c)));
      case 'max': return (c) => Math.max(...a.map((f) => f(c)));
      case 'pow': want(2); return (c) => pow(p(c), q(c));
      case 'clamp': want(3); return (c) => Math.min(r(c), Math.max(q(c), p(c)));
      case 'div': want(3); return (c) => { const d = q(c); return d === 0 ? r(c) : p(c) / d; };
      case 'if': want(3); return (c) => (p(c) !== 0 ? q(c) : r(c));
      case 'curve': if (a.length < 5 || a.length % 2 === 0) fail('curve() takes x and at least two points'); return (c) => curve(p(c), a.slice(1).map((f) => f(c)));
      default: return fail(`Unknown function "${name}"`);
    }
  };
  const power = (): Fn<C> => { const a = primary(); if (!isOp('^')) return a; i++; const b = signed(); return (c) => pow(a(c), b(c)); };
  const signed = (): Fn<C> => { if (isOp('-')) { i++; const a = signed(); return (c) => -a(c); } if (isOp('+')) i++; return power(); };
  const product = (): Fn<C> => {
    let a = signed();
    while (isOp('*') || isOp('/')) { const div = isOp('/'); i++; const l = a, b = signed(); a = div ? (c) => l(c) / b(c) : (c) => l(c) * b(c); }
    return a;
  };
  const sum = (): Fn<C> => {
    let a = product();
    while (isOp('+') || isOp('-')) { const neg = isOp('-'); i++; const l = a, b = product(); a = neg ? (c) => l(c) - b(c) : (c) => l(c) + b(c); }
    return a;
  };
  const compare = (): Fn<C> => {
    const a = sum(), t = ts[i]!;
    if (t.kind !== 'op' || !COMPARE[t.text]) return a;
    i++; const b = sum(), f = COMPARE[t.text]!;
    return (c) => (f(a(c), b(c)) ? 1 : 0);
  };
  const out = compare();
  if (ts[i]!.kind !== 'end') fail(`Unexpected "${ts[i]!.text}"`);
  return out;
}

/** Every amount is limited to this, so that a formula can never put NaN or infinity into the world. */
export const AMOUNT_LIMIT = 1e6;
export const tame = (x: number): number => (x > -AMOUNT_LIMIT && x < AMOUNT_LIMIT ? x : x >= AMOUNT_LIMIT ? AMOUNT_LIMIT : x <= -AMOUNT_LIMIT ? -AMOUNT_LIMIT : 0);
