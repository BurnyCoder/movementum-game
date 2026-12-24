/** Timed courses. Each names the stack it was built for ("stack"), the plain rules for the glitchless list, and a route for the solver. */
import { on, Path } from './parts.mjs';

const C = { a: { color: '#5e8bd6' }, b: { color: '#7d8aa3' }, c: { color: '#d6a25e' }, d: { color: '#6db58a' }, e: { color: '#8f7bd6' } };
const course = (id, name, about, stack, glitchless, p, more = {}) => ({ id: `course-${id}`, name, mode: 'speedrun', about, stack: on(...stack), glitchless: on(...glitchless), floor: -14, route: p.route, pieces: p.pieces, spawn: { at: [0, 0.01, 0], yaw: 0 }, ...more });

const hop = (() => {
  const p = new Path(0, 0, 4).sign('Hold Space. Look where you fly, press A or D, not W', 12).floor(0, 14, 10, C.b);
  for (let i = 0; i < 7; i++) p.floor(3.2 + i * 0.35, 3, 5, C.a, { right: i % 2 ? 1.2 : -1.2 });
  p.floor(4, 10, 12, C.b).check(12, 6, 2, 5);
  for (let i = 0; i < 9; i++) p.turn(-9).floor(4.2 + i * 0.25, 3.5, 5, C.a);
  p.floor(5, 10, 14, C.b).check(14, 6, 2, 5);
  for (let i = 0; i < 9; i++) p.turn(10).floor(5.5 + i * 0.3, 4, 5, C.d, { up: i % 3 === 2 ? 0.8 : 0 });
  p.floor(6, 12, 14, C.b).goal(14, 6, 6, 6);
  return course('hop', 'Bunny hop', 'Hop from block to block without losing speed.', ['base-css', 'auto-hop', 'bhop-css'], ['base-css'], p);
})();
export default [hop];
