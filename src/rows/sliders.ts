/** Helpers for showing and changing row values: which sliders matter, how a value reads in a unit, and where other games sit on the same slider. */
import { FORMS, type Dimension, type Slider } from '../forms/vocabulary';
import { UNITS } from '../forms/formula';
import type { Registry } from './registry';
import type { Block, RuleData, Units } from './schema';

/** A number with an optional unit, such as 4, "30 u/s" or the product "1.1 * 250 u/s", can be dragged. Anything else is a formula. */
export interface PlainValue { x: number; unit: string; size: number }
export function asPlain(v: unknown, local: Units = {}): PlainValue | null {
  if (typeof v === 'number') return { x: v, unit: '', size: 1 };
  // 1e3 is a number, as in src/forms/formula.ts, even if there is a unit called "e".
  const m = typeof v === 'string' ? /^\s*(-?\d*\.?\d+(?:e[+-]?\d+|(?!e[+-]?\d))(?:\s*\*\s*\d*\.?\d+(?:e[+-]?\d+|(?!e[+-]?\d)))*)\s*([a-zA-Z]+\d?(?:\/[a-zA-Z]+\d?)*|%)?\s*$/.exec(v) : null;
  if (!m) return null;
  const unit = m[2] ?? '', size = unitSize(unit, local);
  return size === null ? null : { x: m[1]!.split('*').reduce((x, part) => x * Number(part), 1), unit, size };
}
export function unitSize(unit: string, local: Units = {}): number | null {
  if (unit === '') return 1;
  if (unit === '%') return 0.01;
  let size = 1;
  for (const [i, part] of unit.split('/').entries()) {
    const m = /^([a-zA-Z]+)(\d)?$/.exec(part), base = m ? { ...UNITS, ...local }[m[1]!] : undefined;
    if (base === undefined) return null;
    const p = base ** Number(m![2] ?? 1);
    size = i === 0 ? p : size / p;
  }
  return size;
}
const DIMENSION_UNIT: Record<Dimension, string> = { speed: 'm/s', accel: 'm/s²', length: 'm', time: 's', rate: 'per s', angle: 'rad', spin: 'rad/s', factor: '×', count: '', drag: 'per m', any: '' };
export const unitOf = (s: Slider, p: PlainValue): string => p.unit || (s.dim ? DIMENSION_UNIT[s.dim] : '');

/** Range for dragging: the slider's own range in the value's unit, widened so that the current value sits inside. */
export function rangeOf(s: Slider, p: PlainValue): [number, number] {
  const [lo, hi] = s.range ?? [0, 10], a = lo / p.size, b = hi / p.size, near = Math.max(Math.abs(p.x) * 4, (b - a) / 200);
  return [Math.min(p.x, Math.max(a, a < 0 ? -near : a)), Math.max(p.x, Math.min(b, near))];
}

export interface Mark { x: number; label: string; block: string }
/** Where other tricks and games sit on this slider: same form, same tag, plain values only. */
export function marks(reg: Registry, form: RuleData['form'], tag: unknown, name: string): Mark[] {
  const out: Mark[] = [];
  for (const b of reg.data.blocks) for (const r of b.rules) if (r.form === form && (r.tag ?? r.form) === (tag ?? form)) {
    const p = asPlain(r[name], b.units);
    if (p && !out.some((m) => Math.abs(m.x - p.x * p.size) < 1e-9)) out.push({ x: p.x * p.size, label: `${b.game}: ${b.name}`, block: b.id });
  }
  return out;
}
/** Every other block that uses this form with the same tag. */
export const family = (reg: Registry, b: Block, r: RuleData): Block[] => reg.data.blocks.filter((o) => o.id !== b.id && o.rules.some((q) => q.form === r.form && (q.tag ?? q.form) === (r.tag ?? r.form)));

/** The sliders of a rule that differ from neutral, then the important ones that are still neutral. */
export function shown(r: RuleData, all: boolean): [string, Slider][] {
  const entries = Object.entries(FORMS[r.form].sliders);
  return all ? entries : entries.filter(([k]) => r[k] !== undefined);
}
export const show = (x: number): string => (Math.abs(x) >= 1000 ? x.toFixed(0) : Math.abs(x) >= 100 ? x.toFixed(1) : x.toFixed(Math.abs(x) < 1 ? 3 : 2)).replace(/\.?0+$/, '') || '0';
