/** Shared state of the interface, as signals (https://preactjs.com/guide/v10/signals/), and the actions that change it. */
import { computed, signal } from '@preact/signals';
import type { Chosen } from '../rows/registry';
import { registry } from '../rows/load';
import type { Block, LevelData } from '../rows/schema';
import type { FormId } from '../forms/vocabulary';
import { adopt, isOwn } from '../rows/own';
import { copyMap, isOwnMap, keepMap } from '../modes/editor';
import { cleanBlock, damaged, ownIn, pack, stacksOf, takeIn, TOO_LONG, tooLong, unpack, type Shared } from '../rows/share';
import { allowed, read, write } from '../game/storage';
import { Rerun, Session, type Replay } from '../game/session';
import type { Scene } from '../render/scene';
import type { Controls } from '../game/input';
import { Run } from '../modes/run';
import type { Performer } from '../hands/perform';
import { best, category, type Ghost } from '../modes/records';
import { solution, type Finished } from '../modes/finish';
import { beginning, puzzleOf, refuse } from '../modes/puzzle';

export type Mode = 'home' | 'first run' | 'sandbox' | 'speedrun' | 'puzzle' | 'lab';
export const mode = signal<Mode>('home');
export const panel = signal<'none' | 'stack' | 'catalogue' | 'settings' | 'levels' | 'live' | 'family' | 'build' | 'finder'>('none');
export const openCard = signal<string | null>(null);
/** Which form (and tag) the family view shows. */
export const familyOf = signal<{ form: FormId; tag: string } | null>(null);
export const chosen = signal<Chosen[]>([{ id: 'base', strength: 1 }]);
export const body = signal('person');
export const level = signal<LevelData | null>(null);
/** The piece of the map that is being edited. */
export const picked = signal<number | null>(null);
export const message = signal<string | null>(null);
export const hint = signal<string | null>(null);
/** Counts up a few times a second so that numbers on screen refresh without drawing the whole interface every frame. */
export const beat = signal(0);
export const finished = signal<Finished | null>(null);
/** The slider that the mouse wheel turns while you play. */
export interface Wheel { id: string; path: string; lo: number; hi: number; label: string; unit?: string }
export const wheel = signal<Wheel | null>(null);
/** The run you race against. */
export const ghost = signal<{ run: Ghost; whose: string } | null>(null);
/** The ghost that came with a link. It stays when you change your stack. */
export const SHARED = 'the shared run';
/** Said when a recording is played whose end no longer comes out as stored. */
export const CHANGED = 'This was recorded with other rules or numbers. It no longer goes as it did.';

export interface Settings { units: 'u/s' | 'm/s' | 'km/h'; fov: number; sensitivity: number; camera: 'auto' | 'first person' | 'third person'; speedFov: boolean; sound: number; tilt: boolean; keys: boolean; aidAngle: boolean; aidPath: boolean; aidBars: boolean; aidTiming: boolean; helpJump: boolean; helpTurn: boolean }
const SETTINGS = 'movementum-settings';
export const settings = signal<Settings>({ units: 'u/s', fov: 95, sensitivity: 1, camera: 'auto', speedFov: false, sound: 0.4, tilt: false, keys: true, aidAngle: false, aidPath: false, aidBars: true, aidTiming: false, helpJump: false, helpTurn: false, ...read<Partial<Settings>>(SETTINGS, {}) });
export const setSetting = <K extends keyof Settings>(k: K, v: Settings[K]): void => { settings.value = { ...settings.value, [k]: v }; stored(write(SETTINGS, settings.value), 'Your settings'); };

/** Objects that live outside the interface: the running session, the 3D view, the input reader and a demo that may be playing. */
export const game: { session: Session | null; scene: Scene | null; controls: Controls | null; run: Run | null; demo: Pick<Performer, 'next'> | null; demoEnds: number; rerun: Rerun | null } = { session: null, scene: null, controls: null, run: null, demo: null, demoEnds: 0, rerun: null };
export const reg = registry;
/** The block that a choice stands for. A recording can bring one that is not in the catalogue. */
export const blockOf = (c: Chosen): Block => c.own ?? reg.block(c.id);
/** Goes up when home-made blocks change, so that lists refresh. */
export const ownCount = signal(0);
export const levels = computed(() => reg.data.levels);

