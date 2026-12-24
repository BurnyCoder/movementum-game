/** Shared state of the interface, as signals (https://preactjs.com/guide/v10/signals/), and the actions that change it. */
import { computed, signal } from '@preact/signals';
import type { Chosen } from '../rows/registry';
import { registry } from '../rows/load';
import type { Block, LevelData } from '../rows/schema';
import type { FormId } from '../forms/vocabulary';
import { isOwn } from '../rows/own';
import { checkBlock } from '../rows/schema';
import { pack, unpack, type Shared } from '../rows/share';
import { Session } from '../game/session';
import type { Scene } from '../render/scene';
import type { Controls } from '../game/input';
import { Run } from '../modes/run';
import type { Performer } from '../hands/perform';

export type Mode = 'home' | 'first run' | 'sandbox' | 'speedrun' | 'puzzle' | 'lab';
export const mode = signal<Mode>('home');
export const panel = signal<'none' | 'stack' | 'catalogue' | 'settings' | 'levels' | 'live' | 'family'>('none');
export const openCard = signal<string | null>(null);
/** Which form (and tag) the family view shows. */
export const familyOf = signal<{ form: FormId; tag: string } | null>(null);
export const chosen = signal<Chosen[]>([{ id: 'base', strength: 1 }]);
export const body = signal('person');
export const level = signal<LevelData | null>(null);
export const message = signal<string | null>(null);
export const hint = signal<string | null>(null);
/** Counts up a few times a second so that numbers on screen refresh without drawing the whole interface every frame. */
export const beat = signal(0);
export const finished = signal<{ time: number; best: number | null; medal: string | null } | null>(null);

interface Settings { units: 'u/s' | 'm/s' | 'km/h'; fov: number; sensitivity: number; camera: 'auto' | 'first person' | 'third person'; speedFov: boolean; sound: number; tilt: boolean; keys: boolean }
const saved = JSON.parse(localStorage.getItem('movementum-settings') ?? '{}') as Partial<Settings>;
export const settings = signal<Settings>({ units: 'u/s', fov: 95, sensitivity: 1, camera: 'auto', speedFov: false, sound: 0.4, tilt: false, keys: true, ...saved });
export const setSetting = <K extends keyof Settings>(k: K, v: Settings[K]): void => { settings.value = { ...settings.value, [k]: v }; localStorage.setItem('movementum-settings', JSON.stringify(settings.value)); };

/** Objects that live outside the interface: the running session, the 3D view, the input reader and a demo that may be playing. */
export const game: { session: Session | null; scene: Scene | null; controls: Controls | null; run: Run | null; demo: Performer | null; demoEnds: number } = { session: null, scene: null, controls: null, run: null, demo: null, demoEnds: 0 };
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
    game.demo = null; finished.value = null; hint.value = null; level.value = l; chosen.value = picks; body.value = who; mode.value = m;
    game.session = new Session(reg, { level: l, chosen: picks, body: who });
    game.run = new Run(l, game.session);
    game.scene?.load(game.session.P, game.session.level);
    const b = game.session.w.bodies[0]!;
    if (game.controls) { game.controls.yaw = b.yaw; game.controls.pitch = 0; }
    panel.value = 'none'; openCard.value = null;
  } catch (e) { say((e as Error).message); console.error(e); }
}
export function restart(): void {
  if (!game.session) return;
  finished.value = null; game.demo = null; game.session.setup = { ...game.session.setup, chosen: chosen.value, body: body.value };
  game.session.start(); game.run = new Run(game.session.setup.level, game.session);
  game.scene?.load(game.session.P, game.session.level);
  if (game.controls) { game.controls.yaw = game.session.w.bodies[0]!.yaw; game.controls.pitch = 0; }
}
/** Change the stack; the running world continues with the new rules. */
export function setStack(picks: Chosen[]): void {
  chosen.value = picks;
  game.session?.restack(picks, body.value);
  if (game.session?.error) say(game.session.error);
}
/** Blocks with the same "exclusive" word replace each other; everything else stacks. */
export function addBlock(id: string): void {
  const b = reg.block(id), slot = b.exclusive;
  const rest = chosen.value.filter((c) => c.id !== id && !(slot && c.id !== id && (c.own ?? reg.block(c.id)).exclusive === slot));
  setStack(slot === 'base' ? [{ id, strength: 1 }, ...rest] : [...rest, { id, strength: 1 }]);
  say(`${b.name} is on`);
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
export async function shareLink(): Promise<string> {
  const l = level.value!, known = reg.level(l.id) !== undefined || l.id.startsWith('room-');
  const text = await pack({ v: 1, level: known ? l.id : l, body: body.value, stack: chosen.value.map((c) => (isOwn(c.id) ? { ...c, own: reg.block(c.id) } : c)) });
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
