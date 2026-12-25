/**
 * Links: the whole situation (level, body, stack with all slider changes, home-made blocks) packed into the address after "#". Nothing is sent
 * to a server. Packed with the browser's own CompressionStream (https://developer.mozilla.org/en-US/docs/Web/API/CompressionStream).
 * A link can come from anybody, so everything in it is checked before use.
 */
import { checkBlock, checkRule, type Block, type LevelData } from './schema';
import type { Chosen, Registry } from './registry';
import { adopt, isOwn } from './own';
import type { Command, Replay } from '../game/session';
import { unpackTrack } from '../sim/replay';

export interface Shared { v: 1; level: string | LevelData; body: string; stack: Chosen[]; /** The home-made blocks that are named anywhere in the link. Older links have them inside the stack. */ own?: Block[]; run?: string }

const TOO_LARGE = 'This link is too large';
export const TOO_LONG = 'This recording is too long';
/** Said for every link that cannot even be unpacked. What the browser says about it is for programmers, so it only goes along as the cause. */
export const damaged = (cause?: unknown): Error => new Error('This link was changed or cut off on the way, so copy the whole link again.', { cause });

async function through(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, limit = Infinity): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader(), parts: Uint8Array[] = [];
  let size = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > limit) throw new Error(TOO_LARGE); parts.push(value); }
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
  let content: unknown;
  try {
    const raw = atob(text.replace(/-/g, '+').replace(/_/g, '/')), bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    content = JSON.parse(new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate-raw'), 5e6)));
  } catch (e) { throw (e as Error).message === TOO_LARGE ? e : damaged(e); }
  return checkShared(content);
}

