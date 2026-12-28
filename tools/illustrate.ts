/**
 * Example runs for the figures of the paper and the README: famous tricks with and without their cause, and one slider turned from a speed cap into a glitch.
 * These are the demos that ship with the game. They illustrate; they test no hypothesis. Run: npx tsx tools/illustrate.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { change, runDemo } from '../src/hands/demo';
import type { Block } from '../src/rows/schema';
import { loadAll, root } from './data';

/** One trick per kind of movement: shooters, platformers in 3D and 2D, a vehicle, wings, a squeezed launch, and two ideas of our own. */
const SHOWN = ['bhop-half-life-2', 'back-hop', 'rocket-jump-tf2', 'overbounce-quake-3', 'backwards-long-jump', 'superswim', 'ultra-celeste', 'elytra-minecraft', 'gx-snaking', 'gate-launch-gta5', 'closing-walls', 'ghost-ride'];
const POINTS = 240;
const reg = loadAll();
/** Thins a trace out to at most POINTS values; [seconds, value]. */
function thin(trace: number[], seconds: number): [number, number][] {
  const step = Math.max(1, Math.floor(trace.length / POINTS)), dt = seconds / trace.length;
  return trace.flatMap((v, i) => (i % step === 0 || i === trace.length - 1 ? [[Math.round((i + 1) * dt * 1e4) / 1e4, Math.round(v * 1e3) / 1e3] as [number, number]] : []));
}
const tricks = SHOWN.map((id) => {
  const b = reg.block(id), fixed: Block = structuredClone(b), k = b.demo!.control!;
  if (k.set) change(fixed, k.rule ?? 0, k.set); else fixed.rules = [];
  return { id, name: b.name, game: b.game, badge: b.badge, cause: b.cause ?? null, fix: k.set ?? 'block off', with: thin(runDemo(reg, b).trace, b.demo!.seconds), without: thin(runDemo(reg, fixed).trace, b.demo!.seconds) };
});

/** The same rule of Half-Life 2 with its push turned from "against your travel" (0 degrees, the speed cap) to "along your view while you fly backwards" (180 degrees, the glitch). */
const turns = Array.from({ length: 37 }, (_, i) => i * 5).map((degrees) => {
  const b: Block = structuredClone(reg.block('back-hop'));
  change(b, 0, { push: { of: 'travel', rotate: `${degrees} deg` } });
  b.demo!.start = { ...b.demo!.start, speed: '400 u/s' }; b.demo!.take = 'end';
  // Four hops: the first one happens at once, each of the others one flight later.
  const seconds = [0.3, 0.8, 1.35, 1.85], speeds = seconds.map((s) => { b.demo!.seconds = s; return runDemo(reg, b).value / 0.025; });
  return { degrees, 'u/s after each hop': speeds.map((v) => Math.round(v * 10) / 10) };
});
mkdirSync(join(root, 'results'), { recursive: true });
writeFileSync(join(root, 'results', 'illustrations.json'), `${JSON.stringify({ tricks, turns })}\n`);
for (const t of tricks) console.log(t.id.padEnd(24), 'with', t.with.at(-1)![1], 'without', t.without.at(-1)![1]);
for (const t of turns.filter((x) => x.degrees % 30 === 0)) console.log(t.degrees, ...t['u/s after each hop']);
