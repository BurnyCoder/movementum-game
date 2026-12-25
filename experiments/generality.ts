/**
 * Experiment 1 after the draw: do rows of the frozen forms fit glitches they were not made for? (reports/preregistration.md, "Experiment 1")
 *   npm run experiment -- draw                              random order of all entries, and the texts of the first ones (kept out of the repository)
 *   npm run experiment -- sample                            after both raters have screened: the 30 entries, the 10 decoys and the shuffled task numbers
 *   npm run experiment -- attempt <rater> <rows|kick> <n>   tries results/generality/work/<rater>/<rows|kick>-<n>.json and stores the attempt
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { runDemo, change, picksOf } from '../src/hands/demo';
import type { Registry } from '../src/rows/registry';
import { checkBlock, type Block } from '../src/rows/schema';
import { root } from '../tools/data';
import { drawn } from './draw';
import { article, page, plain, type Entry } from './frame';
import { log, writeJson, writeText } from './pool';

const FOLDER = 'results/generality', TEXTS = 'research/raw/generality', SAMPLE = 30, DECOYS = 10, PER_GAME = 2, ATTEMPTS = 5, FIRST = 320;
/** Ordinary walking, swimming and climbing that rows may stand on. All other blocks are off limits: the raters write the trick themselves. */
const ORDINARY = ['sprint', 'swim', 'ladder', 'wall-climb', 'mantle', 'ledge-grab', 'double-jump', 'wall-jump', 'wall-slide', 'crouch-toggle'];
const read = <T>(file: string): T => JSON.parse(readFileSync(join(root, file), 'utf8')) as T;
interface Placed extends Entry { n: number }
/** What a rater said about an entry: does the text describe a gain in speed, distance or height, or a way to a closed place? */
type Screen = Record<string, boolean>;

/** The text of one entry: a whole page, or a section up to the next heading. */
async function textOf(e: Entry): Promise<string> {
  const [url, anchor] = e.id.split('#') as [string, string?], html = await page(url), body = article(html);
  if (!anchor) return plain(body);
  const from = body.indexOf(`id="${anchor}"`), rest = body.slice(from), next = rest.slice(rest.indexOf('</h')).search(/<h[2-6]/);
  return plain(next < 0 ? rest : rest.slice(0, rest.indexOf('</h') + next)).replace(/^id="[^"]*"[^>]*>/, '');
}
export async function draw(): Promise<void> {
  const order: Placed[] = drawn(read<{ entries: Entry[] }>(`${FOLDER}/frame.json`).entries, (e) => e.id, 'generality:').map((e, i) => ({ n: i + 1, ...e }));
  writeJson(`${FOLDER}/order.json`, order);
  for (const e of order.slice(0, FIRST)) writeText(`${TEXTS}/${String(e.n).padStart(4, '0')}.txt`, `${e.n}. ${e.title}\nGame: ${e.game}\nSource: ${e.id}\n\n${await textOf(e)}\n`);
  log(`experiment 1: order of ${order.length} entries drawn, texts of the first ${FIRST} stored`);
}

/** Goes down the random order. An entry is in if at least one rater said yes and its game has fewer than two entries so far. */
export function sample(): void {
  const order = read<Placed[]>(`${FOLDER}/order.json`), a = read<Screen>(`${FOLDER}/screen-a.json`), b = read<Screen>(`${FOLDER}/screen-b.json`), games = new Map<string, number>(), picked: Placed[] = [];
  for (const e of order) {
    if (picked.length === SAMPLE + DECOYS) break;
    if (a[e.n] === undefined || b[e.n] === undefined) throw new Error(`Entry ${e.n} has not been screened by both raters`);
    if (!(a[e.n] || b[e.n]) || (games.get(e.game) ?? 0) >= PER_GAME) continue;
    games.set(e.game, (games.get(e.game) ?? 0) + 1); picked.push(e);
  }
  // A decoy shows its own gain with the cause of the next decoy. The tasks are numbered in random order, so that nobody can tell the decoys apart.
  const decoys = picked.slice(SAMPLE), tasks = drawn(picked, (e) => e.id, 'tasks:').map((e, i) => { const d = decoys.indexOf(e); return { task: i + 1, gain: e.n, cause: d < 0 ? e.n : decoys[(d + 1) % decoys.length]!.n, decoy: d >= 0, title: e.title, game: e.game, source: e.id }; });
  writeJson(`${FOLDER}/tasks.json`, tasks);
  log(`experiment 1: ${SAMPLE} entries and ${decoys.length} decoys from the first ${picked.at(-1)!.n} places`);
}

export interface Attempt { rater: string; kind: 'rows' | 'kick'; task: number; attempt: number; problems: string[]; without: number | null; full: number | null; fixed: number | null; /** Share of the value without the rows that they add. */ gain: number | null; /** Share of the gain left once the named cause is gone. */ left: number | null; block: Block }
/** One try, with the same tests for everyone. Each try is stored, and after five there is no more. */
export function attempt(reg: Registry, rater: string, kind: 'rows' | 'kick', task: number): void {
  const block = read<Block>(`${FOLDER}/work/${rater}/${kind}-${task}.json`), stem = `${kind}-${task}-`, folder = join(root, FOLDER, 'attempts', rater), done = existsSync(folder) ? readdirSync(folder).filter((f) => f.startsWith(stem)).length : 0;
  if (done >= ATTEMPTS) throw new Error(`Task ${task} (${kind}) has used its ${ATTEMPTS} attempts`);
  const problems = checkBlock(block), rules = [...block.rules, ...Object.values(block.things ?? {}).flatMap((t) => t.rules ?? [])];
  for (const id of [block.demo?.on, ...(block.demo?.with ?? [])]) if (id && !(reg.has(id) && (reg.block(id).exclusive === 'base' || ORDINARY.includes(id)))) problems.push(`"${id}" is not a walking ruleset or an ordinary movement`);
  if (!block.demo?.control?.set) problems.push('demo.control must change a slider: the described cause, set to its ordinary value');
  if (kind === 'kick' && (rules.some((r) => r.form !== 'kick') || block.controls || block.body || block.replaces)) problems.push('only rules of the form "kick" are allowed here');
  const out: Attempt = { rater, kind, task, attempt: done + 1, problems, without: null, full: null, fixed: null, gain: null, left: null, block };
  if (!problems.length) try {
    const cured = structuredClone(block); change(cured, block.demo!.control!.rule ?? 0, block.demo!.control!.set!);
    out.without = runDemo(reg, block, picksOf(block, false)).value; out.full = runDemo(reg, block).value; out.fixed = runDemo(reg, cured).value;
    out.gain = (out.full - out.without) / Math.max(1e-9, Math.abs(out.without)); out.left = (out.fixed - out.without) / (out.full - out.without || 1e-9);
  } catch (e) { problems.push((e as Error).message); }
  writeJson(`${FOLDER}/attempts/${rater}/${stem}${done + 1}.json`, out);
  log(`${rater} ${kind} ${task}, attempt ${done + 1} of ${ATTEMPTS}: ${problems.length ? problems.join('; ') : `without ${out.without!.toFixed(3)}, with ${out.full!.toFixed(3)} (${(100 * out.gain!).toFixed(1)}% more), cause removed ${out.fixed!.toFixed(3)} (${(100 * out.left!).toFixed(1)}% of the gain left)`}`);
}
