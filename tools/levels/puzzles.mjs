/**
 * Puzzles. "fixed" is always on, "offered" may go into the slots, "solution" is what the solver uses to prove that the level can be done.
 * Base rules sprint at 10 m/s, jump 1.16 m high and 6.8 m far, so distances below are chosen against these numbers.
 */
import { laser, on, Path } from './parts.mjs';

const C = { a: { color: '#5e8bd6' }, b: { color: '#7d8aa3' }, c: { color: '#d6a25e' }, d: { color: '#6db58a' }, e: { color: '#8f7bd6' }, wall: { color: '#4c566b', tags: ['wall'] } };
const CHAPTERS = { one: '1 · Pick one', tune: '2 · Turn one slider', two: '3 · Put two together', broken: '4 · Break the world' };
const puzzle = (id, chapter, name, about, fixed, offered, solution, p, { slots = 1, sliders, order, start, tip, spawn = {}, ...more } = {}) => ({
  id: `puzzle-${id}`, name, mode: 'puzzle', about, stack: on(...fixed), floor: Math.min(...p.route.map((q) => q[1])) - 14, route: p.route, spawn: { at: [p.start[0], p.start[1] + 0.01, p.start[2]], yaw: p.start[3], ...spawn },
  puzzle: { chapter: CHAPTERS[chapter], slots, blocks: offered, ...(sliders ? { sliders } : {}), ...(order ? { order } : {}), ...(start ? { start } : {}), ...(tip ? { tip } : {}) },
  solution: [...on(...fixed), ...solution.map((s) => (typeof s === 'string' ? { id: s, strength: 1 } : { strength: 1, ...s }))], limit: 40, ...more, pieces: p.pieces,
});
const path = (back = 4) => new Path(0, 0, 0, 0, back);
/** A wall across the way with a hole: from the floor level up to "low" and from "high" up to "top". */
const hole = (p, forward, low, high, top, w = 14, thick = 1) => p.box(forward, 0, -8, w, 8 + low, thick, C.wall).box(forward, 0, high, w, top - high, thick, C.wall);

/** A red strip along the top of a wall, so that nobody walks over it. Same numbers as the wall's box. */
const cap = (p, forward, right, up, w, l) => p.zone(undefined, forward, w + 0.6, 0.5, l + 0.6, { ...laser }, right, up);

/** A long jump needs a run-up forwards or the moment after another long jump. In this hidden zone on the ground, l metres long around z, it is always that moment. */
const afterLongJump = (z, l, more = {}) => ({ at: [0, 0.4, z], size: [8, 0.8, l], zone: true, hidden: true, rules: [{ form: 'action', if: ['standing'], name: 'long jump', priority: 1, ...more }, { form: 'action', slot: 'end', if: ['standing'], name: 'long jump', end: true }] });

const levels = [];
const add = (...a) => levels.push(puzzle(...a));

