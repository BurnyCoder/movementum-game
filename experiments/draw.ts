/** Random order that nobody can steer: sort by the SHA-256 value of "beacon value, a colon, id" (reports/preregistration.md, "Random order"). */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from '../tools/data';

const FILE = join(root, 'results', 'beacon.json');
/** The public random number of the drand network that was drawn after the forms were frozen. Before that, trial runs use the word "pilot". */
export const beacon = (): string => (existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as { randomness: string }).randomness : 'pilot');
export const sha = (text: string): string => createHash('sha256').update(text).digest('hex');
/** The list in random order. "what" keeps two draws from the same list apart. */
export function drawn<T>(list: readonly T[], id: (x: T) => string, what = ''): T[] {
  const value = beacon(), place = new Map(list.map((x) => [x, sha(`${value}:${what}${id(x)}`)]));
  return [...list].sort((a, b) => (place.get(a)! < place.get(b)! ? -1 : 1));
}
