/** Start of the program: connects the simulation, the 3D view, the input devices and the interface, and runs the frame loop. */
import { render } from 'preact';
import { App } from './ui/App';
import './ui/style.css';
import { Scene } from './render/scene';
import { Sound } from './render/sound';
import { Controls, keyName } from './game/input';
import { beat, CHANGED, chosen, editBlock, finished, game, ghost, hint, mode, openCard, panel, play, readLink, reg, restart, say, setStack, settings, SHARED, shareLink, stored, turnWheel, warn, watch, wheel, type Mode } from './ui/store';
import { openLab, startOver } from './modes/lab';
import { helped } from './game/helpers';
import { flatLen, len } from './sim/vec';
import { finish, ghostOf } from './modes/finish';
import { markSolved } from './modes/puzzle';
import { placeAt } from './modes/records';
import { bodyOf } from './rows/compile';
import { timing } from './ui/Aids';
import { building, fly, listen, toggleBuild } from './ui/building';
import { leave, playOn, showing, toggle } from './ui/panel';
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
canvas.addEventListener('click', () => { sound.wake(); if (mode.value !== 'home' && !building() && !finished.value) playOn(); });
window.addEventListener('resize', () => scene.resize());
window.addEventListener('pointerdown', () => sound.wake());

/** Is a recording or a demo playing, and not you? Its keys go on as they are, so turning time back or going to a saved place would spoil it. */
const playback = (): boolean => game.rerun !== null || game.demo !== null;
/** What the keys [ and ] choose from. */
const TEMPO = [0.1, 0.25, 0.5, 1, 2, 4];
/** Keys of the interface, listed in src/game/input.ts. In the menu and in the dialog at the end of a run they do nothing, except that R starts again. */
controls.onCommand = (code) => {
  const s = game.session, show = (p: typeof panel.value): void => { if (!toggle(p)) controls.lock(); };
  if (!s || mode.value === 'home' || (finished.value && code !== 'KeyR')) return false;
  if (code === 'Tab' && showing() && !controls.active) return false; // the browser moves the focus, also when the button that had it is gone
  if (code === 'Tab') show('stack');
  else if (code === 'KeyB' && mode.value !== 'puzzle') show('catalogue');
  else if (code === 'KeyG') show('live');
  else if (code === 'KeyN') toggleBuild();
  else if (code === 'KeyH' && mode.value !== 'puzzle') show('finder');
  else if (code === 'Escape' && showing()) leave();
  else if (code === 'Enter' && !building()) playOn();
  else if (code === 'KeyR') startOver();
  else if (code === 'KeyP') { s.paused = !s.paused; say(s.paused ? 'Paused' : 'Running'); }
  else if (code === 'BracketLeft') { s.speed = TEMPO.findLast((x) => x < s.speed) ?? s.speed; say(`Time ×${s.speed}`); }
  else if (code === 'BracketRight') { s.speed = TEMPO.find((x) => x > s.speed) ?? s.speed; say(`Time ×${s.speed}`); }
  else if (code === 'Minus' || code === 'NumpadSubtract') turnWheel(-1);
  else if (code === 'Equal' || code === 'NumpadAdd') turnWheel(1);
  else if (/^(KeyZ|Digit1|Digit2)$/.test(code) && playback()) say(`${keyName(code)} works only while you play yourself, so press R to stop watching.`);
  else if (code === 'Digit1') { s.save(); say('Place saved. Press 2 to return.'); }
  else if (code === 'Digit2') s.load();
  else return false;
  return true;
};
/** While you play, the wheel turns the slider that is pinned to it. */
window.addEventListener('wheel', (e) => { if (controls.active && e.deltaY !== 0) turnWheel(-Math.sign(e.deltaY)); }, { passive: true });

