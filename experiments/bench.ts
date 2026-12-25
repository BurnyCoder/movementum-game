/** How many runs per second does this machine manage? Fills all cores for half a minute with one stack on the course: npm run experiment -- bench */
import { availableParallelism } from 'node:os';
import { log, runJobs, type Job } from './pool';

export async function bench(): Promise<void> {
  const cores = Math.max(1, Number(process.env.WORKERS ?? availableParallelism() - 2)), runs = 1500, t0 = performance.now();
  await runJobs(`build/bench/${Date.now()}/runs.jsonl`, Array.from({ length: cores }, (_, i) => ({ kind: 'course', key: `bench|${i}`, stack: [['back-hop', 1], ['rocket-jump-tf2', 1]], seed: i, runs }) as Job));
  log(`${cores} workers: ${Math.round((cores * runs) / ((performance.now() - t0) / 1000))} runs per second`);
}
