/** Runs one search in the background (https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API). Several of them share what they find. */
import { Registry, type Chosen, type Data } from '../rows/registry';
import type { LevelData } from '../rows/schema';
import { Finder, type Elite, type Options } from './elites';

export type ToWorker = { type: 'start'; data: Data; level: LevelData; body: string; chosen: Chosen[]; options: Options; seed: number } | { type: 'welcome'; list: [number, Elite][] };
export type FromWorker = { type: 'found'; list: [number, Elite][]; runs: number } | { type: 'failed'; why: string };

const send = (m: FromWorker): void => { postMessage(m); };
let finder: Finder | null = null;
/** Work for a fifth of a second, report, and give waiting messages a chance. */
function round(): void {
  const f = finder!, until = performance.now() + 200;
  for (let i = 0; performance.now() < until; i++) { f.step(); if (i % 8 === 0) f.examine(); }
  send({ type: 'found', list: [...f.fresh].map((i) => [i, f.cells[i]!]), runs: f.runs });
  f.fresh.clear();
  setTimeout(round, 0);
}
onmessage = (e: MessageEvent<ToWorker>): void => {
  const m = e.data;
  if (m.type === 'welcome') { finder?.welcome(m.list); return; }
  try { finder = new Finder(new Registry(m.data), m.level, m.body, m.chosen, m.options, m.seed); round(); } catch (x) { send({ type: 'failed', why: (x as Error).message }); }
};
