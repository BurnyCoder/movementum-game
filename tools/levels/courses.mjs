/** Timed courses. Each names the stack it was built for ("stack"), the plain rules for the glitchless list, and a route for the solver. */
import { fallLimit, on, Path, sign } from './parts.mjs';

const C = { a: { color: '#5e8bd6' }, b: { color: '#7d8aa3' }, c: { color: '#d6a25e' }, d: { color: '#6db58a' }, e: { color: '#8f7bd6' } };
const course = (id, name, about, stack, glitchless, p, more = {}) => ({ id: `course-${id}`, name, mode: 'speedrun', about, stack: on(...stack), glitchless: on(...glitchless), floor: fallLimit(p.pieces), route: p.route, pieces: p.pieces, spawn: { at: [p.start[0], p.start[1] + 0.01, p.start[2]], yaw: p.start[3] }, ...more });

const hop = (() => {
  const p = new Path(0, 0, 0, 0, 4).sign('Hold Space. Look where you fly, press A or D, not W', 12).floor(0, 14, 10, C.b);
  for (let i = 0; i < 7; i++) p.floor(3.2 + i * 0.35, 3, 5, C.a, { right: i % 2 ? 1.2 : -1.2 });
  p.floor(4, 10, 12, C.b).check(12, 6, 2, 5);
  for (let i = 0; i < 9; i++) p.turn(-9).floor(4.2 + i * 0.25, 3.5, 5, C.a);
  p.floor(5, 10, 14, C.b).check(14, 6, 2, 5);
  for (let i = 0; i < 9; i++) p.turn(10).floor(5.5 + i * 0.3, 4, 5, C.d, { up: i % 3 === 2 ? 0.8 : 0 });
  p.floor(6, 12, 14, C.b).goal(14, 6, 6, 6);
  return course('hop', 'Bunny hop', 'Hop from block to block without losing speed.', ['base-css', 'auto-hop', 'bhop-css'], ['base-css'], p);
})();

/** Five ramps down from a tower, a gap in the middle, five more. Water is replaced by a fall, so a miss costs a restart at the last checkpoint. */
const surf = (() => {
  const p = new Path(0, 90, 0, 0, 4).sign('Hold only A or D, pointing into the ramp. Look along it', 6);
  p.floor(0, 10, 12, C.b, { silent: true }).go(2, 0, -0.5);
  for (let i = 0; i < 5; i++) p.ramp(38, i % 2 ? 2.75 : -2.75).go(44, 0, -6.5);
  p.zone('checkpoint', 0, 60, 60, 3, {}, 0, -25).go(6);
  for (let i = 0; i < 5; i++) p.turn(4).ramp(46, i % 2 ? 2.75 : -2.75).go(54, 0, -6);
  p.go(20, 0, -14).floor(0, 60, 40, C.b).goal(40, 14, 40, 30);
  return course('surf', 'Surf', 'Ride steep ramps down from a tower. Height becomes speed.', ['base-css', 'auto-hop', 'surf-css'], ['base-css'], p);
})();

const rocket = (() => {
  const p = new Path(0, 0, 0, 0, 4).sign('Look down, jump, crouch and click', 12, 4);
  p.floor(0, 18, 16, C.b, { silent: true }).go(0, 0, 6).floor(0, 14, 16, C.a).go(0, 0, 10).floor(0, 14, 16, C.a).check(16, 6, 2, 7);
  p.floor(14, 14, 14, C.d).turn(-40).floor(16, 14, 14, C.d, { up: 4 }).turn(-50).go(0, 0, 12).floor(3, 14, 16, C.a).check(16, 6, 2, 7);
  p.floor(17, 16, 18, C.d, { up: -5 }).go(0, 0, 13).floor(2, 16, 16, C.a).goal(16, 6, 6, 8);
  return course('rocket', 'Rocket jumping', 'Up ledges and over gaps with your own explosions.', ['base-tf2', 'rocket-jump-tf2'], ['base-tf2'], p);
})();
const sticky = (() => {
  const p = new Path(0, 0, 0, 0, 4).sign('Click to place, jump and crouch, second mouse button to set it off', 12, 4);
  p.floor(0, 18, 18, C.b, { silent: true }).go(0, 0, 12).floor(0, 16, 18, C.c).check(18, 6, 2, 8);
  p.floor(24, 16, 16, C.d).turn(60).go(0, 0, 16).floor(0, 16, 16, C.c).check(16, 6, 2, 8);
  p.floor(34, 18, 18, C.d, { up: 2 }).turn(30).go(0, 0, 14).floor(4, 18, 18, C.c).goal(18, 6, 6, 9);
  return course('sticky', 'Sticky jumping', 'Place a bomb, jump, set it off. Higher than rockets, but slower to set up.', ['base-tf2', 'sticky-jump-tf2'], ['base-tf2'], p);
})();

