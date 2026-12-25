/**
 * Runs the experiments of reports/preregistration.md. Build and start with
 *   npm run experiment -- <cause | eligible | pairs | map | pilot | bench | sheets | compare | public | frame | draw | sample | attempt>
 * Results go to results/, one folder per experiment. Trial runs before the forms are frozen go to results/pilot and use other blocks.
 */
import { isMainThread } from 'node:worker_threads';
import { loadAll } from '../tools/data';
import { causeExperiment, causeWork } from './cause';
import { mapExperiment, mapWork } from './map';
import { choose, courseWork, eligible, pairExperiment } from './pairs';
import { bench } from './bench';
import { frame } from './frame';
import { attempt, draw, sample } from './generality';
import { pilot } from './pilot';
import { log, serve, type Job } from './pool';
import { comparePublic } from './public';
import { compare, sheets } from './validate';

const reg = loadAll(), WORK: Record<string, (job: Job) => Record<string, unknown>> = { cause: (j) => causeWork(reg, j), course: (j) => courseWork(reg, j), map: (j) => mapWork(reg, j) };
const COMMANDS: Record<string, () => Promise<void>> = {
  cause: () => causeExperiment(reg, 'results/cause'),
  eligible: async () => void (await eligible(reg, 'results/pairs')),
  pairs: async () => pairExperiment('results/pairs', await choose('results/pairs', await eligible(reg, 'results/pairs'))),
  map: () => mapExperiment(reg, 'results/map'),
  pilot: () => pilot(reg), bench,
  sheets: async () => sheets(reg), compare: () => compare(reg), public: () => comparePublic(reg), frame, draw, sample: async () => sample(),
  attempt: async () => attempt(reg, process.argv[3]!, process.argv[4] as 'rows' | 'kick', Number(process.argv[5])),
};
if (!isMainThread) serve((job) => WORK[job.kind]!(job));
else {
  const run = COMMANDS[process.argv[2] ?? ''];
  if (!run) throw new Error(`Choose one of: ${Object.keys(COMMANDS).join(', ')}`);
  log(`start: ${process.argv[2]}`);
  await run();
}