/** Web addresses in home-made blocks become links on the card, so only ordinary ones are let through. */
const webOnly = (l: unknown): string[] => (Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string' && /^https?:\/\//.test(x)) : []);
const idsOnly = (l: unknown): string[] => (Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string' && /^[\w-]+$/.test(x)) : []);
/** A home-made block without anything that only built-in ones may have. */
function tidy(b: Block): Block {
  const c: Block = { ...b, sources: webOnly(b.sources), badge: 'model', family: 'My blocks', needs: idsOnly(b.needs) };
  if (b.links) c.links = webOnly(b.links);
  if (!c.needs!.length) delete c.needs;
  delete c.demo; delete c.rivals; delete c.cause;
  return c;
}
/** Some damage is so bad that the check itself stumbles over it. */
function problem(b: Block): string | undefined {
  if (typeof b?.id !== 'string' || typeof b.name !== 'string' || typeof b.plain !== 'string' || !Array.isArray(b.rules)) return 'a part of it is missing';
  try { return checkBlock(tidy(b))[0]; } catch { return 'it is damaged'; }
}
/** A home-made block from outside, made safe. Throws when this version cannot use it. */
export function cleanBlock(b: Block): Block {
  const bad = problem(b);
  if (bad) throw new Error(`The block "${String(b?.name)}" is broken: ${bad}`);
  return tidy(b);
}

/** The home-made blocks that are named in these lists, also those that something is morphed into. */
export function ownIn(reg: Registry, lists: Chosen[][]): Block[] {
  const ids = new Set(lists.flat().flatMap((c) => [c.id, c.morph?.to]));
  return reg.data.blocks.filter((b) => isOwn(b.id) && ids.has(b.id));
}
/** All stacks of a recording: the one it began with, and those that were switched on during it. */
export const stacksOf = (r: Replay): Chosen[][] => [r.stack, ...r.commands.flatMap((c) => (c[1] === 'stack' ? [c[2]] : []))];
/** Everything about a block except its id, which can be another one in every browser. */
const content = (b: Block): string => JSON.stringify({ ...tidy(b), id: '' });

/**
 * Add the home-made blocks of a link to the player's own ones. A block that is already here is used again. One whose id is taken gets a new one,
 * everywhere in the link, so that nothing of the player's is replaced. "came" names the new blocks, "unmixed" the tricks that lost their morph
 * because this version does not know its target.
 */
export function takeIn(reg: Registry, s: Shared): { link: Shared; came: string[]; unmixed: string[] } {
  const own = [...(s.own ?? []), ...s.stack.flatMap((c) => (c.own ? [{ ...c.own, id: c.id }] : []))], ids = new Map<string, string>(), came: string[] = [];
  // An own id says nothing by itself: here it may belong to quite another block.
  const known = (id: string): boolean => own.some((b) => b.id === id) || (!isOwn(id) && reg.has(id)), missing = s.stack.find((c) => !known(c.id));
  if (missing) throw new Error(`This version has no block "${missing.id}"`);
  for (const b of own) {
    const here = reg.data.blocks.find((x) => isOwn(x.id) && content(x) === content(b));
    if (!here) came.push(b.name);
    ids.set(b.id, here?.id ?? adopt(reg, b));
  }
  const now = (id: string): string => ids.get(id) ?? id, renamed = (list: Chosen[]): Chosen[] => list.map((c) => ({ ...c, id: now(c.id), ...(c.morph ? { morph: { ...c.morph, to: now(c.morph.to) } } : {}) }));
  /** A broken recording stays as it is. Playing it is refused later (readReplay), and the rest of the link still opens. */
  const inRun = (text: string): string => { try { const r = JSON.parse(text) as Replay; return JSON.stringify({ ...r, commands: r.commands.map((c) => (c[1] === 'stack' ? [c[0], c[1], renamed(c[2]), c[3]] : c)) }); } catch { return text; } };
  const lost = s.stack.filter((c) => c.morph?.t && !known(c.morph.to)), stack = renamed(s.stack.map((c) => (lost.includes(c) ? { ...c, morph: undefined } : c)));
  for (const c of stack) delete c.own;
  const level = typeof s.level === 'object' && s.level.stack ? { ...s.level, stack: renamed(s.level.stack as Chosen[]) } : s.level;
  return { link: { ...s, own: undefined, level, stack, ...(s.run === undefined ? {} : { run: inRun(s.run) }) }, came, unmixed: lost.map((c) => reg.block(now(c.id)).name) };
}
const fail = (why: string): never => { throw new Error(`This link does not work: ${why}`); };
function checkStack(x: unknown): Chosen[] {
  if (!Array.isArray(x) || x.length > 40) return fail('no stack');
  return (x as Chosen[]).map((c): Chosen => {
    if (typeof c.id !== 'string' || !Number.isFinite(c.strength)) return fail('a block without name or strength');
    const out: Chosen = { id: c.id, strength: Math.max(0, Math.min(10, c.strength)) };
    if (c.edits && typeof c.edits === 'object') out.edits = Object.fromEntries(Object.entries(c.edits).filter(([k]) => !/__proto__|constructor|prototype/.test(k)));
    if (c.own) out.own = cleanBlock(c.own);
    if (c.morph && typeof c.morph.to === 'string' && Number.isFinite(c.morph.t)) out.morph = { to: c.morph.to, t: Math.max(0, Math.min(1, c.morph.t)) };
    return out;
  });
}
/** Refuse anything that is not what it should be. Unknown fields are dropped. */
export function checkShared(x: unknown): Shared {
  const s = x as Shared;
  if (typeof s !== 'object' || s === null || s.v !== 1) return fail('unknown version');
  const stack = checkStack(s.stack), level = typeof s.level === 'string' ? s.level : checkLevel(s.level), own = Array.isArray(s.own) ? s.own : [];
  if (own.length > 200) return fail('too many blocks');
  return { v: 1, level, body: typeof s.body === 'string' ? s.body : 'person', stack, ...(own.length ? { own: own.map(cleanBlock) } : {}), ...(typeof s.run === 'string' ? { run: s.run } : {}) };
}
/** Longest recording that is played, in ticks: half an hour at 120 per second. A short text could otherwise ask for years of simulation. */
const LONGEST = 30 * 60 * 120;
/** Would this version refuse the recording because of its length? Asked before it is given away. */
export const tooLong = (r: Replay): boolean => unpackTrack(r.track).reduce((ticks, [n]) => ticks + n, 0) > LONGEST;
/** A replay file can come from anybody as well. */
export function readReplay(text: string): Replay {
  const fail = (): never => { throw new Error('This is not a replay file'); };
  let r: Replay;
  try { r = JSON.parse(text) as Replay; } catch { return fail(); }
  if (typeof r !== 'object' || r === null || typeof r.track !== 'string' || !Array.isArray(r.commands) || !Number.isFinite(r.hash)) return fail();
  for (const part of unpackTrack(r.track)) if (!part.every(Number.isInteger) || part[0] < 0) return fail();
  if (tooLong(r)) throw new Error(TOO_LONG);
  const s = checkShared({ v: 1, level: r.level, body: r.body, stack: r.stack });
  const commands = r.commands.map((c): Command => {
    if (!Array.isArray(c) || !Number.isInteger(c[0])) return fail();
    if (c[1] === 'stack') return [c[0], 'stack', checkStack(c[2]), String(c[3])];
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
  return { ...l, id: String(l.id ?? 'shared'), name: String(l.name ?? 'Shared level'), ...(l.stack ? { stack: checkStack(l.stack) } : {}) };
}
