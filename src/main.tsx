/** Start of the program: connects the simulation, the 3D view, the input devices and the interface, and runs the frame loop. */
import { render } from 'preact';
import { App } from './ui/App';
import './ui/style.css';
import { Scene } from './render/scene';
import { Sound } from './render/sound';
import { Controls } from './game/input';
import { beat, chosen, editBlock, finished, game, ghost, hint, mode, openCard, panel, play, readLink, reg, restart, say, setStack, settings, shareLink, turnWheel, watch, wheel, type Mode } from './ui/store';
import { giveStart, openLab } from './modes/lab';
import { flatLen, len } from './sim/vec';
import { finish, ghostOf } from './modes/finish';
import { markSolved } from './modes/puzzle';
import { placeAt } from './modes/records';
import { bodyOf } from './rows/compile';
import { timing } from './ui/Aids';
import { building, fly, listen, toggleBuild } from './ui/building';
import type { Input, World } from './sim/types';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
/** Without WebGL nothing can be drawn. Say so, and what helps, instead of showing an empty page (https://get.webgl.org/). */
function view(): Scene {
  try { return new Scene(canvas); } catch (e) {
    render(<div class="nogl"><h1>Movementum</h1><p>Your browser cannot show 3D graphics (WebGL) here.</p><p>Switch on hardware acceleration in its settings, or try another browser. You can check it on <a href="https://get.webgl.org/">get.webgl.org</a>.</p></div>, document.querySelector('#ui')!);
    throw e;
  }
}
const scene = (game.scene = view()), controls = (game.controls = new Controls(canvas)), sound = new Sound();
render(<App />, document.querySelector('#ui')!);

listen(canvas);
canvas.addEventListener('click', () => { sound.wake(); if (mode.value !== 'home' && !building()) { if (openCard.value || panel.value !== 'none') { openCard.value = null; panel.value = 'none'; } controls.lock(); } });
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
  else if (code === 'KeyN') toggleBuild();
  else if (code === 'KeyH' && mode.value !== 'puzzle') toggle('finder');
  else if (code === 'KeyR') { restart(); if (mode.value === 'lab') giveStart(); }
  else if (code === 'KeyZ') rewinding = true;
  else if (code === 'KeyP') { s.paused = !s.paused; say(s.paused ? 'Paused' : 'Running'); }
  else if (code === 'BracketLeft') { s.speed = Math.max(0.1, s.speed / 2); say(`Time ×${s.speed}`); }
  else if (code === 'BracketRight') { s.speed = Math.min(4, s.speed * 2); say(`Time ×${s.speed}`); }
  else if (code === 'Minus' || code === 'NumpadSubtract') turnWheel(-1);
  else if (code === 'Equal' || code === 'NumpadAdd') turnWheel(1);
  else if (code === 'Digit1') { s.save(); say('Place saved. Press 2 to return.'); }
  else if (code === 'Digit2') { s.load(); }
};
/** While you play, the wheel turns the slider that is pinned to it. */
window.addEventListener('wheel', (e) => { if (controls.active && e.deltaY !== 0) turnWheel(-Math.sign(e.deltaY)); }, { passive: true });

/** Hold Z to run time backwards; let go to play on from there. */
let rewinding = false;
window.addEventListener('keyup', (e) => { if (e.code === 'KeyZ') rewinding = false; });
window.addEventListener('keydown', (e) => { if (e.code === 'Tab' && mode.value !== 'home' && !(e.target as HTMLElement).closest?.('.side')) e.preventDefault(); });

/** Things that happen because of simulation events: hints, blocks given by the level, sounds, sparks, falling out of the world, the end of a run. */
function afterTick(w: World): void {
  const s = game.session!, b = w.bodies[0]!, pieces = s.level.pieces;
  sound.play(w.events, b.impact);
  for (const e of w.events) {
    if (e.name === 'boom') scene.burst(e.p, 60, 16);
    else if (e.name === 'land' && b.impact > 8) scene.burst(e.p, 12, 5);
    else if (e.name === 'x:void') { fallen = true; }
    else if (e.name === 'place' && e.body === 0 && !game.rerun && !game.demo) controls.yaw = b.yaw; // a portal turned the body: the view turns with it
    const m = /^enter:#(\d+)$/.exec(e.name), p = m && pieces[Number(m[1])];
    if (!p) continue;
    if (p.tags?.includes('checkpoint')) s.save();
    if (p.hint) hint.value = p.hint;
    if (p.tune) wheel.value = p.tune;
  }
  game.run?.tick(); timing.now.tick(w);
  if (w.tick % Math.max(1, Math.round(0.1 / s.P.dt)) === 0) { s.history.push(len(b.v)); if (s.history.length > 200) s.history.shift(); }
}
let fallen = false;

