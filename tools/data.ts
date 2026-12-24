/** Loads the data files with Node's file system, for tools and experiments. The game itself loads them through Vite (src/rows/load.ts). */
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Registry } from '../src/rows/registry';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const all = <T>(folder: string, only?: string): T[] => readdirSync(join(root, 'data', folder)).filter((f) => f.endsWith('.json') && (!only || f.startsWith(only))).sort()
  .flatMap((f) => { try { return JSON.parse(readFileSync(join(root, 'data', folder, f), 'utf8')) as T | T[]; } catch (e) { throw new Error(`data/${folder}/${f}: ${(e as Error).message}`, { cause: e }); } });
export const loadAll = (): Registry => new Registry({ blocks: all('tricks'), bodies: all('bodies'), levels: all('levels'), kinds: all('world') });
/** Only some trick files, so that people working on different families do not trip over each other's unfinished files. */
export function loadSome(files: string[]): Registry {
  const read = (f: string): never[] => JSON.parse(readFileSync(join(root, 'data', 'tricks', `${f}.json`), 'utf8')) as never[];
  return new Registry({ blocks: [...new Set(['base', 'bodies', 'essentials', ...files])].flatMap(read), bodies: all('bodies'), levels: [], kinds: all('world') });
}
