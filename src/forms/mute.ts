/** What is left of a rule's strength while actions turn its tag down. Actions that run at the same time multiply. */
import type { Body } from '../sim/types';

export function muted(b: Body, tag: string): number {
  let f = b.action?.mutes[tag] ?? 1;
  for (const name in b.also) f *= b.also[name]!.mutes[tag] ?? 1;
  return f;
}