export const unitFactor = { 'u/s': 40, 'm/s': 1, 'km/h': 3.6 };
/** What the speed on screen is measured in, in one sentence. */
export const UNIT_HELP = { 'u/s': 'u/s is units per second, the measure of many shooters. 40 u/s are 1 m/s.', 'm/s': 'Metres per second. 1 m/s is 3.6 km/h.', 'km/h': 'Kilometres per hour. 3.6 km/h are 1 m/s.' };
export const speedText = (v: number): string => Math.round(v * unitFactor[settings.value.units]).toString();

let said = 0;
export function say(text: string, seconds = 3.5): void { const nr = ++said; message.value = text; window.setTimeout(() => { if (nr === said) message.value = null; }, seconds * 1000); }
/** Say what went wrong. That takes longer to read. */
export const warn = (text: string): void => say(text, 8);
/** Tell the player when something could not be stored, and pass the answer on. Where nothing can be stored at all, the game says so once, at the start. */
export function stored(worked: boolean, what: string): boolean {
  if (!worked && allowed()) warn(`The storage of your browser is full. ${what} will be gone when you close the page.`);
  return worked;
}

/** Enter a level with a stack. False when that does not work: then everything stays as it was, and the reason is on screen. */
export function play(l: LevelData, picks: Chosen[], who = 'person', m: Mode = mode.value): boolean {
  try {
    const s = new Session(reg, { level: l, chosen: picks, body: who });
    game.demo = null; game.rerun = null; finished.value = null; hint.value = null; wheel.value = null; if (level.value?.id !== l.id) ghost.value = null; level.value = l; chosen.value = picks; body.value = who; mode.value = m;
    game.session = s;
    game.run = new Run(s);
    game.scene?.load(s.P, s.level);
    if (game.controls) { game.controls.yaw = s.w.bodies[0]!.yaw; game.controls.pitch = 0; game.controls.forget(); }
    panel.value = 'none'; openCard.value = null; picked.value = null;
    void pickGhost();
    return true;
  } catch (e) { return refused(`"${l.name}" cannot be opened`, e); }
}
function refused(what: string, e: unknown): false { warn(`${what}. ${(e as Error).message}`); console.error(e); return false; }
/** Begin a level the way it is meant to be played. A puzzle begins with its tricks, everything else with the mouse in your hand. False when it could not be opened. */
export function start(l: LevelData | undefined, m: Mode): boolean {
  if (!l || !play(l, m === 'puzzle' ? beginning(l) : (l.stack as Chosen[] | undefined) ?? [{ id: 'base', strength: 1 }], (l.body as string | undefined) ?? 'person', m)) return false;
  if (m === 'puzzle') { game.controls?.release(); panel.value = 'stack'; } else game.controls?.lock();
  return true;
}
/** Is a recording or a demo playing, and not you? Its keys go on as they are, so building, turning time back or going to a saved place would spoil it. */
export const playback = (): boolean => game.rerun !== null || game.demo !== null;
/** Says why nothing can be built now. False when you may build. */
export function onlyWatching(): boolean {
  if (playback()) say('You can build only while you play yourself, so press R to stop watching.');
  return playback();
}
/** Change the map around you. The first change to a built-in level makes your own copy of it. False when the change does not work: then the map stays as it was, and the reason is on screen. */
export function editLevel(next: LevelData): boolean {
  if (onlyWatching()) return false;
  const own = isOwnMap(next) ? next : copyMap(next), s = game.session!;
  try { s.relevel(own); } catch (e) { s.relevel(level.value!); return refused('That does not fit into this map', e); }
  if (own !== next) mode.value = 'sandbox';
  level.value = own; stored(keepMap(own), 'This map'); game.run = new Run(s); game.scene?.load(s.P, s.level); game.scene?.outline(picked.value);
  return true;
}
export function restart(): void {
  if (!game.session) return;
  finished.value = null; hint.value = null; game.demo = null;
  // What the level handed out is handed out again; a stack that you changed yourself stays.
  if (chosen.value === game.session.setup.chosen && !game.session.restacked) chosen.value = game.session.begun.chosen;
  if (game.rerun) { game.rerun = null; play(level.value!, chosen.value, body.value); return; }
  wheel.value = null;
  game.session.setup = { ...game.session.setup, chosen: chosen.value, body: body.value };
  game.session.start(); game.run = new Run(game.session);
  game.scene?.load(game.session.P, game.session.level);
  if (game.controls) { game.controls.yaw = game.session.w.bodies[0]!.yaw; game.controls.pitch = 0; }
}
/** Your own best run in this list, or the run that ships with the level. */
async function pickGhost(): Promise<void> {
  const l = level.value;
  if (!l || (mode.value !== 'speedrun' && mode.value !== 'first run')) return;
  const c = category(reg, l, chosen.value, body.value, false), mine = best(l.id, c.list, c.style), built = mine ? null : await solution(l.id);
  // Asked only now: a shared run may have arrived while the solution was loading.
  if (level.value === l && ghost.value?.whose !== SHARED) ghost.value = mine ? { run: mine, whose: 'your best' } : built ? { run: built, whose: 'the bot' } : null;
}
/** Play a recorded run in front of you. It is played once unseen before, to know whether it still ends as it did. False when this version cannot play it. */
export function watch(r: Replay): boolean {
  const l = typeof r.level === 'string' ? reg.level(r.level) : r.level;
  if (!l) { warn('This version does not have that level'); return false; }
  let same: boolean;
  try { same = new Rerun(reg, r, l).check(); } catch (e) { return refused('This recording cannot be played', e); }
  if (!play(l, r.stack, r.body, mode.value === 'home' ? 'sandbox' : mode.value)) return false;
  game.rerun = new Rerun(reg, r, l); game.session = game.rerun.session; game.run = new Run(game.session);
  game.scene?.load(game.session.P, game.session.level);
  if (same) say('Watching a recording. R stops it.'); else warn(`${CHANGED} R stops it.`);
  return true;
}
/** Says why the tricks and your own blocks stay as they are now: a recording may still need them. False when you may change them. */
export function recordingKeeps(): boolean {
  if (game.rerun) say('A recording keeps the tricks it was made with, so press R to stop watching.');
  return game.rerun !== null;
}
/** Change the stack; the running world continues with the new rules. In a puzzle the attempt starts again. False when the change was refused; the reason is then on screen. */
export function setStack(picks: Chosen[]): boolean {
  if (recordingKeeps()) return false;
  if (mode.value === 'puzzle' && puzzleOf(level.value)) { const no = refuse(level.value!, picks, nameOf); if (no) { say(no); return false; } chosen.value = picks; restart(); return true; }
  game.session?.restack(picks, body.value);
  if (game.session?.error) { warn(game.session.error); return false; }
  chosen.value = picks;
  return true;
}
const nameOf = (id: string): string => reg.block(id).name;
/** Blocks with the same "exclusive" word replace each other; everything else stacks. */
export function addBlock(id: string): void {
  const b = reg.block(id), slot = b.exclusive, out = (c: Chosen): boolean => c.id !== id && slot !== undefined && blockOf(c).exclusive === slot;
  const gone = chosen.value.filter(out), rest = chosen.value.filter((c) => c.id !== id && !out(c));
  if (!setStack(slot === 'base' ? [{ id, strength: 1 }, ...rest] : [...rest, { id, strength: 1 }])) return;
  if (slot !== 'base') wheel.value = { id, path: 'strength', lo: 0, hi: 3, label: `Strength of ${b.name}` };
  say(`${b.name} is on${gone.length ? ` and replaces ${gone.map((c) => blockOf(c).name).join(' and ')}` : ''}`);
}
/** Turn the pinned slider by some notches of the mouse wheel. */
export function turnWheel(notches: number): void {
  const w = wheel.value, c = w && chosen.value.find((x) => x.id === w.id);
  if (!w || !c) return;
  const now = wheelValue(w, c), next = Math.min(w.hi, Math.max(w.lo, now + (notches * (w.hi - w.lo)) / 30)), x = Number(next.toPrecision(4));
  if (w.path === 'strength') editBlock(w.id, { strength: x }); else editBlock(w.id, { edits: { ...c.edits, [w.path]: w.unit ? `${x} ${w.unit}` : x } });
}
export function wheelValue(w: Wheel, c: Chosen): number {
  if (w.path === 'strength') return c.strength;
  const [i, ...rest] = w.path.split('.'), at = rest.reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], /^\d+$/.test(i!) ? reg.edited(c).rules[Number(i)] : (reg.edited(c) as unknown as Record<string, unknown>)[i!]);
  return parseFloat(String(at ?? w.lo));
}
export const removeBlock = (id: string): boolean => setStack(chosen.value.filter((c) => c.id !== id));
export const editBlock = (id: string, change: Partial<Chosen>): boolean => setStack(chosen.value.map((c) => (c.id === id ? { ...c, ...change } : c)));
export function moveBlock(id: string, by: number): void {
  const l = [...chosen.value], i = l.findIndex((c) => c.id === id), j = i + by;
  if (i < 0 || j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j]!, l[i]!]; setStack(l);
}