/** A canal road whose gaps can only be crossed with more and more speed. */
const ahop = (() => {
  const p = new Path(0, 0, 0, 0, 4).sign('Sprint, jump, turn round and keep hopping backwards. No W or S', 14, 4);
  p.floor(0, 70, 14, C.b);
  for (const [gap, l] of [[9, 60], [14, 70], [20, 80]]) p.floor(gap, l, 16, C.a);
  p.check(16, 8, 2, 40);
  for (const [gap, l, up] of [[28, 110, 0], [36, 130, 0], [52, 160, -3], [66, 200, -4]]) p.turn(2).floor(gap, l, 24, C.d, { up });
  p.goal(22, 10, 6, 6);
  return course('ahop', 'Accelerated hop', 'The speed cap pushes you backwards. Use it to cross gaps that get wider and wider.', ['base-half-life-2', 'auto-hop', 'back-hop-half-life-2'], ['base-half-life-2'], p);
})();

const parkour = (() => {
  const p = new Path(0, 0, 0, 0, 4).sign('Shift to sprint. Jump at the wall and run along it', 12, 4), wall = (right, l, f = 0) => p.box(f + l / 2, right, -3, 1, 10, l, { tags: ['wall'], color: '#59657a' });
  p.floor(0, 20, 8, C.b); wall(-4.5, 22); p.floor(20, 10, 8, C.a, { right: 0 });
  wall(4.5, 18); p.go(18); wall(-4.5, 20); p.floor(20, 10, 8, C.a).check(8, 6, 2, 5);
  p.down(34, 9, 9, C.d).floor(12, 10, 10, C.a, { up: 1 }).turn(-45); wall(-5.5, 26, 2); p.floor(26, 12, 10, C.a, { up: 1.5 }).turn(-45).check(10, 6, 2, 6);
  p.box(12.5, 0, 0, 10, 5, 1, { tags: ['wall'], color: '#59657a' }).go(12, 0, 5).floor(0, 12, 10, C.a); wall(5.5, 24); p.go(24); wall(-5.5, 24); p.floor(24, 14, 12, C.b).goal(12, 6, 5, 7);
  return course('parkour', 'Parkour', 'Slide, run along walls, kick off, jump again in the air.', ['base-parkour-momentum', 'auto-hop', 'slide-hop-momentum', 'wallrun-momentum', 'wall-kick-momentum', 'air-jump-momentum', 'lurch-momentum', 'scramble-momentum'], ['base-parkour-momentum'], p);
})();

/** Low speed, high precision: ledges at the limit of a normal jump, up a tower. */
const climb = (() => {
  const p = new Path(0, 0, 0, 0, 4).sign('Run up, jump at the edge, crouch in the air', 10, 4);
  p.floor(0, 14, 10, C.b, { silent: true });
  for (let i = 0; i < 6; i++) p.turn(i % 2 ? 25 : -5).floor(2.6 + i * 0.25, 2.6, 2.6, C.e, { up: 1 + (i % 3) * 0.15 });
  p.floor(3, 6, 6, C.b, { up: 1 }).check(6, 5, 2, 3);
  for (let i = 0; i < 8; i++) p.turn(28).floor(3.4 + (i % 4) * 0.3, 2.2, 2.2, C.e, { up: i % 2 ? 1.2 : 0.4 });
  p.floor(3.5, 6, 6, C.b, { up: 1 }).check(6, 5, 2, 3);
  for (let i = 0; i < 5; i++) p.turn(-30).floor(4.4 + i * 0.12, 2, 2, C.c);
  p.floor(4, 7, 7, C.b, { up: 1.1 }).goal(7, 5, 4, 3);
  return course('climb', 'Climb', 'Slow and exact: long jumps between small blocks, up a tower.', ['base-css', 'air-strafe-css'], ['base-css'], p);
})();