function settle(): void {
  const s = game.session!;
  if (s.setup.chosen !== chosen.value) { // the level gave you something, or took it
    for (const c of s.setup.chosen) if (!chosen.value.some((x) => x.id === c.id)) say(`You got: ${reg.block(c.id).name}`);
    chosen.value = s.setup.chosen;
  }
  if (fallen) { fallen = false; if (s.saved) s.load(); else { restart(); if (mode.value === 'lab') giveStart(); } }
  const run = game.run;
  if (run?.ended != null && !finished.value && !game.rerun) { finished.value = finish(reg, s, run); if (mode.value === 'puzzle') markSolved(s.setup.level.id); controls.release(); }
}

function read(dt: number): Input {
  const s = game.session!;
  if (game.rerun) {
    const i = game.rerun.read();
    if (i) { controls.yaw = i.yaw; controls.pitch = i.pitch; return i; }
    say('End of the recording'); restart();
    return { keys: 0, yaw: controls.yaw, pitch: 0 };
  }
  if (game.demo) {
    const i = game.demo.next(s.P, s.w);
    if (s.w.time >= game.demoEnds) { game.demo = null; controls.yaw = s.w.bodies[0]!.yaw; controls.pitch = 0; say('Your turn. R starts again.'); restart(); if (mode.value === 'lab') giveStart(); return { keys: 0, yaw: controls.yaw, pitch: 0 }; }
    controls.yaw = i.yaw; controls.pitch = i.pitch;
    return i;
  }
  const i = controls.read(dt);
  if (s.P.lock) i.yaw = controls.yaw = 0; // seen from the side, left and right keys always mean left and right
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
  const idle = !controls.active && !game.demo && !game.rerun && panel.value === 'none' && !openCard.value;
  if (rewinding && !idle) s.back(seconds * 1.5);
  const build = building();
  if (build) fly(seconds);
  const blend = idle || rewinding || build ? 1 : s.frame(seconds, read);
  settle();
  const g = game.session!, b = g.w.bodies[0]!, data = bodyOf(g.stack), camera = settings.value.camera === 'auto' ? (data.camera ?? 'first person') : settings.value.camera, speed = flatLen(b.v);
  const fov = settings.value.fov + (settings.value.speedFov ? Math.min(25, speed * 0.35) : 0);
  if (Math.abs(scene.camera.fov - fov) > 0.05) { scene.camera.fov = fov; scene.camera.updateProjectionMatrix(); }
  tilt += ((settings.value.tilt && b.touchWall ? 0.12 : 0) - tilt) * 0.1;
  scene.draw(g.P, g.before, g.w, blend, { yaw: controls.yaw, pitch: controls.pitch, mode: build ? 'first person' : data.lock === 'sideways' ? 'side' : camera, eye: data.eye ?? 0.89, look: data.look ?? 'person', distance: 6 + speed * 0.03, tilt });
  const race = ghost.value && game.run && !game.rerun ? placeAt(ghost.value.run.path, ghost.value.run.step, game.run.time) : null;
  scene.setGhost(0, race, data.look ?? 'person');
  sound.set(settings.value.sound, idle || build || g.paused ? 0 : len(b.v));
  if (now - lastBeat > 80) { lastBeat = now; beat.value++; }
}
/** Links open the game exactly as somebody else had it. */
async function openLink(): Promise<void> {
  try {
    const s = await readLink(location.hash);
    if (!s) return;
    const id = typeof s.level === 'string' ? s.level : null;
    if (id?.startsWith('room-')) { openLab(id.slice(5)); setStack(s.stack); restart(); giveStart(); return; }
    const l = id === null ? (s.level as Exclude<typeof s.level, string>) : reg.level(id);
    if (!l) throw new Error(`This version has no level "${id}"`);
    play(l, s.stack, s.body, (['speedrun', 'puzzle'].includes(String(l.mode)) ? l.mode : 'sandbox') as Mode);
    if (s.run) ghost.value = { run: ghostOf(reg, l, s), whose: 'shared' };
  } catch (e) { say((e as Error).message); console.error(e); }
}
window.addEventListener('hashchange', () => void openLink());
scene.resize();
requestAnimationFrame(frame);
void openLink();
// For checks in the browser console and automated play tests.
Object.assign(window, { movementum: { game, chosen, controls, restart, play, watch, reg, panel, mode, lab: openLab, open: openCard, share: shareLink, edit: editBlock, ghost, settings } });
