/** Home-made blocks: start from an empty form, change the list of rules, or press a whole stack into one block. */
import { FORMS, type FormId } from '../forms/vocabulary';
import { fade, renameUnits } from './morph';
import type { Registry, Chosen } from './registry';
import type { Block, ControlsData, RuleData } from './schema';

export const isOwn = (id: string): boolean => id.startsWith('my-');
/** A rule in which every slider is at its neutral value, so that it does nothing yet. */
export const emptyRule = (form: FormId, n = 1): RuleData => ({ form, tag: `my ${form}`, ...(form === 'memory' || form === 'action' ? { name: `my ${form} ${n}` } : {}), ...(form === 'kick' ? { when: 'press:jump', axis: 'up', add: 0 } : {}), ...(form === 'blast' || form === 'place' ? { when: 'press:fire' } : {}) });

export function freshId(reg: Registry, word: string): string {
  const base = `my-${word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'block'}`;
  let id = base;
  for (let n = 2; reg.has(id); n++) id = `${base}-${n}`;
  return id;
}
const shell = (id: string, name: string, plain: string): Block => ({ id, name, game: 'home-made', family: 'My blocks', badge: 'model', plain, sources: [], rules: [] });
export const fromForm = (reg: Registry, form: FormId): Block => ({ ...shell(freshId(reg, FORMS[form].title), `My ${FORMS[form].title.toLowerCase()}`, FORMS[form].plain), rules: [emptyRule(form)] });

/** A copy of a block as it is set right now, with its strength worked into the rules. */
export function copyOf(reg: Registry, c: Chosen, name: string): Block {
  const b = reg.resolve(c), out: Block = { ...structuredClone(b), ...shell(freshId(reg, name), name, b.plain), rules: b.rules.map((r) => (c.strength === 1 ? r : fade(r, c.strength))), sources: b.sources };
  for (const k of ['demo', 'cause', 'rivals', 'idea', 'typedIn', 'how', 'why', 'note', 'links', 'exclusive'] as const) delete out[k];
  return out;
}
/** Several chosen blocks as one. Units get new names per block, because "u" can mean something else in every game. */
export function combine(reg: Registry, list: Chosen[], name: string): Block {
  const out = shell(freshId(reg, name), name, `Made of: ${list.map((c) => reg.block(c.id).name).join(', ')}.`), controls: ControlsData = {};
  list.forEach((c, i) => {
    const b = renameUnits(copyOf(reg, c, name), 'q'.repeat(i + 1));
    for (const t of Object.keys(b.things ?? {})) if (out.things?.[t]) throw new Error(`Two of these blocks throw a thing called "${t}"`);
    out.rules.push(...b.rules); out.sources.push(...b.sources); Object.assign(controls, b.controls);
    out.units = { ...out.units, ...b.units }; out.things = { ...out.things, ...b.things }; out.replaces = { ...out.replaces, ...b.replaces };
    if (b.body) out.body = { ...out.body, ...b.body };
    if (b.rate) out.rate = b.rate;
  });
  if (Object.keys(controls).length) out.controls = controls;
  out.sources = [...new Set(out.sources)];
  return out;
}
