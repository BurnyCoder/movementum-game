import { loadAll } from '../tools/data';
import { course } from './course';
import { compile, newWorld } from '../src/rows/compile';
import { random, randomPlan, keysUsed, score, type Task } from '../src/finder/bot';
const reg = loadAll(), level = reg.expand(course), stack = reg.stack(['base', 'back-hop', 'rocket-jump-tf2'].map((id) => ({ id, strength: 1 })));
let t0 = performance.now(); let P = compile(stack, level); for (let i = 0; i < 20; i++) P = compile(stack, level); console.log('compile ms', (performance.now() - t0) / 21, 'solids', P.solids.length);
t0 = performance.now(); for (let i = 0; i < 100; i++) compile(stack, level, P); console.log('compile again ms', (performance.now() - t0) / 100);
t0 = performance.now(); for (let i = 0; i < 100; i++) newWorld(P, stack, level); console.log('new world ms', (performance.now() - t0) / 100);
const t: Task = { P, stack, level, seconds: 5, speed: 5 }, keys = keysUsed(P, stack), d = random(1);
for (let r = 0; r < 4; r++) { t0 = performance.now(); let m = 0; for (let i = 0; i < 100; i++) m = Math.max(m, score(t, randomPlan(d, keys)).held); console.log('ms per run', (performance.now() - t0) / 100, m); }
