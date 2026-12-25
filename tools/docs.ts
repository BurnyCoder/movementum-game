/**
 * Writes the two reference pages that can be derived from the code and the data, so that they never go out of date:
 *   docs/forms.md      every form, slider, reading, direction, event and fact, with the tricks that use a form most
 *   docs/catalogue.md  every trick with its game, badge, forms, cause and sources
 * Run: npm run docs. A test compares the stored pages with what this file would write.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AXES, CARD, EVENTS, FACTS, FORMS, KEYS, READINGS, SLOTS, type Slider } from '../src/forms/vocabulary';
import type { Registry } from '../src/rows/registry';
import type { Block } from '../src/rows/schema';
import { loadAll, root } from './data';

const UNIT: Record<string, string> = { speed: 'm/s', accel: 'm/s²', length: 'm', time: 's', rate: 'per s', angle: 'rad', spin: 'rad/s', factor: '×', count: '', drag: 'per m', any: '' };
const cell = (s: string): string => s.replaceAll('|', '\\|').replaceAll('\n', ' ');
const table = (head: string[], rows: string[][]): string => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n');
const sliders = (s: Record<string, Slider>): string => table(['Slider', 'Takes', 'Does nothing at', 'Meaning'], Object.entries(s).map(([k, x]) => [`\`${k}\``, x.kind === 'number' ? `number${UNIT[x.dim!] ? `, ${UNIT[x.dim!]}` : ''}` : x.kind === 'choice' ? x.choices!.map((c) => `\`${c}\``).join(', ') : x.kind, x.neutral === null ? 'left out' : `\`${String(x.neutral)}\``, x.help]));
const words = (x: Record<string, string | { help: string }>): string => table(['Word', 'Meaning'], Object.entries(x).map(([k, v]) => [`\`${k}\``, typeof v === 'string' ? v : v.help]));
/** Rules of a block and of the things it throws. */
const rulesOf = (b: Block): Block['rules'] => [...b.rules, ...Object.values(b.things ?? {}).flatMap((t) => t.rules ?? [])];

export function formsPage(reg: Registry): string {
  const users = (form: string): Block[] => reg.data.blocks.filter((b) => rulesOf(b).some((r) => r.form === form));
  return `# The twelve forms and all their sliders

This page is written by \`npm run docs\` from [src/forms/vocabulary.ts](../src/forms/vocabulary.ts). How to write a trick with them: [writing-rows.md](writing-rows.md). What was added since the first version: [forms-changelog.md](forms-changelog.md).

A slider that is left out does nothing. Numbers may be formulas such as \`"min([wish speed], 30 u/s)"\`.

## Settings that every rule has

${sliders(CARD)}

Moments inside one tick, in order: ${SLOTS.map((s) => `\`${s}\``).join(', ')}.

${Object.entries(FORMS).map(([id, f]) => `## ${f.title} (\`${id}\`)\n\n${f.plain} Used by ${users(id).length} of ${reg.data.blocks.length} blocks.\n\nFormula: ${f.formula}\n\n${sliders(f.sliders)}`).join('\n\n')}

## Readings

A slider can read any of these with square brackets, for example \`[flat speed]\`.

${words(READINGS)}

## Directions

${words(AXES)}

## Events

${words(EVENTS)}

## Conditions

${words(FACTS)}

## Keys

${KEYS.map((k) => `\`${k}\``).join(', ')}
`;
}

export function cataloguePage(reg: Registry): string {
  const blocks = reg.data.blocks, count = (f: (b: Block) => unknown): number => blocks.filter(f).length, families = [...new Set(blocks.map((b) => b.family))].sort();
  const link = (s: string, i: number): string => `[${i + 1}](${s})`;
  return `# All ${blocks.length} blocks

This page is written by \`npm run docs\` from [data/tricks](../data/tricks). A block is a trick, a ruleset for walking or driving, or a game's own variant of a trick.

**Badges:** *source code*: the numbers were read in published code or a decompilation (${count((b) => b.badge === 'source code')} blocks). *documented*: they come from guides or measurements (${count((b) => b.badge === 'documented')}). *model*: the cause or the numbers are our guess (${count((b) => b.badge === 'model')}, of which ${count((b) => b.badge === 'model' && b.idea)} are ideas of this project).

**Cause:** our answer to the question why the trick gains speed, height or a way through a wall. Whether it is right is tested in experiment 2 of the [preregistration](../reports/preregistration.md).

${families.map((f) => `## ${f}\n\n${table(['Block', 'Game', 'What happens', 'Badge', 'Forms', 'Cause', 'Sources'], blocks.filter((b) => b.family === f).map((b) => [b.name, b.idea ? 'own idea' : b.game, b.plain, b.badge, [...new Set(rulesOf(b).map((r) => r.form))].join(', '), b.cause ?? '', (b.sources ?? []).map(link).join(' ')]))}`).join('\n\n')}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const reg = loadAll();
  writeFileSync(join(root, 'docs', 'forms.md'), formsPage(reg));
  writeFileSync(join(root, 'docs', 'catalogue.md'), cataloguePage(reg));
}
