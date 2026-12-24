/**
 * Copies of a whole world, for rewind, saves, look-ahead bots and tests. Vectors are never changed in place (every vector function returns
 * a new one), so copies can share them and only containers are duplicated. That makes a copy cheap enough to take many per tick.
 */
import type { Body, World } from './types';

const copyBody = (b: Body): Body => ({
  ...b, mem: { ...b.mem }, seen: { ...b.seen }, action: b.action ? { ...b.action, mutes: { ...b.action.mutes } } : null, also: Object.fromEntries(Object.entries(b.also).map(([k, x]) => [k, { ...x, mutes: { ...x.mutes } }])), inside: [...b.inside], payments: [...b.payments], past: [...b.past],
  rules: b.rules.map((r) => ({ ...r, due: [...r.due] })),
});
export const copyWorld = (w: World): World => ({
  ...w, bodies: w.bodies.map(copyBody), projectiles: w.projectiles.map((q) => ({ ...q })), blasts: [...w.blasts], movers: [...w.movers], ledger: { ...w.ledger }, events: [...w.events],
});

/** A short fingerprint of the exact bits of every body, used to compare runs across browsers (FNV-1a, http://www.isthe.com/chongo/tech/comp/fnv/). */
export function hashWorld(w: World, start = 0x811c9dc5): number {
  let h = start;
  const f = new Float64Array(1), bytes = new Uint8Array(f.buffer);
  const eat = (x: number): void => { f[0] = x === 0 ? 0 : x; for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0; };
  for (const b of w.bodies) [b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z, b.yaw, b.drive, b.standing ? 1 : 0].forEach(eat);
  eat(w.projectiles.length);
  return h;
}
