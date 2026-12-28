/** Home-made blocks: start from an empty form, change the list of rules, or press a whole stack into one block. */
import { FORMS, type FormId } from '../forms/vocabulary';
import { fixedRate, together } from './compile';
import { fade } from './morph';
import type { Registry, Chosen } from './registry';
import type { Block, ControlsData, RuleData } from './schema';
import { renameUnits } from './units';

export const isOwn = (id: string): boolean => id.startsWith('my-');
/** A rule in which every slider is at its neutral value, so that it does nothing yet. */
export const emptyRule = (form: FormId, n = 1): RuleData => ({ form, tag: `my ${form}`, ...(form === 'memory' || form === 'action' ? { name: `my ${form} ${n}` } : {}), ...(form === 'kick' ? { when: 'press:jump', axis: 'up', add: 0 } : {}), ...(form === 'blast' || form === 'place' ? { when: 'press:fire' } : {}) });

export function freshId(reg: Registry, word: string): string {
  const base = `my-${word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'block'}`;
  let id = base;
  for (let n = 2; reg.has(id); n++) id = `${base}-${n}`;
  return id;
}
/** Add a home-made block that comes from outside. It keeps its id only if no other block has it. Returns the id it has now. */
export function adopt(reg: Registry, b: Block): string {
  const id = isOwn(b.id) && !reg.has(b.id) ? b.id : freshId(reg, b.name);
  reg.add({ ...b, id });
  return id;
}
const shell = (id: string, name: string, plain: string): Block => ({ id, name, game: 'home-made', family: 'My blocks', badge: 'model', plain, sources: [], rules: [] });
export const fromForm = (reg: Registry, form: FormId): Block => ({ ...shell(freshId(reg, FORMS[form].title), `My ${FORMS[form].title.toLowerCase()}`, FORMS[form].plain), rules: [emptyRule(form)] });

/** Work a strength into everything that depends on it: rules, also those of thrown things, what is replaced, and the factor on the keys (as src/rows/compile.ts does it). */
function fadeAll(b: Block, k: number): void {
  b.rules = b.rules.map((r) => fade(r, k));
  for (const t of Object.values(b.things ?? {})) if (t.rules) t.rules = t.rules.map((r) => fade(r, k));
  if (b.replaces) b.replaces = Object.fromEntries(Object.entries(b.replaces).map(([tag, f]) => [tag, 1 + (f - 1) * Math.min(1, k)]));
  if (b.controls?.times !== undefined) { const t = `(${String(b.controls.times)})`; b.controls.times = k < 1 ? `1 + ${k} * (${t} - 1)` : `if(${t} < 1, ${t}^${k}, 1 + ${k} * (${t} - 1))`; }
}
/** A copy of a block as it is set right now, with its strength worked in. */
export function copyOf(reg: Registry, c: Chosen, name: string): Block {
  const b = reg.resolve(c), out: Block = { ...structuredClone(b), ...shell(freshId(reg, name), name, b.plain), rules: structuredClone(b.rules), sources: b.sources };
  if (c.strength !== 1) fadeAll(out, c.strength);
  for (const k of ['demo', 'cause', 'rivals', 'idea', 'typedIn', 'how', 'why', 'note', 'links', 'exclusive'] as const) delete out[k];
  return out;
}
/** A clock rule without its tick rate. That of a mix is a setting of the whole block. */
const unrated = (r: RuleData): RuleData => (r.form === 'clock' ? Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'rate')) as RuleData : r);
/**
 * Several chosen blocks as one that moves like the stack of them. Units get new names, because "u" can mean something else in every game. Two things of a
 * stack have no place in one block: an ordinary stored number does not give way later on, and a block outside that replaces the same tag leaves the whole mix alone.
 */
export function combine(reg: Registry, list: Chosen[], name: string): Block {
  const out = shell(freshId(reg, name), name, `Made of: ${list.map((c) => reg.block(c.id).name).join(', ')}.`), controls: ControlsData = {}, needs = new Set<string>();
  const parts = list.map((c) => copyOf(reg, c, name)), { acting } = together(parts);
  parts.forEach((part, i) => {
    // The other blocks may turn rules of this one down, or stand in for them.
    const b = renameUnits({ ...part, rules: acting[i]!.map(({ r, f }) => (f === 1 ? r : fade(r, f))) }, out.units), times = [controls.times, b.controls?.times].filter((x) => x !== undefined);
    for (const t of Object.keys(b.things ?? {})) if (out.things?.[t]) throw new Error(`Two of these blocks throw a thing called "${t}"`);
    // The last tick rate counts, also one from a clock rule that another block has switched off (see "dt" in ./compile.ts).
    out.rate = fixedRate(part) ?? part.rate ?? out.rate;
    out.rules.push(...b.rules.map(unrated)); out.sources.push(...b.sources); Object.assign(controls, b.controls);
    if (times.length === 2) controls.times = `(${times[0]!}) * (${times[1]!})`; // factors on the keys multiply
    out.units = { ...out.units, ...b.units }; out.things = { ...out.things, ...b.things };
    for (const [tag, f] of Object.entries(b.replaces ?? {})) out.replaces = { ...out.replaces, [tag]: (out.replaces?.[tag] ?? 1) * f };
    if (b.body) out.body = { ...out.body, ...b.body };
    b.needs?.forEach((id) => needs.add(id));
  });
  for (const c of list) needs.delete(c.id);
  if (needs.size) out.needs = [...needs];
  if (Object.keys(controls).length) out.controls = controls;
  if (out.rate === undefined) delete out.rate;
  out.sources = [...new Set(out.sources)];
  return out;
}