// ---------------------------------------------------------------- 1: which trick fits?
{ const p = path(8).floor(0, 14, 8, C.b); p.floor(10.5, 9, 8, C.d).goal(8, 5, 3, 3);
  add('gap', 'one', 'Too far', 'Your best jump covers seven metres. This gap has ten and a half.', ['base'], ['wallrun-momentum', 'double-jump-titanfall-2', 'coil-mirrors-edge'], ['double-jump-titanfall-2'], p, { tip: 'Time in the air is distance. What gives you more of it?' }); }
{ const p = path(8).floor(0, 14, 10, C.b).box(0, 0, -8, 10, 14.5, 10, C.wall); p.go(5, 0, 6.5).via(1, 4).goal(10, 5, 8, 1);
  add('wall', 'one', 'The tall wall', 'Six and a half metres, straight up.', ['base'], ['wallrun-momentum', 'roll-odyssey', 'wall-climb-celeste'], ['wall-climb-celeste'], p, { tip: 'Hold F at the wall and press forward.' }); }
{ const p = path(8).floor(0, 14, 7, C.b).box(11, 3.6, -8, 1, 18, 34, C.wall); cap(p, 11, 3.6, 10, 1, 34); p.floor(20, 9, 7, C.d).goal(7, 5, 3, 3);
  add('side', 'one', 'No floor', 'Twenty metres of nothing, with a wall beside it.', ['base'], ['ground-dash', 'wallrun-momentum', 'roll-odyssey'], ['wallrun-momentum'], p, { tip: 'The wall is the floor.' }); }
{ const p = path(6).floor(0, 10, 10, C.b); hole(p, 13, 6, 9.5, 16); p.floor(13.5, 8, 10, C.d, { up: 6 }).goal(10, 5, 3, 3);
  add('window', 'one', 'The window', 'The opening is six metres up, on the other side of the gap.', ['base'], ['charge-jump', 'bullet-jump', 'wallrun-momentum'], ['bullet-jump'], p, { tip: 'You fly to where you look.' }); }
{ const p = path(8).floor(0, 14, 8, C.b).box(22, 0, 15, 10, 5, 14, C.wall); p.floor(40, 14, 12, C.d, { up: -2 }).goal(12, 5, 5, 5);
  add('swing', 'one', 'Nothing but a ceiling', 'Forty metres across, and one block hanging above the middle.', ['base'], ['glider', 'rope-swing', 'double-jump-titanfall-2'], ['rope-swing'], p, { tip: 'Hold F while you look at the block. Let go on the way up.' }); }
{ const p = path(4).floor(0, 7, 8, C.b).down(40, 8, 15, C.c); p.floor(21, 14, 12, C.d, { up: -6 }).goal(12, 5, 5, 5);
  add('hill', 'one', 'Use the hill', 'You run ten metres per second. The hill has more to give.', ['base'], ['double-jump-titanfall-2', 'turn-dash-warsow', 'oil-slide-ultrakill'], ['oil-slide-ultrakill'], p, { tip: 'Running holds you back at running speed, even downhill. Something has to switch the running off.' }); }

// ---------------------------------------------------------------- 2: the trick is given, its number is not
{ const p = path(4).floor(0, 100, 14, C.b); p.floor(38, 40, 20, C.d).goal(20, 6, 20, 14);
  add('cap', 'tune', 'A cap with a direction', 'The game pushes you back whenever you hop too fast. Turn the direction of that push.', ['base-half-life-2', 'auto-hop'], ['hop-cap'], [{ id: 'hop-cap', edits: { '0.push.rotate': '180 deg' } }], p, { sliders: [{ id: 'hop-cap', path: '0.push.rotate', lo: 0, hi: 180, label: 'Direction of the push', unit: 'deg' }], tip: 'At 180 degrees the push backwards becomes a push forwards. Let go of Shift, so that the cap is low.' }); }
{ const p = path(6).floor(0, 14, 14, C.b).box(3, 0, 0, 14, 25, 6, C.wall).zone(undefined, 2, 14, 0.4, 10, { ...laser }, 0, 32).zone('no-weapons', 0, 14, 21, 20, {}, 0, 11); p.go(3, 0, 25).via(1, 4).goal(14, 5, 6, 0);
  add('blast', 'tune', 'Just enough powder', 'The ledge is 25 metres up. Seven metres above it is a red field, and on the way up your launcher is switched off.', ['base-tf2'], ['rocket-jump-tf2'], [{ id: 'rocket-jump-tf2', strength: 1.5 }], p, { sliders: [{ id: 'rocket-jump-tf2', path: 'strength', lo: 0.5, hi: 3, label: 'Strength of the blast' }], tip: 'Crouched in the air, the same rocket throws you half again as hard.' }); }
{ const p = path(3).floor(0, 5, 8, C.b); p.box(12, 0, 1.65, 8, 9, 24, C.wall); p.floor(0, 24, 8, C.a); p.floor(26, 12, 10, C.d, { up: -4 }).goal(10, 6, 8, 6); p.zone(undefined, 4, 14, 14, 0.5, { ...laser }, 0, -5);
  p.pieces.push(afterLongJump(0, 6)); // so that the player can start the chain from the slide
  add('long-jump', 'tune', 'Backwards', 'You have just landed from a long jump and slide backwards. Every further one multiplies your speed, and only forwards has a limit. Too slow and you fall short, too fast and you hit the red field.', ['base-mario-64'], ['backwards-long-jump'], [{ id: 'backwards-long-jump', edits: { '0.keep': 1.25 } }], p, { sliders: [{ id: 'backwards-long-jump', path: '0.keep', lo: 1, hi: 1.35, start: 1, label: 'Speed kept by each jump' }], spawn: { yaw: 180, speed: -6 }, tip: 'Hold C and S and tap Space under the low ceiling.' }); }

