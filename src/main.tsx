/** Start of the program: connects the simulation, the 3D view, the input devices and the interface, and runs the frame loop. */
import { render } from 'preact';
import { App } from './ui/App';
import './ui/style.css';
import { Scene } from './render/scene';
import { Sound } from './render/sound';
import { Controls } from './game/input';
import { beat, chosen, finished, game, hint, mode, openCard, panel, restart, say, setStack, settings } from './ui/store';
import { giveStart } from './modes/lab';
import { flatLen, len } from './sim/vec';
import { bodyOf } from './rows/compile';
import type { Input, World } from './sim/types';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const scene = (game.scene = new Scene(canvas)), controls = (game.controls = new Controls(canvas)), sound = new Sound();
render(<App />, document.querySelector('#ui')!);

canvas.addEventListener('click', () => { sound.wake(); if (mode.value !== 'home') { if (openCard.value || panel.value !== 'none') { openCard.value = null; panel.value = 'none'; } controls.lock(); } });
window.addEventListener('resize', () => scene.resize());
window.addEventListener('pointerdown', () => sound.wake());

/** Keys of the interface. Letters that also move you are left alone. */
controls.onCommand = (code) => {
  const s = game.session;
  if (!s || mode.value === 'home') return;
  const toggle = (p: typeof panel.value): void => { const open = panel.value !== p || openCard.value !== null; openCard.value = null; panel.value = open ? p : 'none'; if (open) controls.release(); else controls.lock(); };
  if (code === 'Tab') toggle('stack');
  else if (code === 'KeyB') toggle('catalogue');
  else if (code === 'KeyG') toggle('live');
  else if (code === 'KeyR') { restart(); if (mode.value === 'lab') giveStart(); }
  else if (code === 'KeyZ') { s.back(1.5); say('Back 1.5 s'); }
  else if (code === 'KeyP') { s.paused = !s.paused; say(s.paused ? 'Paused' : 'Running'); }
  else if (code === 'BracketLeft') { s.speed = Math.max(0.1, s.speed / 2); say(`Time ×${s.speed}`); }
  else if (code === 'BracketRight') { s.speed = Math.min(4, s.speed * 2); say(`Time ×${s.speed}`); }
  else if (code === 'Digit1') { s.save(); say('Place saved. Press 2 to return.'); }
  else if (code === 'Digit2') { s.load(); }
};
window.addEventListener('keydown', (e) => { if (e.code === 'Tab' && mode.value !== 'home' && !(e.target as HTMLElement).closest?.('.side')) e.preventDefault(); });

/** Things that happen because of simulation events: hints, blocks given by the level, sounds, sparks, falling out of the world, the end of a run. */
function afterTick(w: World): void {
  const s = game.session!, b = w.bodies[0]!, pieces = s.level.pieces;
  sound.play(w.events, b.impact);
  for (const e of w.events) {
    if (e.name === 'boom') scene.burst(e.p, 60, 16);
    else if (e.name === 'land' && b.impact > 8) scene.burst(e.p, 12, 5);
    else if (e.name === 'x:void') { fallen = true; }
    const m = /^enter:#(\d+)$/.exec(e.name), p = m && pieces[Number(m[1])];
    if (!p) continue;
    if (p.tags?.includes('checkpoint')) s.save();
    if (p.hint) hint.value = p.hint;
    if (p.gives || p.takes) give = { gives: p.gives ?? [], takes: p.takes ?? [] };
  }
  game.run?.tick();
  if (w.tick % Math.max(1, Math.round(0.1 / s.P.dt)) === 0) { s.history.push(len(b.v)); if (s.history.length > 200) s.history.shift(); }
}
let fallen = false, give: { gives: string[]; takes: string[] } | null = null;

function settle(): void {
  const s = game.session!;
  if (give) { const g = give; give = null; setStack([...chosen.value.filter((c) => !g.takes.includes(c.id) && !g.gives.includes(c.id)), ...g.gives.map((id) => ({ id, strength: 1 }))]); }
  if (fallen) { fallen = false; if (s.saved) s.load(); else { restart(); if (mode.value === 'lab') giveStart(); } }
  const run = game.run;
  if (run?.ended != null && !finished.value) { const time = run.time, medal = run.medal(); finished.value = { time, medal, best: s.touched && mode.value === 'speedrun' ? null : run.store('open') }; controls.release(); }
}

function read(dt: number): Input {
  const s = game.session!;
  if (game.demo) {
    const i = game.demo.next(s.P, s.w);
    if (s.w.time >= game.demoEnds) { game.demo = null; controls.yaw = s.w.bodies[0]!.yaw; controls.pitch = 0; say('Your turn. R starts again.'); restart(); giveStart(); return { keys: 0, yaw: controls.yaw, pitch: 0 }; }
    controls.yaw = i.yaw; controls.pitch = i.pitch;
    return i;
  }
  const i = controls.read(dt);
  return finished.value ? { ...i, keys: 0 } : i;
}

let last = performance.now(), lastBeat = 0, tilt = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const seconds = (now - last) / 1000; last = now;
  const s = game.session;
  if (!s || mode.value === 'home') return;
  controls.sensitivity = settings.value.sensitivity;
  s.onTick = afterTick;
  const idle = !controls.active && !game.demo && panel.value === 'none' && !openCard.value;
  const blend = idle ? 1 : s.frame(seconds, read);
  settle();
  const g = game.session!, b = g.w.bodies[0]!, data = bodyOf(g.stack), camera = settings.value.camera === 'auto' ? (data.camera ?? 'first person') : settings.value.camera, speed = flatLen(b.v);
  const fov = settings.value.fov + (settings.value.speedFov ? Math.min(25, speed * 0.35) : 0);
  if (Math.abs(scene.camera.fov - fov) > 0.05) { scene.camera.fov = fov; scene.camera.updateProjectionMatrix(); }
  tilt += ((settings.value.tilt && b.touchWall ? 0.12 : 0) - tilt) * 0.1;
  scene.draw(g.P, g.before, g.w, blend, { yaw: controls.yaw, pitch: controls.pitch, mode: data.lock === 'sideways' ? 'side' : camera, eye: data.eye ?? 0.89, look: data.look ?? 'person', distance: 6 + speed * 0.03, tilt });
  sound.set(settings.value.sound, idle || g.paused ? 0 : len(b.v));
  if (now - lastBeat > 80) { lastBeat = now; beat.value++; }
}
scene.resize();
requestAnimationFrame(frame);
// For checks in the browser console and automated play tests.
Object.assign(window, { movementum: { game, chosen, controls, restart } });
