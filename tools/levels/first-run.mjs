/**
 * The first run: one downhill course that hands out one trick at a time. Zones with "gives" and "takes" change your stack, a zone with "tune"
 * lets you turn one slider. "best" is the value the level is built for; the solver uses it, players find it themselves.
 */
import { fallLimit, on, Path } from './parts.mjs';

const C = { start: { color: '#7d8aa3' }, hop: { color: '#5e8bd6' }, tune: { color: '#8f7bd6' }, rocket: { color: '#d6a25e' }, wall: { color: '#59657a', tags: ['wall'] }, end: { color: '#6db58a' } };
const p = new Path(0, 120, 0, 0, 5);
/** A room of air across the whole way that tells you something and may change your stack. Tall and long, so that nobody flies past it. */
const lesson = (hint, more = {}, forward = 3, l = 6, w = 40, h = 40) => p.box(forward, 0, -4, w, h, l, { zone: true, hidden: true, hint, ...more });

// 1. Walk, sprint, jump.
lesson('W A S D walk, the mouse looks. Hold Shift to sprint and press Space to jump over the gaps.', {}, 4);
p.floor(0, 24, 12, C.start).floor(4, 9, 10, C.start).floor(5, 12, 10, C.start).down(16, 10, 5, C.start).check(12, 8, 2, 1);

// 2. Bunny hopping.
lesson('New: bunny hop. Hold Space and you jump again the moment you land. In the air let go of W, hold A or D, and turn the view the same way: every turn adds speed.', { gives: ['bhop'] });
p.floor(0, 46, 18, C.hop);
for (let i = 0; i < 4; i++) p.turn(-7).floor(5 + i * 0.5, 13, 14, C.hop, { up: -1 });
p.turn(-6).down(26, 16, 8, C.hop).check(18, 10, 2, 1);

// 3. The hop cap, and what happens when its direction turns.
lesson('Many games repaired bunny hopping: every jump now cuts your speed back to 285 u/s, or 352 if you hold Shift (u/s is units per second, 40 u/s are 1 m/s). Hop through the orange arch: it gives you 120, the next jump takes it away.', { gives: ['hop-cap'] });
/** An arch that gives a little push: with the cap on you lose it at the next jump, with the cap turned round every jump makes more of it. */
const arch = (forward, w) => p.box(forward, 0, 0, w, 7, 0.6, { zone: true, tags: ['booster'], rules: [{ form: 'kick', tag: 'gate', when: 'enter', axis: { vec: [0, 0, -1] }, add: '120 u/s' }] });
arch(18, 22);
p.floor(0, 44, 22, C.tune);
lesson('Turn the mouse wheel (or press + and −). The cut points backwards at 0°. Turn it to 180° and hop through the arches again: the repair becomes the glitch.', { tune: { id: 'hop-cap', path: '0.push.rotate', lo: 0, hi: 180, unit: 'deg', label: 'Direction of the hop cap', best: 180 } }, 2);
for (const at of [10, 34, 58]) arch(at, 26);
p.floor(0, 90, 26, C.tune);
for (const [gap, l] of [[12, 40], [20, 60]]) p.floor(gap, l, 30, C.tune, { up: -2 });
// Slope, air and a last cut: whoever arrives with 100 m/s is slowed down before the next lesson.
lesson('Same rule, one slider: that is how this whole game works. The slider is gone again, but you keep your speed.', { takes: ['hop-cap'] }, 6, 12, 60, 60);
p.floor(0, 40, 40, C.end).go(0, 0, 0).check(40, 40, 2, 10);
p.box(1, 0, -3, 44, 46, 2, C.wall);

// 4. Explosions: the way goes on to the right, up two ledges.
p.go(-20, 20).turn(-90);
lesson('New: rocket jump. Stand still, look at your feet, press Space and click at the same moment. Hold C as well to fly even higher.', { gives: ['rocket-jump-tf2'], takes: ['bhop'] }, 4, 6, 40, 30);
p.floor(0, 20, 26, C.rocket).go(0, 0, 4.5).floor(0, 16, 26, C.rocket, {}, { thick: 5.5 }).go(0, 0, 6).floor(0, 16, 26, C.rocket, {}, { thick: 7 }).check(26, 10, 2, 9);

// 5. A wall to run along.
lesson('New: wall run. Jump at the wall, look along it and hold W. You stop falling for up to two seconds.', { gives: ['wallrun-momentum'] }, -4, 4);
p.box(12, -5.5, -5, 1, 14, 26, C.wall).go(0, -2).floor(21, 14, 12, C.rocket).check(12, 10, 2, 5);

// 6. Two tricks at once.
lesson('Last one: a glider. Jump, and hold Space while you fall. Now combine: a rocket throws you up, the glider carries you across.', { gives: ['glider'] }, -4, 4);
p.floor(56, 30, 30, C.end, { up: -9 }).goal(30, 12, 14, 12);

export default {
  id: 'first-run', name: 'First run', mode: 'first run', about: 'One run downhill that hands you a new trick every half minute.', limit: 70,
  after: 'That was one rule card per trick. Press Tab, add anything from the list, or drag a slider, and beat your time.',
  stack: on('base'), glitchless: on('base'), floor: fallLimit(p.pieces), route: p.route, pieces: p.pieces, spawn: { at: [0, 120.01, 0], yaw: 0 },
};
