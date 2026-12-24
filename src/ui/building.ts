/** Mouse and keys while you build: the world stands still, you fly through it, pick pieces and drag them. */
import { game, editLevel, level, mode, openCard, panel, picked, say, settings } from './store';
import { move } from '../modes/editor';
import { keyBit } from '../forms/readings';
import type { Key } from '../forms/vocabulary';
import { add, mul, vec, len, unit, type Vec } from '../sim/vec';
import { cos, sin } from '../sim/dmath';

export const building = (): boolean => panel.value === 'build' && !openCard.value;

/** N: build here, or play on from where you flew to. */
export function toggleBuild(): void {
  if (mode.value === 'puzzle') { say('Puzzles cannot be rebuilt. Try it in the sandbox.'); return; }
  const open = panel.value !== 'build';
  openCard.value = null; panel.value = open ? 'build' : 'none'; picked.value = null; game.scene?.outline(null);
  if (open) game.controls?.release(); else game.controls?.lock();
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
