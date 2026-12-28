/** Review check: what happens when two copies of a block, or two blocks that both replace "air", are stacked. Run: npx tsx reports/reviews/2026-12-24-scripts/stacking.ts */
import { loadSome } from '../../../tools/data';
import { runDemo } from '../../../src/hands/demo';
import type { Block } from '../../../src/rows/schema';
const reg = loadSome(['base', 'essentials']);
const strafe = reg.block('air-strafe'), hop = reg.block('bhop');
const speed = (demoOf: Block, ids: string[]): string => runDemo(reg, demoOf, [{ id: demoOf.demo!.on!, strength: 1 }, ...ids.map((id) => ({ id, strength: 1 }))]).value.toFixed(3);
console.log('air room, hands of air-strafe, flat speed after 2 s from 8 m/s');
console.log('  base only              ', speed(strafe, []));
console.log('  air-strafe             ', speed(strafe, ['air-strafe']));
console.log('  air-strafe + itself    ', speed(strafe, ['air-strafe', 'air-strafe']));
console.log('  air-strafe + bhop      ', speed(strafe, ['air-strafe', 'bhop']));
console.log('flat room, hands of bhop, flat speed after 8 s from 7 m/s');
console.log('  base only              ', speed(hop, []));
console.log('  bhop                   ', speed(hop, ['bhop']));
console.log('  bhop + itself          ', speed(hop, ['bhop', 'bhop']));
console.log('  bhop + air-strafe      ', speed(hop, ['bhop', 'air-strafe']));
// One generic row that names no cause: "press a key, get 5 m/s more". Does it meet the wording "fits" of experiment 1?
const generic: Block = { ...strafe, id: 'generic', replaces: {}, exclusive: undefined, rules: [{ form: 'kick', when: 'press:use', axis: 'travel', keep: 1, add: 5, uses: 1 } as never],
  demo: { on: 'base', room: 'flat', start: { speed: 6 }, seconds: 1, hands: { steps: [{ hold: ['forward'], for: 0.1 }, { hold: ['forward', 'use'] }] } as never, take: 'most' } };
const off: Block = { ...generic, rules: [] };
console.log('generic one-kick row: with', runDemo(reg, generic).value.toFixed(2), ' without', runDemo(reg, off).value.toFixed(2));