{ const p = path(6).floor(0, 10, 9, C.b); p.pieces.push({ at: [-1.46, 1.5, 0.95], size: [1, 3, 1], ...C.wall }, { at: [2.96, 1.5, 0.95], size: [4, 3, 1], ...C.c, motion: { by: [-2, 0, 0], every: 4, shape: 'triangle' } });
  p.floor(15, 12, 12, C.d, { up: -5 }).goal(12, 5, 8, 6).zone(undefined, 3, 30, 14, 0.5, { ...laser }, 0, -4);
  add('gate', 'tune', 'The gate', 'The gate closes on the nose of your car, and the car is thrown out backwards. How hard is up to you.', ['base-car'], ['gate-launch-gta5'], [{ id: 'gate-launch-gta5', edits: { '0.share': 0.95 } }], p, { body: 'car', camera: 'third person', spawn: { yaw: 180 }, sliders: [{ id: 'gate-launch-gta5', path: '0.share', lo: 0.1, hi: 2, label: 'Share of the overlap that becomes speed' }], tip: 'Do not touch the gas. Common physics engines use about 0.2.' }); }
{ const p = path(4).floor(0, 10, 7, C.b).floor(0, 34, 7, C.a).floor(0, 10, 7, C.d).goal(7, 5, 5, 3);
  p.pieces.push({ at: [0, 0.8, -23], size: [7, 1.6, 32], ...laser }, { at: [0, 6.6, -23], size: [7, 4.8, 32], ...laser }, { at: [4, 4.5, -23], size: [1, 9, 34], ...C.wall }, { at: [-4, 4.5, -23], size: [1, 9, 34], ...C.wall });
  add('hover', 'tune', 'Between the fields', 'One red field on the floor, one under the ceiling, and a gap that is hardly taller than you.', ['base'], ['hover-cushion'], [{ id: 'hover-cushion', edits: { '0.rest': 2.05 } }], p, { sliders: [{ id: 'hover-cushion', path: '0.rest', lo: 0.5, hi: 5, label: 'Height at which the air starts to push', unit: 'm' }], tip: 'Hold the right mouse button to float. Your weight presses the cushion in a little.' }); }
{ const p = path(4).floor(0, 8, 10, C.b).down(60, 10, 22, C.c).floor(0, 4, 10, C.b); p.floor(37, 14, 14, C.d, { up: -4 }).goal(14, 6, 8, 8).zone(undefined, 6, 24, 16, 0.5, { ...laser }, 0, -4);
  add('ski', 'tune', 'Off the slope', 'A jump that goes straight up wastes the hill. A jump that goes away from the hill does not. How far away should it go?', ['base-tribes'], ['skiing-tribes'], [{ id: 'skiing-tribes', edits: { '0.parts.1.add': 7 } }], p, { sliders: [{ id: 'skiing-tribes', path: '0.parts.1.add', lo: 0, hi: 14, label: 'Push away from the slope, in m/s' }], tip: 'Run onto the hill first, then hold Space all the way down.' }); }

// ---------------------------------------------------------------- 3: two tricks that need each other
{ const p = path(6).floor(0, 12, 8, C.b).box(23, 3.6, 5, 1, 16, 40, C.wall); hole(p, 5, 7, 14, 18); p.zone('no-weapons', 27, 40, 40, 42, {}, 0, -12); p.floor(34, 9, 7, C.d, { up: 7 }).goal(7, 5, 3, 3);
  add('up-and-along', 'two', 'Up and along', 'First over the wall, then along the other one.', ['base-tf2'], ['rocket-jump-tf2', 'wallrun-momentum', 'coil-mirrors-edge', 'roll-odyssey'], ['rocket-jump-tf2', 'wallrun-momentum'], p, { slots: 2, tip: 'Speed from a blast is speed for the wall.' }); }
{ const p = path(4).floor(0, 7, 8, C.b).down(40, 8, 15, C.c).floor(0, 6, 8, C.b); p.floor(26, 16, 14, C.d, { up: 1 }).goal(14, 5, 6, 6);
  add('hill-and-jump', 'two', 'Speed times time', 'The gap is longer than the last one, and the other side is higher.', ['base'], ['oil-slide-ultrakill', 'double-jump-titanfall-2', 'coil-mirrors-edge', 'wallrun-momentum'], ['oil-slide-ultrakill', 'double-jump-titanfall-2'], p, { slots: 2, tip: 'How far you fly is your speed times your time in the air. One block gives you the first, another one the second.' }); }

