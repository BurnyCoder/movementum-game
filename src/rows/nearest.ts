/** The live label: which known trick is closest to the sliders as they are now, and what still differs. */
import { differences, distance, pairRules } from './pairs';
import { asPlain, show, unitOf } from './sliders';
import { FORMS } from '../forms/vocabulary';
import type { Block, Units } from './schema';

export interface Near { block: Block; distance: number; text: string }
/** About one whole rule of difference. Beyond that, "near" would say nothing. */
const FAR = 4;
/** The name of a slider in words, from its place in the row: "2.parts.1.stopBelow" is "stop below". */
export const wordsOf = (path: string): string => path.split('.').filter((x, i, all) => i === all.length - 1 || !/^(\d+|parts|things|rules)$/.test(x)).join(' ').replace(/([A-Z])/g, ' $1').toLowerCase();
function told(form: keyof typeof FORMS, key: string, v: unknown, units: Units | undefined): string {
  const p = asPlain(v, units), s = FORMS[form].sliders[key];
  if (p) return `${show(p.x)} ${s ? unitOf(s, p) : p.unit}`.trim();
  if (typeof v === 'object' && v !== null && 'blend' in v) return (v as { blend: [unknown, unknown][] }).blend.map(([d, w]) => `${typeof w === 'number' ? Math.round(w * 100) : String(w)}% ${told(form, key, d, units)}`).join(' and ');
  if (typeof v === 'object' && v !== null && 'rotate' in v) return `${String((v as { rotate: unknown }).rotate).replace(' deg', '°')} from ${String((v as unknown as { of: unknown }).of)}`;
  return typeof v === 'string' ? v : v === undefined ? 'unset' : JSON.stringify(v);
}
/** Search all blocks that share at least one form, or have no rules at all, such as run styles. now may be an edited, morphed or home-made block. */
export function nearest(blocks: Block[], now: Block): Near | null {
  const forms = new Set(now.rules.map((r) => r.form));
  let best: Block | null = null, least = Infinity;
  for (const b of blocks) {
    if (Math.abs(b.rules.length - now.rules.length) * 4 >= least || (now.rules.length > 0 && !b.rules.some((r) => forms.has(r.form)))) continue;
    const d = distance(now, b);
    if (d < least) { least = d; best = b; }
  }
  if (!best) return null;
  if (least < 1e-6) return { block: best, distance: 0, text: `${best.name} (${best.game})` };
  const list = pairRules(now, best).flatMap((p) => p.a === null ? [{ size: 2, text: `without its ${FORMS[best!.rules[p.b!]!.form].title.toLowerCase()}` }] : p.b === null ? [{ size: 2, text: `plus a ${FORMS[now.rules[p.a]!.form].title.toLowerCase()}` }]
    : differences(now.rules[p.a]!, best!.rules[p.b]!, now.units, best!.units).map((d) => ({ size: d.size, text: `${wordsOf(d.key)} ${told(now.rules[p.a!]!.form, d.key, d.a, now.units)} instead of ${told(best!.rules[p.b!]!.form, d.key, d.b, best!.units)}` })));
  list.sort((x, y) => y.size - x.size);
  if (list.length === 0) list.push({ size: 1, text: 'other controls, body or thrown things' });
  if (least > FAR) return { block: best, distance: least, text: `Unlike any known trick. Closest: ${best.name} (${best.game})` };
  return { block: best, distance: least, text: `near ${best.name} (${best.game}): ${list.slice(0, 2).map((x) => x.text).join(', ')}${list.length > 2 ? `, and ${list.length - 2} more` : ''}` };
}
