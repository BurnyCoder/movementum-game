/** Mouse and keys while you build: the world stands still, you fly through it, pick pieces and drag them. */
import { effect } from '@preact/signals';
import { game, editLevel, level, mode, onlyWatching, openCard, panel, picked, reg, say, settings } from './store';
import { toggle } from './panel';
import { move, place, type Part } from '../modes/editor';
import { forwardOf, keyBit } from '../forms/readings';
import type { Key } from '../forms/vocabulary';
import type { LevelData } from '../rows/schema';
import { add, mad, mul, vec, len, unit, UP, type Vec } from '../sim/vec';
import { cos, sin } from '../sim/dmath';

export const building = (): boolean => panel.value === 'build' && !openCard.value;
/** No piece stays marked when you stop building, however you left. */
effect(() => { if (!building()) { picked.value = null; game.scene?.outline(null); } });

/** N: build here, or play on from where you flew to. */
export function toggleBuild(): void {
  if (mode.value === 'puzzle') { say('Puzzles cannot be rebuilt. Try it in the sandbox.'); return; }
  if (onlyWatching()) return;
  if (!toggle('build')) game.controls?.lock();
}

/** Change the map and pick one of its pieces. The pick comes first, because the picture marks it together with the change. False when the change does not work. */
export function editAndPick(next: LevelData, piece: number | null): boolean {
  const before = picked.value; picked.value = piece;
  const worked = editLevel(next);
  if (!worked) picked.value = before;
  return worked;
}

/** Put a part where the middle of the picture points, or ten metres ahead if there is nothing. "pick" also opens its sliders. False when it does not work. */
export function putDown(part: Part, pick = false): boolean {
  const b = game.session!.w.bodies[0]!, yaw = game.controls!.yaw, hit = game.scene?.pick(0, 0), at = hit && hit.far < 120 ? hit.at : mad(mad(b.p, UP, 1), forwardOf(yaw), 10);
  return editAndPick(place(level.value!, part, at, yaw, reg.kinds), pick ? level.value!.pieces.length : null);
}

/** Metres per second while flying, and how much faster with the sprint key. */
const PACE = 14, FASTER = 5;
/** Move the point of view for one frame. */
export function fly(seconds: number): void {
  const s = game.session!, c = game.controls!, keys = c.read(seconds).keys, on = (k: Key): number => (keys & keyBit(k) ? 1 : 0);
  const ahead = on('forward') - on('back'), side = on('right') - on('left'), up = on('jump') - on('crouch');
  const flat = vec(-sin(c.yaw) * ahead + cos(c.yaw) * side, up, -cos(c.yaw) * ahead - sin(c.yaw) * side);
  const by: Vec = len(flat) > 0 ? mul(unit(flat), PACE * (on('sprint') ? FASTER : 1) * Math.min(seconds, 0.1)) : flat;
  s.carry(add(s.w.bodies[0]!.p, by), c.yaw, c.pitch);
}

/** Left button: pick a piece; drag the picked one over the ground. The first click never moves anything, so that a floor is not pulled away by accident. Right button: look around. */
export function listen(canvas: HTMLCanvasElement): void {
  let drag: { index: number; from: { x: number; z: number }; height: number; by: { x: number; z: number } } | null = null, looking = false;
  const spot = (e: PointerEvent): [number, number] => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (!building()) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a click made by a script has no pointer to capture */ }
    if (e.button === 2) { looking = true; return; }
    const hit = game.scene!.pick(...spot(e)), again = hit !== null && hit !== undefined && hit.index === picked.value;
    picked.value = hit?.index ?? null; game.scene!.outline(picked.value);
    if (again) drag = { index: hit.index, from: hit.at, height: hit.at.y, by: { x: 0, z: 0 } };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (looking) { const k = settings.value.sensitivity; game.controls!.look(e.movementX * 1.5 / k, e.movementY * 1.5 / k); }
    const to = drag && game.scene!.onPlane(...spot(e), drag.height);
    if (!drag || !to) return;
    drag.by = { x: to.x - drag.from.x, z: to.z - drag.from.z };
    game.scene!.shift(drag.index, drag.by);
  });
  canvas.addEventListener('pointerup', () => {
    looking = false;
    const d = drag; drag = null;
    if (d && Math.hypot(d.by.x, d.by.z) > 0.05) editLevel(move(level.value!, d.index, vec(d.by.x, 0, d.by.z))); // less than that was only a click
  });
  canvas.addEventListener('contextmenu', (e) => { if (building()) e.preventDefault(); });
}