{ const p = path(4).floor(0, 12, 8, C.b).box(5, 0, -1, 5, 1, 6, { kind: 'platform', ...C.c, motion: { by: [0, 0, -30], every: 4, shape: 'triangle' } }).go(23).via(1, 9).go(15); p.floor(22, 12, 10, C.d).goal(10, 5, 5, 4);
  add('train', 'two', 'The last stop', 'The train turns round long before the other side.', ['base'], ['platform-boost', 'double-jump-titanfall-2', 'coil-mirrors-edge', 'wallrun-momentum'], ['platform-boost', 'double-jump-titanfall-2'], p, { slots: 2, tip: 'Jump while the train is still at full speed.' }); }
{ const p = path(3).floor(0, 7, 8, C.b).box(5, 0, -1, 5, 1, 6, { kind: 'platform', ...C.c, motion: { by: [0, 0, -40], every: 4, shape: 'triangle' } }).go(28).via(1, 9).go(20); p.floor(45, 14, 10, C.d, { up: -3 }).goal(10, 5, 5, 4);
  // From z -24 to the far end of the train's way. Were the zone longer, the long jump alone would nearly do: one from the first half of the way lands on the train as it turns, and a second one from there falls short by only two metres.
  // The action ends by itself, so that the train cannot carry it out of the zone.
  p.pieces.push(afterLongJump(-38.5, 29, { longest: 0.02 }));
  add('order', 'two', 'First things first', 'One trick gives you the speed of the train and then cuts it to 19 m/s. The other one multiplies your speed by one and a half, but forwards it has a limit. Both act in the same jump.', ['base'], ['backwards-long-jump', 'platform-jump-galaxy'], ['platform-jump-galaxy', 'backwards-long-jump'], p, { slots: 2, order: true, start: ['backwards-long-jump', 'platform-jump-galaxy'], tip: 'Blocks act from top to bottom. Stand still on the train and look straight back the way you came. Hold C and jump just before it turns round.' }); }
{ const p = path(6).floor(0, 10, 9, C.b); p.pieces.push({ at: [-1.46, 1.5, 0.95], size: [1, 3, 1], ...C.wall }, { at: [2.96, 1.5, 0.95], size: [4, 3, 1], ...C.c, motion: { by: [-2, 0, 0], every: 4, shape: 'triangle' } });
  p.floor(80, 40, 30, C.d, { up: -10 }).goal(30, 6, 30, 20);
  add('flying-car', 'two', 'The flying car', 'Eighty metres to the other side. A gate can throw the car half as far.', ['base-car'], ['gate-launch-gta5-wild', 'glider', 'drift', 'reverse-boost'], ['gate-launch-gta5-wild', 'glider'], p, { slots: 2, body: 'car', camera: 'third person', spawn: { yaw: 180 }, tip: 'Nobody said that gliders are for people only.' }); }
{ const p = path(34).floor(0, 90, 14, C.b); p.zone('no-weapons', 26, 40, 40, 48, {}, 0, -20); p.floor(33, 16, 16, C.d, { up: 2 }).goal(16, 6, 8, 6);
  add('hop-and-blast', 'two', 'Run-up', 'A rocket throws you high. Only you can bring the speed.', ['base', 'auto-hop'], ['strafe-jump-quake-3', 'rocket-jump-quake-3', 'turn-dash-warsow', 'coil-mirrors-edge'], ['strafe-jump-quake-3', 'rocket-jump-quake-3'], p, { slots: 2, spawn: { at: [0, 0.01, 30] }, tip: 'First hop with W and a side key, looking a little beside your flight. Save the rocket for the edge.' }); }

