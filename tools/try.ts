/**
 * Checks and performs rows from the command line.
 *   npx tsx tools/try.ts <file in data/tricks without .json> [id] [--trace] [--set rule.slider=value] [--read reading]
 * Prints, per block: format problems, the demo's result against what is expected, and the control's result.
 */
import { loadSome, root } from './data';
import { checkBlock } from '../src/rows/schema';
import { runControl, runDemo, picksOf, setUp, within } from '../src/hands/demo';
import { Performer } from '../src/hands/perform';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Block } from '../src/rows/schema';

const [file, ...rest] = process.argv.slice(2);
if (!file) throw new Error('Give the name of a file in data/tricks, without .json');
const id = rest.find((a) => !a.startsWith('--') && rest[rest.indexOf(a) - 1] !== '--set' && rest[rest.indexOf(a) - 1] !== '--read'), trace = rest.includes('--trace');
const reg = loadSome([file, ...others(file)]), blocks = (JSON.parse(readFileSync(join(root, 'data', 'tricks', `${file}.json`), 'utf8')) as Block[]).filter((b) => !id || b.id === id);
const edits = Object.fromEntries(rest.flatMap((a, i) => (rest[i - 1] === '--set' ? [[a.slice(0, a.indexOf('=')), ((v: string): unknown => { try { return JSON.parse(v); } catch { return v; } })(a.slice(a.indexOf('=') + 1))]] : [])));
let bad = 0;
/** Files that hold blocks which the demos of this file stand on. Only those are loaded, so that nobody trips over somebody else's unfinished file. */
function others(f: string): string[] {
  const read = (g: string): string => readFileSync(join(root, 'data', 'tricks', g), 'utf8'), files = readdirSync(join(root, 'data', 'tricks')).filter((g) => g.endsWith('.json') && g !== `${f}.json`);
  const text = read(`${f}.json`), own = new Set([...text.matchAll(/^ {0,3}"id": "([^"]+)"|\{ ?"id": "([^"]+)"/gm)].map((m) => m[1] ?? m[2]));
  const wanted = [...new Set([...text.matchAll(/"on": "([^"]+)"|"with": \[([^\]]*)\]/g)].flatMap((m) => m[1] ? [m[1]] : [...m[2]!.matchAll(/"([^"]+)"/g)].map((q) => q[1]!)))].filter((x) => !own.has(x));
  return files.filter((g) => { const t = read(g); return wanted.some((x) => t.includes(`"id": "${x}"`)); }).map((g) => g.replace('.json', ''));
}
for (const b0 of blocks) {
  const read = rest[rest.indexOf('--read') + 1], b: Block = Object.keys(edits).length ? reg.resolve({ id: b0.id, strength: 1, edits }) : b0;
  if (rest.includes('--read') && b.demo) b.demo = { ...b.demo, read };
  const problems = checkBlock(b);
  let line = problems.length ? `PROBLEMS ${problems.join('; ')}` : '';
  if (!problems.length && b.demo) try {
    const { value, world } = runDemo(reg, b), c = runControl(reg, b), ok = !b.demo.expect || within(value, b.demo.expect), okC = c === null || within(c, b.demo.control!.expect);
    line = `${ok ? 'ok ' : 'OFF'} demo ${value.toFixed(3)} ${JSON.stringify(b.demo.expect ?? '')}  |  ${c === null ? 'no control' : `${okC ? 'ok ' : 'OFF'} control ${c.toFixed(3)} ${JSON.stringify(b.demo.control!.expect)}`}${world.runaway ? `  RUNAWAY by ${world.runaway}` : ''}`;
    if (!ok || !okC) bad++;
  } catch (e) { line = `ERROR ${(e as Error).message}`; bad++; }
  else if (problems.length) bad++; else line = 'well formed, no demo';
  console.log(`${b.id.padEnd(34)} ${line}`);
  if (trace && b.demo) {
    const { P, w, demo } = setUp(reg, b, picksOf(b)), h = new Performer(demo.hands, b.units), n = Math.round(demo.seconds / P.dt), every = Math.max(1, Math.floor(n / 60));
    for (let i = 0; i < n; i++) { h.run(P, w); const q = w.bodies[0]!; if (i % every === 0 || i < 3) console.log(`  ${w.time.toFixed(3)}s p ${q.p.x.toFixed(2)} ${q.p.y.toFixed(2)} ${q.p.z.toFixed(2)}  v ${q.v.x.toFixed(2)} ${q.v.y.toFixed(2)} ${q.v.z.toFixed(2)}  drive ${q.drive.toFixed(2)} ${q.standing ? 'standing' : 'air'}${q.stuck ? ' stuck' : ''} ${q.action?.name ?? ''} ${JSON.stringify(Object.fromEntries(Object.entries(q.mem).filter(([k]) => !k.startsWith('#')).map(([k, v]) => [k, +v.toFixed(3)])))} ${w.events.map((e) => e.name).filter((e) => !e.includes('#')).join(' ')}`); }
  }
}
console.log(bad ? `${bad} of ${blocks.length} need work` : `all ${blocks.length} fine`);
process.exitCode = bad ? 1 : 0;