/** Home-made blocks live in this browser until you share a link. */
const OWN = 'movementum-blocks';
/** Own blocks that this version cannot use, most of them made with another one, and the first thing that is wrong. They stay stored until the player deletes them. */
export interface Unread { block: Block; why: string }
export const unread = signal<Unread[]>([]);
const keepOwn = (): boolean => { ownCount.value++; return stored(write(OWN, [...reg.data.blocks.filter((b) => isOwn(b.id)), ...unread.value.map((u) => u.block)]), 'Your new blocks'); };
/** False when the block works but could not be stored. */
export function keepBlock(b: Block): boolean { reg.add(b); return keepOwn(); }
/** Delete an own block. It first leaves the stack, also where another trick is morphed into it. False when the rest of the stack does not work without it. */
export function forgetBlock(id: string): boolean {
  if (recordingKeeps()) return false;
  const rest = chosen.value.filter((c) => c.id !== id).map((c) => (c.morph?.to === id ? { ...c, morph: undefined } : c));
  if (JSON.stringify(rest) !== JSON.stringify(chosen.value) && !setStack(rest)) return false;
  reg.remove(id); keepOwn(); openCard.value = null;
  return true;
}
export function dropUnread(u: Unread): void { unread.value = unread.value.filter((x) => x !== u); keepOwn(); }
for (const b of read<Block[]>(OWN, [])) try { adopt(reg, cleanBlock(b)); } catch (e) { unread.value = [...unread.value, { block: b, why: (e as Error).message }]; }
if (!allowed()) warn('This browser does not let the game store anything. Your times, maps and blocks will be gone when you close the page.');
else if (unread.value.length) warn('Some of your own blocks were made with another version and cannot be used in this one. They are still stored.');

