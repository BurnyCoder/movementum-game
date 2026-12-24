/**
 * Links: the whole situation (level, body, stack with all slider changes, home-made blocks) packed into the address after "#". Nothing is sent
 * to a server. Packed with the browser's own CompressionStream (https://developer.mozilla.org/en-US/docs/Web/API/CompressionStream).
 * A link can come from anybody, so everything in it is checked before use.
 */
import { checkBlock, checkRule, type Block, type LevelData } from './schema';
import type { Chosen } from './registry';
import type { Command, Replay } from '../game/session';
import { unpackTrack } from '../sim/replay';

export interface Shared { v: 1; level: string | LevelData; body: string; stack: Chosen[]; run?: string }

async function through(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, limit = Infinity): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader(), parts: Uint8Array[] = [];
  let size = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > limit) throw new Error('This link is too large'); parts.push(value); }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
export async function pack(s: Shared): Promise<string> {
  const bytes = await through(new TextEncoder().encode(JSON.stringify(s)), new CompressionStream('deflate-raw'));
  let text = '';
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function unpack(text: string): Promise<Shared> {
  const raw = atob(text.replace(/-/g, '+').replace(/_/g, '/')), bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  return checkShared(JSON.parse(new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate-raw'), 5e6))));
}

/** Web addresses in home-made blocks become links on the card, so only ordinary ones are let through. */
const webOnly = (l: unknown): string[] => (Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string' && /^https?:\/\//.test(x)) : []);
export function cleanBlock(b: Block): Block {
  const c: Block = { ...b, sources: webOnly(b.sources), badge: 'model', family: 'My blocks' };
  if (b.links) c.links = webOnly(b.links);
  delete c.demo; delete c.rivals; delete c.cause;
  const bad = checkBlock(c);
  if (bad.length) throw new Error(`The block "${String(b.name)}" is broken: ${bad[0]}`);
  return c;
}
/** Refuse anything that is not what it should be. Unknown fields are dropped. */
export function checkShared(x: unknown): Shared {
  const s = x as Shared, fail = (why: string): never => { throw new Error(`This link does not work: ${why}`); };
  if (typeof s !== 'object' || s === null || s.v !== 1) return fail('unknown version');
  if (!Array.isArray(s.stack) || s.stack.length > 40) return fail('no stack');
  const stack = s.stack.map((c): Chosen => {
    if (typeof c.id !== 'string' || !Number.isFinite(c.strength)) return fail('a block without name or strength');
    const out: Chosen = { id: c.id, strength: Math.max(0, Math.min(10, c.strength)) };
    if (c.edits && typeof c.edits === 'object') out.edits = Object.fromEntries(Object.entries(c.edits).filter(([k]) => !/__proto__|constructor|prototype/.test(k)));
    if (c.own) out.own = cleanBlock(c.own);
    if (c.morph && typeof c.morph.to === 'string' && Number.isFinite(c.morph.t)) out.morph = { to: c.morph.to, t: Math.max(0, Math.min(1, c.morph.t)) };
    return out;
  });
  const level = typeof s.level === 'string' ? s.level : checkLevel(s.level);
  return { v: 1, level, body: typeof s.body === 'string' ? s.body : 'person', stack, ...(typeof s.run === 'string' ? { run: s.run } : {}) };
}
/** Longest recording that is played, in ticks: half an hour at 120 per second. A short text could otherwise ask for years of simulation. */
const LONGEST = 30 * 60 * 120;
/** A replay file can come from anybody as well. */
export function readReplay(text: string): Replay {
  const r = JSON.parse(text) as Replay, stack = (x: unknown): Chosen[] => checkShared({ v: 1, level: '', body: '', stack: x }).stack, fail = (): never => { throw new Error('This is not a replay file'); };
  if (typeof r !== 'object' || r === null || typeof r.track !== 'string' || !Array.isArray(r.commands) || !Number.isFinite(r.hash)) return fail();
  let ticks = 0;
  for (const part of unpackTrack(r.track)) { if (!part.every(Number.isInteger) || part[0] < 0) return fail(); ticks += part[0]; }
  if (ticks > LONGEST) throw new Error('This recording is too long');
  const s = checkShared({ v: 1, level: r.level, body: r.body, stack: r.stack });
  const commands = r.commands.map((c): Command => {
    if (!Array.isArray(c) || !Number.isInteger(c[0])) return fail();
    if (c[1] === 'stack') return [c[0], 'stack', stack(c[2]), String(c[3])];
    if (c[1] === 'back') return [c[0], 'back', Number.isFinite(c[2]) ? c[2] : 0];
    return c[1] === 'save' || c[1] === 'load' ? [c[0], c[1]] : fail();
  });
  return { rules: Number(r.rules), level: s.level, body: s.body, stack: s.stack, track: r.track, commands, hash: r.hash, ...(Number.isFinite(r.time) ? { time: r.time } : {}) };
}
export function checkLevel(l: LevelData): LevelData {
  const three = (v: unknown): boolean => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n) && Math.abs(n as number) < 1e6);
  if (!l || !Array.isArray(l.pieces) || l.pieces.length > 3000 || !three(l.spawn?.at)) throw new Error('This level is broken');
  for (const p of l.pieces) {
    if (!three(p.at) || (p.size && !three(p.size))) throw new Error('This level has a broken piece');
    for (const r of p.rules ?? []) { const bad = checkRule(r, p.units); if (bad.length) throw new Error(`This level has a broken rule: ${bad[0]}`); }
  }
  return { ...l, id: String(l.id ?? 'shared'), name: String(l.name ?? 'Shared level') };
}
