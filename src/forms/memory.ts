/** Memory: a stored number (charge, timer, buff, leftover). value = clamp(keep x value + add + (fill - leak - leakShare x value) x time). */
import type { Ctx, Rule } from './context';
import { tame } from './formula';

export function memory(c: Ctx, r: Rule, k: number): void {
  const n = r.n, name = r.s.name!, old = c.b.mem[name] ?? 0, use = r.clock === 'tick' ? 1 : c.dt;
  const low = n.smallest!(c), high = n.largest!(c);
  let x = r.given.has('set') ? n.set!(c) : n.keep!(c) * old + n.add!(c);
  x += (n.fill!(c) - n.leakShare!(c) * x) * use;
  const leak = n.leak!(c) * use; // a leak never carries the value past its lower end
  if (leak > 0) x = x > low ? Math.max(low, x - leak) : x;
  x = old + (x - old) * k;
  if (r.s.beyond === 'wrap' && high !== Infinity) { const span = high - low; x = x - span * Math.floor((x - low) / span); }
  else x = Math.min(high, Math.max(low, x));
  const grid = n.grid!(c);
  c.b.mem[name] = tame(grid > 0 ? Math.round(x / grid) * grid : x);
}