/** A link to exactly this situation. Home-made blocks and levels travel inside it. */
export async function shareLink(run?: Replay): Promise<string> {
  // A run is shared with the stack it began with; what was changed on the way is in its commands.
  const l = level.value!, known = reg.level(l.id) !== undefined || l.id.startsWith('room-'), stack = run?.stack ?? chosen.value;
  const all = run ? stacksOf(run) : [stack], gone = (c: Chosen): boolean => (!c.own && !reg.has(c.id)) || (run !== undefined && Boolean(c.morph?.t) && !reg.has(c.morph!.to));
  if (all.flat().some(gone)) throw new Error('A block of this run was deleted, so nobody else could play it: run again without that block and share the new run.');
  if (run && tooLong(run)) throw new Error(`${TOO_LONG} to be shared.`);
  const own = ownIn(reg, [...all, (l.stack as Chosen[] | undefined) ?? []]);
  const text = await pack({ v: 1, level: known ? l.id : l, body: run?.body ?? body.value, stack, own, ...(run ? { run: JSON.stringify({ track: run.track, commands: run.commands, hash: run.hash, rules: run.rules, time: run.time }) } : {}) });
  return `${location.origin}${location.pathname}#s=${text}`;
}
/** Open a link. Blocks that came with it join your own ones. */
export async function readLink(hash: string): Promise<Shared | null> {
  if (!hash.startsWith('#s=')) return null;
  const m = /^#s=([\w-]+)$/.exec(hash);
  if (!m) throw damaged();
  const { link, came, unmixed } = takeIn(reg, await unpack(m[1]!));
  if (came.length) { say(`Came with the link and is now under "My blocks": ${came.join(', ')}`); keepOwn(); }
  if (unmixed.length) warn(`${unmixed.map((n) => `"${n}"`).join(' and ')} was mixed with something that this version does not have. The link opens without it.`);
  return link;
}
