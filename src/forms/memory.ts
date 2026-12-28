/**
 * Memory: a stored number (charge, timer, buff, leftover). value = clamp(keep x value + add + (fill - leak - leakShare x value) x time).
 * A rule that sets the number does so at every strength: half of a moment or of a yes would mean something else. All other changes grow with the strength,
 * and what is taken away as a share goes on by equal shares, so that a stored value never swings. The limits count after the change.
 * Timers and counts keep their pace at every strength; the compiler sees to that (keepsPace in src/rows/compile.ts).
 */
import type { Ctx, Rule } from './context';
import { tame } from './formula';
import { blended } from './settings';

/** Where you remember that an ordinary rule no longer has to store this number, because a block does. */
export const relieved = (name: string): string => `#relieved ${name}`;

export function memory(c: Ctx, r: Rule, k: number): void {
  const n = r.n, name = r.s.name!, old = c.b.mem[name] ?? 0, use = r.clock === 'tick' ? 1 : c.dt;
  const low = n.smallest!(c), high = n.largest!(c), wraps = r.s.beyond === 'wrap' && high !== Infinity;
  const within = (x: number): number => Math.min(high, Math.max(low, x)), scaled = k !== 1 && !r.given.has('set');
  let x = r.given.has('set') ? n.set!(c) : n.keep!(c) * old + n.add!(c);
  x += (n.fill!(c) - n.leakShare!(c) * x) * use;
  const leak = n.leak!(c) * use; // a leak never carries the value past its lower end
  if (leak > 0) x = x > low ? Math.max(low, x - leak) : x;
  if (scaled) {
    const kept = n.keep!(c) * (1 - n.leakShare!(c) * use) * old; // what this rule leaves of the old value
    x = blended(old, kept, k) + (x - kept) * k;
  }
  if (wraps) { const span = high - low; x = x - span * Math.floor((x - low) / span); }
  else if (!scaled || k > 1) x = within(x);
  // A weak rule also has weak limits: a value from outside them comes only a little closer. They count after the change, so that a cost and its refund cancel.
  else x = Math.min(old > high ? old + (high - old) * k : high, Math.max(old < low ? old + (low - old) * k : low, x));
  const grid = n.grid!(c);
  c.b.mem[name] = tame(grid > 0 ? Math.round(x / grid) * grid : x);
  if (r.relieves) c.b.mem[relieved(name)] = 1;
}
