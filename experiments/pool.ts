/**
 * Runs many jobs on all processor cores and writes one line per result. A run that is stopped goes on where it was: jobs whose key is already in
 * the file are not done again, except failed ones. Worker threads: https://nodejs.org/api/worker_threads.html
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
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
export const readLines = <T = Outcome>(file: string): T[] => (existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8').split('\n').slice(0, -1).map((l) => JSON.parse(l) as T) : []); // a line that was cut off has no line break and is left out
export function writeText(file: string, text: string): void { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); }
export const writeJson = (file: string, data: unknown): void => writeText(file, `${JSON.stringify(data, null, 1)}\n`);

/** The worker's side: does each job it gets and sends the result back. A value that is not a number counts as a failed run. */
export function serve(work: (job: Job) => Record<string, unknown>): void {
  parentPort!.on('message', (job: Job) => { try { const r = work(job), bad = Object.keys(r).find((k) => typeof r[k] === 'number' && !Number.isFinite(r[k])); if (bad) throw new Error(`"${bad}" is not a number`); parentPort!.postMessage({ key: job.key, ...r }); } catch (e) { parentPort!.postMessage({ key: job.key, error: (e as Error).message }); } });
}
/** One number for everything that can change a result: this program, all rows and levels, and the verdicts on the rivals. */
function fingerprint(): string {
  const h = createHash('sha256'), data = join(root, 'data');
  h.update(readFileSync(fileURLToPath(import.meta.url)));
  for (const f of readdirSync(data, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.json')).map((f) => f.replaceAll('\\', '/')).sort()) h.update(f).update(readFileSync(join(data, f)));
  return h.update(readFileSync(join(root, 'research', 'rival-review.json'))).digest('hex');
}
interface Version { fingerprint: string; commit: string; started: string; /** Number of jobs per file. The analysis refuses files that hold fewer. */ jobs: Record<string, number> }
/** Writes the version and the number of jobs beside the results, and refuses to go on with another version: one file would hold results of two programs. */
function sameVersion(path: string, jobs: number): void {
  const folder = dirname(path), file = `${folder}/version.json`, now = fingerprint(), name = path.slice(folder.length + 1);
  const v = existsSync(join(root, file)) ? JSON.parse(readFileSync(join(root, file), 'utf8')) as Version : { fingerprint: now, commit: execFileSync('git', ['describe', '--always', '--dirty', '--abbrev=40', '--exclude=*'], { cwd: root, encoding: 'utf8' }).trim(), started: new Date().toISOString(), jobs: {} };
  if (v.fingerprint !== now) throw new Error(`${folder} holds results of another version of the program or the rows`);
  writeJson(file, { ...v, jobs: { ...v.jobs, [name]: jobs } });
}
/** Does all jobs and gives the results by key. Lines are sorted by key at the end, so that the same jobs always give the same file. */
export async function runJobs(file: string, jobs: Job[]): Promise<Map<string, Outcome>> {
  sameVersion(file, jobs.length);
  const path = join(root, file), done = new Map(readLines(file).filter((r) => !r.error).map((r) => [r.key, r])), wanted = new Set(jobs.map((j) => j.key)), todo = jobs.filter((j) => !done.has(j.key)), all = todo.length, t0 = Date.now();
  const save = (): void => writeFileSync(path, [...done.values()].sort((a, b) => (a.key < b.key ? -1 : 1)).map((r) => `${JSON.stringify(r)}\n`).join(''));
  save();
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
  save();
  if (all) log(`${file}: done in ${((Date.now() - t0) / 60000).toFixed(1)} minutes`);
  sameVersion(file, jobs.length);
  const got = new Map([...done].filter(([k]) => wanted.has(k))), failed = [...got.values()].filter((r) => r.error).length;
  if (failed || got.size !== wanted.size) throw new Error(`${file}: ${failed} runs failed and ${wanted.size - got.size} are missing. Nothing is judged before every run is there`);
  return got;
}