/** Things that happen because of simulation events: hints, blocks given by the level, sounds, sparks, falling out of the world, the end of a run. */
function afterTick(w: World): void {
  const s = game.session!, b = w.bodies[0]!, pieces = s.level.pieces;
  sound.play(w.events, b.impact);
  for (const e of w.events) {
    if (e.name === 'boom') scene.burst(e.p, 60, 16);
    else if (e.name === 'land' && b.impact > 8) scene.burst(e.p, 12, 5);
    else if (e.name === 'x:void') { fallen = true; }
    else if (e.name === 'place' && e.body === 0 && !playback()) controls.yaw = b.yaw; // a portal turned the body: the view turns with it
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
  if (game.rerun) fallen = false; // a recording goes back by itself, in the same tick as it did
  if (fallen) { fallen = false; if (s.saved) s.load(); else startOver(); }
  const run = game.run;
  if (run?.ended != null && !finished.value && !game.rerun) { finished.value = finish(reg, s, run); controls.release(); if (mode.value === 'puzzle') stored(markSolved(s.setup.level.id), 'The mark for this puzzle'); }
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
    if (s.w.time >= game.demoEnds) { game.demo = null; controls.yaw = s.w.bodies[0]!.yaw; controls.pitch = 0; say('Your turn. R starts again.'); startOver(); return { keys: 0, yaw: controls.yaw, pitch: 0 }; }
    controls.yaw = i.yaw; controls.pitch = i.pitch;
    return i;
  }
  const i = controls.read(dt, s.speed);
  if (s.P.lock) i.yaw = controls.yaw = 0; // seen from the side, left and right keys always mean left and right
  if (finished.value) return { ...i, keys: 0 };
  const played = helped(s, i, { jump: settings.value.helpJump, turn: settings.value.helpTurn });
  controls.yaw = played.yaw; // the camera follows a helper that turns
  return played;
}

let last = performance.now(), lastBeat = 0, tilt = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const seconds = (now - last) / 1000; last = now;
  const s = game.session;
  sound.hush(mode.value === 'home' || document.hidden);
  if (!s || mode.value === 'home') return;
  controls.sensitivity = settings.value.sensitivity;
  s.onTick = afterTick;
  // Hold Z to run time backwards, and let go to play on from there.
  const idle = !controls.active && !playback() && !showing(), rewinding = controls.holds('KeyZ') && !idle && !playback(), build = building();
  if (idle || s.paused) controls.forget();
  if (rewinding) s.back(seconds * 1.5);
  if (build) fly(seconds);
  const blend = idle || rewinding || build ? 1 : s.frame(seconds, read, controls);
  settle();
  const g = game.session!, b = g.w.bodies[0]!, data = bodyOf(g.stack), camera = settings.value.camera === 'auto' ? (data.camera ?? 'first person') : settings.value.camera, speed = flatLen(b.v);
  const fov = settings.value.fov + (settings.value.speedFov ? Math.min(25, speed * 0.35) : 0);
  if (Math.abs(scene.camera.fov - fov) > 0.05) { scene.camera.fov = fov; scene.camera.updateProjectionMatrix(); }
  tilt += ((settings.value.tilt && b.touchWall ? 0.12 : 0) - tilt) * 0.1;
  scene.draw(g.P, g.before, g.w, blend, { ...g.look(controls, blend), mode: build ? 'first person' : data.lock === 'sideways' ? 'side' : camera, eye: data.eye ?? 0.89, look: data.look ?? 'person', distance: 6 + speed * 0.03, tilt });
  const race = ghost.value && game.run && !playback() ? placeAt(ghost.value.run.path, ghost.value.run.step, game.run.time) : null;
  scene.setGhost(0, race, data.look ?? 'person');
  sound.set(settings.value.sound, idle || build || g.paused ? 0 : len(b.v));
  if (now - lastBeat > 80) { lastBeat = now; beat.value++; }
}
// Browsers draw no pictures in a hidden tab, so nothing above would turn the sound off: https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame
document.addEventListener('visibilitychange', () => { if (document.hidden) sound.hush(true); });
/** Links open the game exactly as somebody else had it. */
async function openLink(): Promise<void> {
  try {
    const s = await readLink(location.hash);
    if (!s) return;
    const id = typeof s.level === 'string' ? s.level : null;
    if (id?.startsWith('room-')) { if (openLab(id.slice(5)) && setStack(s.stack)) startOver(); return; }
    const l = id === null ? (s.level as Exclude<typeof s.level, string>) : reg.level(id);
    if (!l) throw new Error(`This version has no level "${id}"`);
    if (!play(l, s.stack, s.body, (['speedrun', 'puzzle'].includes(String(l.mode)) ? l.mode : 'sandbox') as Mode)) return;
    if (s.run) { const run = ghostOf(reg, l, s); ghost.value = { run, whose: SHARED }; if (!run.same) warn(CHANGED); }
  } catch (e) { warn((e as Error).message); console.error(e); }
}
window.addEventListener('hashchange', () => void openLink());
scene.resize();
requestAnimationFrame(frame);
void openLink();
// For checks in the browser console and automated play tests.
Object.assign(window, { movementum: { game, chosen, controls, restart, play, watch, reg, panel, mode, lab: openLab, open: openCard, share: shareLink, edit: editBlock, ghost, settings } });
