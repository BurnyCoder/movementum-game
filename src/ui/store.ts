/** Shared state of the interface, as signals (https://preactjs.com/guide/v10/signals/), and the actions that change it. */
import { computed, signal } from '@preact/signals';
import type { Chosen } from '../rows/registry';
import { registry } from '../rows/load';
import type { Block, LevelData } from '../rows/schema';
import type { FormId } from '../forms/vocabulary';
import { isOwn } from '../rows/own';
import { copyMap, isOwnMap, keepMap } from '../modes/editor';
import { checkBlock } from '../rows/schema';
import { pack, unpack, type Shared } from '../rows/share';
import { Rerun, Session, type Replay } from '../game/session';
import type { Scene } from '../render/scene';
import type { Controls } from '../game/input';
import { Run } from '../modes/run';
import type { Performer } from '../hands/perform';
import { best, category, type Best } from '../modes/records';
import { solution, type Finished } from '../modes/finish';
import { puzzleOf, refuse } from '../modes/puzzle';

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
export const ghost = signal<{ run: Best; whose: string } | null>(null);

interface Settings { units: 'u/s' | 'm/s' | 'km/h'; fov: number; sensitivity: number; camera: 'auto' | 'first person' | 'third person'; speedFov: boolean; sound: number; tilt: boolean; keys: boolean; aidAngle: boolean; aidPath: boolean; aidBars: boolean; aidTiming: boolean }
const saved = JSON.parse(localStorage.getItem('movementum-settings') ?? '{}') as Partial<Settings>;
export const settings = signal<Settings>({ units: 'u/s', fov: 95, sensitivity: 1, camera: 'auto', speedFov: false, sound: 0.4, tilt: false, keys: true, aidAngle: false, aidPath: false, aidBars: true, aidTiming: false, ...saved });
export const setSetting = <K extends keyof Settings>(k: K, v: Settings[K]): void => { settings.value = { ...settings.value, [k]: v }; localStorage.setItem('movementum-settings', JSON.stringify(settings.value)); };

/** Objects that live outside the interface: the running session, the 3D view, the input reader and a demo that may be playing. */
export const game: { session: Session | null; scene: Scene | null; controls: Controls | null; run: Run | null; demo: Pick<Performer, 'next'> | null; demoEnds: number; rerun: Rerun | null } = { session: null, scene: null, controls: null, run: null, demo: null, demoEnds: 0, rerun: null };
export const reg = registry;
/** Goes up when home-made blocks change, so that lists refresh. */
export const ownCount = signal(0);
export const levels = computed(() => reg.data.levels);

const unitFactor = { 'u/s': 40, 'm/s': 1, 'km/h': 3.6 };
export const speedText = (v: number): string => Math.round(v * unitFactor[settings.value.units]).toString();

export function say(text: string): void { message.value = text; window.setTimeout(() => { if (message.value === text) message.value = null; }, 3500); }

