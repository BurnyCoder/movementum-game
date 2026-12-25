/** Random order that nobody can steer: sort by the SHA-256 value of "beacon value, a colon, id" (reports/preregistration.md, "Random order"). */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from '../tools/data';

const FILE = join(root, 'results', 'beacon.json');
let trial = false;
/** From here on draws use the word "pilot". Only trial runs may do that. */
export const useTrialWord = (): void => { trial = true; };
/** The public random number of the drand network that was drawn after the forms were frozen. Without it no experiment starts. */
export function beacon(): string {
  if (trial) return 'pilot';
  if (!existsSync(FILE)) throw new Error('results/beacon.json is missing: the random number is drawn after the version is frozen');
  return (JSON.parse(readFileSync(FILE, 'utf8')) as { randomness: string }).randomness;
}
export const sha = (text: string): string => createHash('sha256').update(text).digest('hex');
/** The list in random order. "what" keeps two draws from the same list apart. */
export function drawn<T>(list: readonly T[], id: (x: T) => string, what = ''): T[] {
  const value = beacon(), place = new Map(list.map((x) => [x, sha(`${value}:${what}${id(x)}`)]));
  return [...list].sort((a, b) => (place.get(a)! < place.get(b)! ? -1 : 1));
}
