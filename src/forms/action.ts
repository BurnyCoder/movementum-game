/** Action: what the body is doing (a slide, a dash, a shield, being held in a wall). It mutes rules by tag, changes your shape and may force "standing". */
import { overlaps } from '../sim/collide';
import { reached } from '../sim/time';
import { mad, UP } from '../sim/vec';
import type { Ctx, Rule } from './context';
export { muted } from './mute';

export function action(c: Ctx, r: Rule): void {
  const now = c.b.action, name = r.s.name!;
  if (r.f.end && name in c.b.also) { endBeside(c, name); return; }
  if (r.f.beside) { // runs next to whatever you are doing: only its mutes count, not shape or standing
    if (name in c.b.also && r.s.again !== 'start over') return;
    const fresh = !(name in c.b.also);
    c.b.also[name] = { since: c.now, longest: r.n.longest!(c), rule: r.index, mutes: Object.fromEntries(r.mutes.map(([tag, f]) => [tag, f(c)])) };
    if (fresh) c.raise(`start:${name}`);
    return;
  }
  if (r.f.end) { if (now && now.name === name && reached(c.now, now.since + now.shortest)) endAction(c); return; }
  const priority = r.n.priority!(c);
  if (now && now.name === name && r.s.again === 'start over') now.since = c.now;
  if (now && (now.name === name || priority < now.priority || !reached(c.now, now.since + now.shortest))) return;
  if (now) { c.b.action = null; c.raise(`end:${now.name}`); }
  c.b.action = {
    name, rule: r.index, since: c.now, longest: r.n.longest!(c), shortest: r.n.shortest!(c), priority,
    mutes: Object.fromEntries(r.mutes.map(([tag, f]) => [tag, f(c)])),
    standing: r.s.standing as 'as measured', height: r.n.height!(c), headStays: r.n.headStays!(c),
  };
  fitHeight(c);
  c.raise(`start:${name}`);
}

export function endBeside(c: Ctx, name: string): void { delete c.b.also[name]; c.raise(`end:${name}`); }

export function endAction(c: Ctx): void {
  const old = c.b.action;
  if (!old) return;
  c.b.action = null;
  fitHeight(c, old.headStays);
  c.raise(`end:${old.name}`);
}

/** Give the body the height its action asks for. Growing needs room; without it the body stays small and tries again next tick. */
export function fitHeight(c: Ctx, headStays = c.b.action?.headStays ?? 0): void {
  const b = c.b, want = b.full * (b.action?.height ?? 1), change = b.height - want;
  if (Math.abs(change) < 1e-9) return;
  const shift = b.standing ? 0 : change * headStays, p = mad(b.p, UP, shift);
  if (change < 0) {
    const room = (at: typeof p): boolean => overlaps(c.P.grid, at, b.half, want).length === 0;
    if (room(p)) b.p = p; else if (!room(b.p)) return;
  } else b.p = p;
  b.height = want;
}