/** A road made of short overlapping plates, so that curves have no holes. */
const road = (p, length, width, bend = 0, more = {}, rise = 0) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(bend) / 7.5, rise ? 1 : 0))), l = length / n; for (let i = 0; i < n; i++) { p.turn(bend / n / 2); const [x, z] = p.ahead(l / 2); p.pieces.push({ at: [x, p.y - 0.5, z], size: [width, 1, l + (bend ? Math.abs(Math.tan((bend / n / 2) * Math.PI / 180)) * width + 0.2 : 0)], yaw: p.heading, color: '#56627a', ...more }); p.go(l).turn(bend / n / 2); if (i % 2 === 1 || i === n - 1) p.via(1, width * 0.8); } return p; };
const pad = (p, tag, forward, w = 6, l = 8, right = 0) => p.box(forward, right, 0, w, 1.5, l, { zone: true, tags: [tag], color: '#ffcf40' });

const car = (() => {
  const p = new Path(0, 0, 0, 0, 10).sign('W gas, A and D steer. Tap S in a curve to drift', 20, 5);
  road(p, 160, 18); pad(p, 'turbo', -60); road(p, 150, 20, -90); road(p, 180, 18); pad(p, 'turbo', -150, 8); road(p, 200, 22, 100).check(22, 8, 3, 2);
  road(p, 260, 18); pad(p, 'turbo', -220, 8); pad(p, 'turbo', -120, 8); p.down(40, 18, -7, { color: '#56627a' }).go(46, 0, -6); road(p, 200, 26); road(p, 260, 24, -120); road(p, 220, 18).goal(20, 8, 4, 8);
  return course('car', 'Stadium car', 'Full gas, drifts and turbo pads, and one jump.', ['base-trackmania', 'tm-drift', 'tm-speedslide', 'tm-turbo'], ['base-trackmania'], p, { camera: 'third person' });
})();
const kart = (() => {
  const p = new Path(0, 0, 0, 0, 6).sign('Hold Space and steer to drift. Rock the steering, let go: boost', 16, 5);
  road(p, 90, 14); road(p, 70, 16, 90); road(p, 60, 14); road(p, 80, 16, 110); road(p, 70, 14).check(14, 6, 3, 2);
  road(p, 70, 16, -80); road(p, 50, 14); road(p, 60, 16, -70); road(p, 120, 14); road(p, 80, 16, 60); road(p, 70, 14).goal(14, 6, 3, 6);
  return course('kart', 'Kart snaking', 'Drift left, drift right, even on the straights: every drift ends in a boost.', ['base-mkds', 'mkds-snaking'], ['base-mkds'], p);
})();

/** Gates in the air. The plane must dive for speed and climb without stalling. */
const plane = (() => {
  const p = new Path(0, 120, 0), gates = [[90, 0, -30], [120, -35, -40], [130, 40, 25], [140, 30, 30], [150, -40, -45], [140, -30, 20], [130, 45, -20], [160, 0, 10]];
  gates.forEach(([f, t, u], i) => { p.turn(t).go(f, 0, u); const last = i === gates.length - 1, key = i % 3 === 2 && !last ? 'checkpoint' : last ? 'goal' : null; if (key) p.zone(key, 0, 22, 22, 4, {}, 0, -11); for (const [x, y, w, h] of [[-12, -12, 1.5, 24], [12, -12, 1.5, 24], [0, 11, 25, 1.5], [0, -12.5, 25, 1.5]]) p.box(0, x, y, w, h, 1.5, { color: last ? '#35d07f' : '#ffd166', tags: ['wall'] }); if (!last) p.via(0, 11); });
  p.pieces.push({ at: [0, -1, 0], size: [3000, 2, 3000], color: '#4f7a5b' });
  // The sign hangs right after the start. It is the last piece all the same: pieces are known by their number, and the stored runs count on it.
  p.pieces.push(sign('W gives thrust, the mouse steers. Dive for speed, climb to turn it back into height', 0, 126, -30));
  return course('plane', 'Air race', 'Through the gates: dive for speed, climb for height.', ['base-plane'], ['base-plane'], p, { spawn: { at: [0, 120, 0], yaw: 0, speed: 40 } });
})();