/** Enter a level with a stack. */
export function play(l: LevelData, picks: Chosen[], who = 'person', m: Mode = mode.value): void {
  try {
    game.demo = null; game.rerun = null; finished.value = null; hint.value = null; wheel.value = null; if (level.value?.id !== l.id) ghost.value = null; level.value = l; chosen.value = picks; body.value = who; mode.value = m;
    game.session = new Session(reg, { level: l, chosen: picks, body: who });
    game.run = new Run(game.session);
    game.scene?.load(game.session.P, game.session.level);
    const b = game.session.w.bodies[0]!;
    if (game.controls) { game.controls.yaw = b.yaw; game.controls.pitch = 0; }
    panel.value = 'none'; openCard.value = null; picked.value = null;
    void pickGhost();
  } catch (e) { say((e as Error).message); console.error(e); }
}
/** Begin a level the way it is meant to be played. A puzzle begins with its tricks, everything else with the mouse in your hand. */
export function start(l: LevelData | undefined, m: Mode): void {
  if (!l) return;
  play(l, (l.stack as Chosen[] | undefined) ?? [{ id: 'base', strength: 1 }], (l.body as string | undefined) ?? 'person', m);
  if (m === 'puzzle') { game.controls?.release(); panel.value = 'stack'; } else game.controls?.lock();
}
/** Change the map around you. The first change to a built-in level makes your own copy of it. */
export function editLevel(next: LevelData): void {
  const own = isOwnMap(next) ? next : copyMap(next), s = game.session!;
  try { s.relevel(own); } catch (e) { s.relevel(level.value!); say((e as Error).message); return; }
  if (own !== next) mode.value = 'sandbox';
  level.value = own; keepMap(own); game.run = new Run(s); game.scene?.load(s.P, s.level); game.scene?.outline(picked.value);
}
export function restart(): void {
  if (!game.session) return;
  finished.value = null; hint.value = null; game.demo = null;
  if (game.rerun) { game.rerun = null; play(level.value!, chosen.value, body.value); return; }
  // What the level handed out is handed out again; a stack that you changed yourself stays.
  if (chosen.value === game.session.setup.chosen && !game.session.touched) chosen.value = game.session.begun.chosen;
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
  if (ghost.value?.whose === 'shared') return;
  const c = category(reg, l, chosen.value, body.value, false), mine = best(l.id, c.list, c.style), built = mine ? null : await solution(l.id);
  if (level.value === l) ghost.value = mine ? { run: mine, whose: 'your best' } : built ? { run: built, whose: 'the bot' } : null;
}
/** Play a recorded run in front of you. */
export function watch(r: Replay): void {
  const l = typeof r.level === 'string' ? reg.level(r.level) : r.level;
  if (!l) { say('This version does not have that level'); return; }
  play(l, r.stack, r.body);
  game.rerun = new Rerun(reg, r, l); game.session = game.rerun.session; game.run = new Run(game.session);
  game.scene?.load(game.session.P, game.session.level);
  say('Watching a recording. R stops it.');
}
/** Change the stack; the running world continues with the new rules. In a puzzle the attempt starts again. */
export function setStack(picks: Chosen[]): void {
  if (mode.value === 'puzzle' && puzzleOf(level.value)) { const no = refuse(level.value!, picks); if (no) { say(no); return; } chosen.value = picks; restart(); return; }
  chosen.value = picks;
  game.session?.restack(picks, body.value);
  if (game.session?.error) say(game.session.error);
}
/** Blocks with the same "exclusive" word replace each other; everything else stacks. */
export function addBlock(id: string): void {
  const b = reg.block(id), slot = b.exclusive;
  const rest = chosen.value.filter((c) => c.id !== id && !(slot && c.id !== id && (c.own ?? reg.block(c.id)).exclusive === slot));
  setStack(slot === 'base' ? [{ id, strength: 1 }, ...rest] : [...rest, { id, strength: 1 }]);
  if (slot !== 'base') wheel.value = { id, path: 'strength', lo: 0, hi: 3, label: `Strength of ${b.name}` };
  say(`${b.name} is on`);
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
export const removeBlock = (id: string): void => setStack(chosen.value.filter((c) => c.id !== id));
export const editBlock = (id: string, change: Partial<Chosen>): void => setStack(chosen.value.map((c) => (c.id === id ? { ...c, ...change } : c)));
export function moveBlock(id: string, by: number): void {
  const l = [...chosen.value], i = l.findIndex((c) => c.id === id), j = i + by;
  if (i < 0 || j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j]!, l[i]!]; setStack(l);
}

/** Home-made blocks live in this browser until you share a link. */
const OWN = 'movementum-blocks';
const ownBlocks = (): Block[] => reg.data.blocks.filter((b) => isOwn(b.id));
export function keepBlock(b: Block): void { reg.add(b); localStorage.setItem(OWN, JSON.stringify(ownBlocks())); ownCount.value++; }
export function forgetBlock(id: string): void { removeBlock(id); reg.remove(id); localStorage.setItem(OWN, JSON.stringify(ownBlocks())); ownCount.value++; openCard.value = null; }
for (const b of JSON.parse(localStorage.getItem(OWN) ?? '[]') as Block[]) if (checkBlock(b).length === 0) reg.add(b);

/** A link to exactly this situation. Home-made blocks and levels travel inside it. */
export async function shareLink(run?: Replay): Promise<string> {
  // A run is shared with the stack it began with; what was changed on the way is in its commands.
  const packed = (list: Chosen[]): Chosen[] => list.map((c) => (isOwn(c.id) ? { ...c, own: reg.block(c.id) } : c));
  const l = level.value!, known = reg.level(l.id) !== undefined || l.id.startsWith('room-');
  const text = await pack({ v: 1, level: known ? l.id : l, body: run?.body ?? body.value, stack: packed(run?.stack ?? chosen.value), ...(run ? { run: JSON.stringify({ track: run.track, commands: run.commands.map((c) => (c[1] === 'stack' ? [c[0], c[1], packed(c[2]), c[3]] : c)), hash: run.hash, rules: run.rules, time: run.time }) } : {}) });
  return `${location.origin}${location.pathname}#s=${text}`;
}
/** Open a link. Blocks that came with it join your own ones. */
export async function readLink(hash: string): Promise<Shared | null> {
  const m = /^#s=([\w-]+)$/.exec(hash);
  if (!m) return null;
  const s = await unpack(m[1]!);
  for (const c of s.stack) {
    if (c.own) { if (!isOwn(c.id)) c.id = `my-${c.id}`; keepBlock({ ...c.own, id: c.id }); delete c.own; }
    if (!reg.has(c.id)) throw new Error(`This version has no block "${c.id}"`);
  }
  return s;
}
