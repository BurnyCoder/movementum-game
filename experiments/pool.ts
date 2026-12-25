/**
 * Runs many jobs on all processor cores and writes one line per result. A run that is stopped goes on where it was: jobs whose key is already in
 * the file are not done again. Worker threads: https://nodejs.org/api/worker_threads.html
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parentPort, Worker } from 'node:worker_threads';
import { root } from '../tools/data';

export interface Job { key: string; kind: string }
export type Outcome = { key: string } & Record<string, unknown>;

/** Writes a line with the time to the screen and to logs/experiments.log. */
export function log(text: string): void {
  const line = `${new Date().toISOString()} ${text}`;
  console.log(line);
  mkdirSync(join(root, 'logs'), { recursive: true });
  appendFileSync(join(root, 'logs', 'experiments.log'), `${line}\n`);
}
export const readLines = <T = Outcome>(file: string): T[] => (existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as T) : []);
export function writeText(file: string, text: string): void { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); }
export const writeJson = (file: string, data: unknown): void => writeText(file, `${JSON.stringify(data, null, 1)}\n`);

/** The worker's side: does each job it gets and sends the result back. */
export function serve(work: (job: Job) => Record<string, unknown>): void {
  parentPort!.on('message', (job: Job) => { try { parentPort!.postMessage({ key: job.key, ...work(job) }); } catch (e) { parentPort!.postMessage({ key: job.key, error: (e as Error).message }); } });
}
/** Does all jobs and gives the results by key. Lines are sorted by key at the end, so that the same jobs always give the same file. */
export async function runJobs(file: string, jobs: Job[]): Promise<Map<string, Outcome>> {
  const path = join(root, file), done = new Map(readLines(file).map((r) => [r.key, r])), wanted = new Set(jobs.map((j) => j.key)), todo = jobs.filter((j) => !done.has(j.key)), all = todo.length, t0 = Date.now();
  mkdirSync(dirname(path), { recursive: true });
  log(`${file}: ${jobs.length} jobs, ${all} to do`);
  let told = Date.now(), n = 0;
  const one = (): Promise<void> => new Promise((end, fail) => {
    const w = new Worker(fileURLToPath(import.meta.url)), next = (): void => { const j = todo.shift(); if (j) w.postMessage(j); else void w.terminate().then(() => end()); };
    w.on('message', (r: Outcome) => {
      done.set(r.key, r); appendFileSync(path, `${JSON.stringify(r)}\n`); n++;
      if (r.error) log(`${file}: ${r.key} failed: ${String(r.error)}`);
      if (Date.now() - told > 60000) { told = Date.now(); log(`${file}: ${n} of ${all}, about ${Math.round(((told - t0) / n) * (all - n) / 60000)} minutes left`); }
      next();
    });
    w.on('error', fail);
    next();
  });
  await Promise.all(Array.from({ length: Math.min(all, Math.max(1, Number(process.env.WORKERS ?? cpus().length - 2))) }, one));
  writeFileSync(path, [...done.values()].sort((a, b) => (a.key < b.key ? -1 : 1)).map((r) => `${JSON.stringify(r)}\n`).join(''));
  if (all) log(`${file}: done in ${((Date.now() - t0) / 60000).toFixed(1)} minutes`);
  return new Map([...done].filter(([k]) => wanted.has(k)));
}
