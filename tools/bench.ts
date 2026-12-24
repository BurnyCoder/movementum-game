/** Measures how long one five-second run of the simulation takes: npx tsx tools/bench.ts. Reports the fastest of many, which other programs disturb least. */
import { loadSome } from './data';
import { random, randomPlan, keysUsed, score, task } from '../src/finder/bot';

const reg = loadSome([]), posts = Array.from({ length: 60 }, (_, i) => ({ at: [i % 2 ? 8 : -8, 2, -i * 12] as [number, number, number], size: [2, 4, 2] as [number, number, number] }));
const level = reg.expand({ id: 'bench', name: 'bench', spawn: { at: [0, 0.001, 0] }, pieces: [{ at: [0, -5, 0], size: [4000, 10, 4000] }, ...posts] });
const t = task(reg.stack(['base', 'back-hop', 'rocket-jump-tf2'].map((id) => ({ id, strength: 1 }))), level), keys = keysUsed(t.P, t.stack), times: number[] = [];
let sum = 0;
for (let round = 0; round < 12; round++) { const d = random(5), t0 = performance.now(); for (let i = 0; i < 40; i++) sum += score(t, randomPlan(d, keys)).held; times.push((performance.now() - t0) / 40); }
console.log(`fastest ${Math.min(...times).toFixed(2)} ms per run, checksum ${sum}`);