/** Side view: everything happens in one plane, to the right. */
const dash2d = (() => {
  const p = new Path(0, 0, 0, -90, 3).sign('D runs, Space jumps, E dashes toward the keys you hold', 8, 5);
  p.floor(0, 16, 6, C.b, { silent: true });
  for (let i = 0; i < 5; i++) p.floor(4 + i, 5, 6, C.a, { up: i % 2 ? 1.2 : 0 });
  p.go(0.5).box(0, 0, -6, 6, 11, 1, C.c).box(5, 0, 0, 6, 12, 1, C.c).go(0.5, 0, 5).floor(5.2, 8, 6, C.b, { up: 4 }).check(6, 6, 2, 4);
  for (let i = 0; i < 5; i++) p.floor(9 + i * 0.8, 4, 6, C.d, { up: i % 2 ? 1.5 : -1 });
  p.down(26, 6, 9, C.d).floor(14, 8, 6, C.b).check(6, 6, 2, 4).floor(12, 5, 6, C.a, { up: 2 }).floor(13, 12, 6, C.b).goal(6, 6, 4, 6);
  return course('dash', 'Dash', 'Seen from the side: jump, dash, and dash again after every landing.', ['base-2d', 'dash'], ['base-2d'], p);
})();

/** Fewer, wider ramps that turn away from you. The gates hang in the air between them, so you have to leave each ramp at the right height. */
const trickSurf = (() => {
  const p = new Path(0, 120, 0, 0, 4).sign('Hold only the side key that points into the ramp. Fly through the gates', 6);
  p.floor(0, 10, 12, C.b, { silent: true }).go(2, 0, -0.5);
  [[0, 40], [16, 44], [-30, 48], [36, 52], [-30, 56], [20, 60]].forEach(([bend, l], i) => {
    p.turn(bend).ramp(l, i % 2 ? 3 : -3, {}, 13, 11, 9).go(l + 8, 0, -7);
    if (i % 2 === 1 && i < 5) p.zone('checkpoint', 2, 30, 34, 3, {}, 0, -20).go(4);
  });
  p.go(24, 0, -16).floor(0, 70, 50, C.b).goal(50, 16, 50, 34);
  return course('trick-surf', 'Trick surf', 'Ramps that turn away from each other. Leave one so that you land on the next.', ['base-trick-surf', 'auto-hop'], ['base-trick-surf'], p);
})();

/** Every ledge is far above a normal jump. The grenade does no damage and multiplies the speed you already have. */
const conc = (() => {
  const p = new Path(0, 0, 0, 0, 6).sign('Hold F for almost four seconds, run, and jump just before it goes off in your hand', 26, 5);
  p.floor(0, 60, 16, C.b, { silent: true }).floor(26, 50, 18, C.c, { up: 5 }).check(18, 8, 2, 44);
  p.turn(-35).floor(34, 60, 20, C.d, { up: 7 }).check(20, 8, 2, 54);
  p.turn(50).floor(46, 40, 24, C.c, { up: 6 }).goal(24, 10, 8, 26);
  return course('conc', 'Concussion', 'A grenade that hurts nobody and throws you as far as you were already going.', ['base-fortress-forever', 'conc-held-fortress-forever'], ['base-fortress-forever'], p, { limit: 40 });
})();

const defrag = (() => {
  const p = new Path(0, 0, 0, 0, 6).sign('Hop with W and a side key. The rocket is for the walls', 16, 4);
  p.floor(0, 34, 14, C.b);
  for (let i = 0; i < 4; i++) p.turn(i % 2 ? 10 : -10).floor(8 + i, 12, 14, C.a);
  p.go(0, 0, 2.4).floor(1.2, 10, 14, C.c, {}, { thick: 3 }).go(0, 0, 7.5).floor(0, 16, 14, C.b, {}, { thick: 8 }).check(14, 8, 2, 8);
  p.turn(40).floor(10, 40, 14, { ...C.d, kind: 'ice', color: '#9fdcff' });
  for (let i = 0; i < 4; i++) p.turn(i % 2 ? -12 : 12).floor(12 + i * 1.5, 14, 16, C.a, { up: i === 2 ? 1 : 0 });
  p.go(0, 0, 9).floor(2, 16, 18, C.b, {}, { thick: 10 }).goal(18, 8, 5, 6);
  return course('defrag', 'Defrag', 'Strafe jumps, double jumps, ice and a rocket launcher.', ['base-cpm', 'auto-hop', 'air-control-cpm', 'double-jump-cpm', 'rocket-jump-cpm'], ['base-cpm'], p, { limit: 45 });
})();