// ---------------------------------------------------------------- 4: glitches of the world itself
{ const p = path(4).floor(0, 60, 8, C.b).zone('booster', -20, 8, 3, 30, { rules: [{ form: 'pull', tag: 'boost', slot: 'force', measure: { vec: [0, 0, -1] }, limit: 110, baseBelow: 220 }] }); p.box(0, 0, -20, 60, 34, 0.2, C.wall); cap(p, 0, 0, 14, 60, 0.2); p.floor(0, 12, 8, C.d).goal(8, 5, 6, 3);
  add('thin', 'broken', 'Between two steps', 'A strip that throws you at a wall of twenty centimetres. The game looks at you 120 times per second.', ['base', 'auto-hop'], ['ground-dash', 'tunnelling-morrowind', 'coil-mirrors-edge'], ['tunnelling-morrowind'], p, { tip: 'At a hundred metres per second you are somewhere else at every look, almost a metre further on. If one look finds you in the wall, start a step earlier or later.' }); }
{ const p = path(4).floor(0, 14, 10, C.b).box(0, 0, -20, 60, 34, 0.6, C.wall); cap(p, 0, 0, 14, 60, 0.6); p.floor(0, 12, 10, C.d).goal(10, 5, 5, 3);
  add('load', 'broken', 'Loading', 'For a moment after loading a save, walls are not there yet.', ['base'], ['ground-dash', 'load-wall-clip-oblivion', 'embedded-jump-openmw'], ['load-wall-clip-oblivion'], p, { tip: 'Run at the wall and press L (load) right in front of it.' }); }
{ const p = path(3); p.pieces.push({ at: [0, 5, 0], size: [10, 10, 10], ...C.wall }); p.go(0, 0, 10).via(1, 5).goal(10, 5, 10, 0);
  add('inside', 'broken', 'Built into the wall', 'You start inside a block of stone. The exit is on top.', ['base'], ['wall-climb-celeste', 'embedded-jump-openmw', 'charge-jump'], ['embedded-jump-openmw'], p, { tip: 'Inside something solid you count as standing.' }); }
{ const p = new Path(0, -0.52, 0, 0, 7); p.y = 0; p.floor(0, 14, 14, C.b, { thick: 3 }); p.box(0, 0, -3, 14, 8, 1, C.wall).box(-14, 0, -3, 14, 8, 1, C.wall).box(-7, 7, -3, 1, 8, 15, C.wall).box(-7, -7, -3, 1, 8, 15, C.wall).go(-7, 0, -9); p.pieces.push({ at: [0, -9.5, -3], size: [20, 1, 20], ...C.d }); p.via(1, 6).goal(18, 3, 18, 0);
  add('floor', 'broken', 'Through the floor', 'You start with your feet stuck in a floor three metres thick. There is no door, and the exit is below.', ['base-half-life-2'], ['void-clip-hl2-2009', 'prop-flying-hl2-2004', 'coil-mirrors-edge'], ['void-clip-hl2-2009'], p, { tip: 'Crouching looks for room above you and then below you. If it finds none, you stay where the search ended.' }); }
{ const p = path(5).floor(0, 11, 14, C.b); p.pieces.push({ at: [0, 2.5, 0], size: [3, 3, 3], ...C.c, motion: { by: [18, 0, 0], every: 8, shape: 'pulse', phase: 0.7 } }); p.box(0, 0, -8, 14, 24, 8, C.wall).go(4, 0, 16).via(1, 4).goal(14, 5, 8, 0);
  add('stuck', 'broken', 'Saved up', 'You start inside a stone that slides away every eight seconds. The ledge is sixteen metres up.', ['base-half-life-2'], ['embedded-jump-openmw', 'stuck-launch-hl2-2013', 'charge-jump'], ['stuck-launch-hl2-2013'], p, { tip: 'While you are stuck, nothing takes your speed away. Drop as many grenades as you can.' }); }
{ const p = path(22).floor(0, 60, 60, C.b); p.floor(12, 14, 14, C.d).goal(14, 5, 6, 6);
  add('ghost', 'broken', 'Meet yourself', 'The gap is two hops of an ordinary runner wide. Nobody here can help you, except yourself four seconds ago.', ['base', 'auto-hop'], ['ghost-ride', 'wall-climb-celeste', 'embedded-jump-openmw'], ['ghost-ride'], p, { spawn: { speed: 10 }, hands: { steps: [{ hold: ['jump', 'forward'], view: { of: 'travel', rotate: '-87.8 deg * [dt]' }, for: 3 }, { hold: ['jump', 'forward'], view: { of: 'travel', rotate: '-87.8 deg * [dt]' }, when: [{ if: 'past([distance], 4.1) < 0.3', hold: ['use'] }], for: 14 }] }, tip: 'Hop in a circle that takes just over four seconds, and press F when you are back on your own track.' }); }

export default levels;