/** Seen from the side: hills that are too steep to run up. Speed has to come from rolling down or from winding up on the spot. */
const hills = (() => {
  const p = new Path(0, 40, 0, -90, 3).sign('D runs. Stand still, hold S and tap Space, let go: spin dash. Hold S on the way down: roll', 10, 6), W = 6, up = (l, h) => p.down(l, W, -h, C.d), down = (l, h) => p.down(l, W, h, C.a);
  p.floor(0, 24, W, C.b); up(14, 6); p.floor(0, 6, W, C.b); down(30, 12); p.floor(0, 10, W, C.b); up(20, 9); p.floor(14, 12, W, C.b, { up: 1 }).check(W, 10, 2, 6);
  down(44, 18); p.floor(0, 8, W, C.b); up(16, 8); p.floor(26, 20, W, C.b, { up: 2 }).check(W, 10, 2, 12);
  up(24, 14); p.floor(0, 6, W, C.b); down(60, 26); p.floor(0, 10, W, C.b); up(10, 5); p.floor(44, 30, W, C.b, { up: 0 }).goal(W, 12, 6, 12);
  return course('hills', 'Hills', 'Seen from the side: wind up, roll down, and let the hills do the work.', ['base-sonic-2', 'roll-sonic-2', 'slope-jump-sonic', 'spindash-sonic-2', 'air-limit-sonic'], ['base-sonic-2'], p, { limit: 60 });
})();

/** Being stuck is the engine: blasts add up while a stone holds you, and the floor lets you through if you ask it often enough. */
const stuck = (() => {
  const p = new Path(0, 0, 0, 0, 6).sign('Jump into the moving stone, then click five times. It leaves you with everything you saved', 10, 5);
  p.floor(0, 24, 16, C.b, { silent: true });
  p.pieces.push({ at: [0, 1.6, -9], size: [3, 3, 3], color: '#d6a25e', motion: { by: [90, 0, 0], every: 8, shape: 'pulse', phase: 0.3 } });
  p.go(0, 0, 14).floor(0, 18, 16, C.c, {}, { thick: 14 }).check(16, 8, 2, 10);
  p.box(6, 0, 0, 16, 7, 8, { ...C.e, tags: ['wall'] }).sign('Nothing here lets you pass. Loading a save makes walls soft for a moment: press L while you run', 1, 9).go(14).floor(0, 14, 16, C.c).check(16, 6, 2, 6);
  p.go(0, 0, -9).floor(10, 20, 16, C.d).goal(16, 6, 5, 8);
  return course('stuck', 'Out of bounds', 'Get stuck, collect explosions, leave with all of them. Then walk through a wall.', ['base-half-life-2', 'stuck-launch-hl2-2013', 'load-wall-clip-oblivion'], ['base-half-life-2'], p, { limit: 45 });
})();

/** One course for a stack from five games: each part suits another trick, and the fast line uses two at a time. */
const mixed = (() => {
  const p = new Path(0, 60, 0, 0, 6).sign('Hop, slide, rocket, wall, rope. Any order, all at once', 14, 5);
  p.floor(0, 30, 12, C.b); for (let i = 0; i < 4; i++) p.turn(8).floor(6 + i, 9, 9, C.a);
  p.down(50, 14, 20, C.d).floor(0, 16, 14, C.b).check(14, 8, 2, 10).floor(26, 14, 14, C.b, { up: 3 });
  p.go(0, 0, 9).floor(1, 14, 14, C.c, {}, { thick: 10 }).check(14, 8, 2, 7);
  p.box(15, -6, -4, 1, 14, 28, { ...C.e, tags: ['wall'] }).go(30, 0).box(12, 6, -4, 1, 14, 26, { ...C.e, tags: ['wall'] }).floor(26, 12, 12, C.b).check(12, 8, 2, 6);
  p.box(24, 0, 14, 5, 5, 5, C.c).box(58, 0, 12, 5, 5, 5, C.c).floor(80, 22, 20, C.b, { up: -6 }).goal(20, 10, 6, 10);
  return course('mixed', 'Everything at once', 'Hop, slide, rocket, wall and rope, from five different games in one stack.', ['base', 'bhop', 'oil-slide-ultrakill', 'rocket-jump-tf2', 'wallrun-momentum', 'rope-swing'], ['base'], p, { limit: 60 });
})();
export default [hop, surf, trickSurf, rocket, sticky, conc, defrag, ahop, parkour, climb, car, kart, plane, dash2d, hills, stuck, mixed];
