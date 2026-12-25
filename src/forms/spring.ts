/**
 * Spring and push-out: pull or push toward a point, a height, a rail, your own balance, or out of a solid you overlap.
 * The three results are the ones physics engines use: force (penalty method), speed with a largest value
 * (Unity's maxDepenetrationVelocity, https://docs.unity3d.com/ScriptReference/Physics-defaultMaxDepenetrationVelocity.html;
 * Box2D's soft contacts, https://box2d.org/posts/2024/02/solver2d/), and position only.
 */
import { overlaps, SKIN, type Overlap } from '../sim/collide';
import { pow } from '../sim/dmath';
import { add, dot, len, mad, mul, sub, unit, UP, vec, ZERO, type Vec } from '../sim/vec';
import type { Ctx, Rule } from './context';
import { tame } from './formula';
import { forwardOf, middle, reading } from './readings';
import { settings } from './settings';

const aboveGround = reading('above ground'), DOWN = mul(UP, -1);

/** Seconds that a force acts per use; 1 if its amounts are meant per use. */
const acting = (c: Ctx, r: Rule): number => (r.clock === 'tick' ? 1 : c.dt);

export function spring(c: Ctx, r: Rule, k: number): void {
  const b = c.b;
  switch (r.s.target) {
    case 'overlap': for (let i = Math.max(1, Math.round(r.n.rounds!(c))); i > 0; i--) if (!pushOut(c, r, k)) return; return;
    case 'tilt': b.tiltRate += k * acting(c, r) * (-r.n.stiffness!(c) * (b.tilt - r.n.rest!(c)) - r.n.damping!(c) * b.tiltRate); return;
    case 'height': return stretch(c, r, k, aboveGround(c) - r.n.rest!(c), DOWN);
    case 'path': { const q = nearestOnPath(c, r.n.letsGoAt!(c)); if (!q) return; b.anchor = q.at; ride(c, r, k, q); return; }
    case 'held': return hold(c, r, k);
    default: if (b.anchor) { const d = sub(b.anchor, middle(c)); stretch(c, r, k, len(d) - r.n.rest!(c), unit(d)); }
  }
}

/** Bring the held thing to a point in front of the eyes, "rest" metres away. "other" is the share of the push that you feel in return. */
function hold(c: Ctx, r: Rule, k: number): void {
  const b = c.b, q = c.w.bodies[b.held];
  if (!q || b.held <= 0) return;
  const goal = mad(mad(b.p, UP, b.height * 0.85), forwardOf(b.yaw, b.pitch), r.n.rest!(c)), d = sub(goal, middleOf(q)), x = len(d), way = unit(d);
  if (x > r.n.letsGoAt!(c)) { b.held = -1; c.raise('x:drop'); return; }
  const want = r.s.result === 'speed' ? sub(mul(way, Math.min(r.n.largest!(c), (r.n.share!(c) * x) / c.dt)), q.v) : mul(sub(mul(way, r.n.stiffness!(c) * x), mul(q.v, r.n.damping!(c))), acting(c, r));
  q.v = mad(q.v, want, k);
  b.v = mad(b.v, want, (-k * r.n.other!(c) * q.mass) / b.mass);
}
const middleOf = (b: Ctx['b']): Vec => mad(b.p, UP, b.height / 2);

/** x is the stretch: positive pulls along dir, negative pushes back. */
function stretch(c: Ctx, r: Rule, k: number, x: number, dir: Vec): void {
  const b = c.b, n = r.n;
  if ((r.s.acts === 'too far' && x <= 0) || (r.s.acts === 'too close' && x >= 0)) return;
  if (Math.abs(x) > n.letsGoAt!(c)) { b.anchor = null; c.raise('x:snap'); return; }
  const size = Math.max(0, Math.abs(x) - n.dead!(c));
  if (size === 0) return;
  const way = r.d.direction ? r.d.direction(c) : mul(dir, x < 0 ? -1 : 1);
  if (r.s.result === 'position') { b.p = mad(b.p, way, size * k); return; }
  let dv = r.s.result === 'speed' ? Math.max(0, (n.share!(c) * size) / c.dt - dot(b.v, way))
    : tame((n.stiffness!(c) * pow(size, n.power!(c)) * n.factor!(c) - n.damping!(c) * dot(b.v, way)) * acting(c, r));
  dv = Math.min(dv, n.largest!(c)) * k;
  b.v = mad(b.v, way, dv);
  const other = b.held >= 0 ? c.w.bodies[b.held] : undefined, share = n.other!(c);
  if (other && share > 0) other.v = mad(other.v, way, (-dv * share * b.mass) / other.mass);
}

/** The direction of the world that this one follows most. */
const mainAxis = (d: Vec): Vec => { const x = Math.abs(d.x), y = Math.abs(d.y), z = Math.abs(d.z); return x >= y && x >= z ? vec(d.x < 0 ? -1 : 1, 0, 0) : y >= z ? vec(0, d.y < 0 ? -1 : 1, 0) : vec(0, 0, d.z < 0 ? -1 : 1); };
/** From a place on a ruler to the next line ahead. A line closer than a thousandth of a millimetre counts as reached. */
const toNextLine = (at: number, grid: number): number => { const far = grid - (at - grid * Math.floor(at / grid)); return far < 1e-6 ? far + grid : far; };

/** Being squeezed out of solids; false if there was nothing to do. "sum" goes from the deepest overlap only (0) to all of them added (1). */
function pushOut(c: Ctx, r: Rule, k: number): boolean {
  const b = c.b, n = r.n, found = overlaps(c.P.grid, b.p, b.half, b.height, (s) => c.P.pieces[s.piece]?.loose === b.id && b.id > 0);
  if (!found.length) return false;
  found.sort((p, q) => q.depth - p.depth || p.solid.id - q.solid.id);
  const sum = n.sum!(c), list: Overlap[] = sum > 0 ? found : found.slice(0, 1);
  let move = ZERO, speed = ZERO;
  list.forEach((o, i) => {
    const depth = Math.max(0, o.depth - n.dead!(c)), w = i === 0 ? 1 : sum;
    let out = r.d.direction ? r.d.direction(c) : o.out, far = depth;
    if (r.s.snapTo === 'grid line ahead') { out = r.d.direction ? mainAxis(out) : vec(b.v.x < 0 ? -1 : 1, 0, 0); far = toNextLine(dot(b.p, out), n.grid!(c) || 1); } // old tile games move you to the next tile edge
    if (r.s.result === 'position') move = mad(move, out, (far + (depth > 0 && !r.s.snapTo?.startsWith('grid') ? SKIN : 0)) * w * k); // a hair further, so that you touch it from outside
    else if (r.s.result === 'speed') speed = mad(speed, out, Math.min(n.largest!(c), (n.share!(c) * far) / c.dt) * w * k);
    else speed = mad(speed, out, Math.min(n.largest!(c), tame((n.stiffness!(c) * pow(far, n.power!(c)) * n.factor!(c) - n.damping!(c) * dot(b.v, out)) * acting(c, r))) * w * k);
    const other = c.w.bodies.find((q) => q.id === c.P.pieces[o.solid.piece]?.loose);
    if (other && n.other!(c) > 0) other.v = mad(other.v, out, (-n.other!(c) * Math.min(n.largest!(c), (n.share!(c) * depth) / c.dt) * b.mass) / other.mass);
  });
  b.p = add(b.p, move);
  if (len(speed) === 0) return true;
  if (r.s.result === 'speed') { // reach that speed outward, but do not add to speed you already have that way
    const way = unit(speed), gap = Math.max(0, len(speed) - dot(b.v, way)), keep = n.keep!(c);
    b.v = mad(b.v, way, gap * keep);
    if (settings(c, 'clock').n.moving! > 0) b.carry = mad(b.carry, way, gap * (1 - keep)); // being pushed out is your own motion, so it waits while your time stands still
  } else b.v = add(b.v, speed);
  return true;
}

interface OnPath { at: Vec; along: Vec }
/** Nearest point of any rail within reach of the feet. */
function nearestOnPath(c: Ctx, reach: number): OnPath | null {
  let best: OnPath | null = null, bestD = Math.min(reach, 1e3);
  for (const piece of c.P.pieces) if (piece.path) for (let i = 0; i + 1 < piece.path.length; i++) {
    const a = piece.path[i]!, ab = sub(piece.path[i + 1]!, a), at = dot(sub(c.b.p, a), ab) / dot(ab, ab), t = Math.max(0, Math.min(1, at));
    if ((i === 0 && at < 0 && dot(c.b.v, ab) < 0) || (i + 2 === piece.path.length && at > 1 && dot(c.b.v, ab) > 0)) continue; // you have run off its end
    const q = mad(a, ab, t), d = len(sub(q, c.b.p));
    if (d < bestD) { bestD = d; best = { at: q, along: unit(ab) }; }
  }
  return best;
}
/**
 * Stay on the rail: feet on the line. When you get on, all your speed is turned along it. After that only the part along the piece you were on
 * counts, so gravity pays as on a slope without friction, and bends turn your speed without costing any.
 */
function ride(c: Ctx, r: Rule, k: number, q: OnPath): void {
  const b = c.b, m = b.mem, riding = c.now - (m['#rail'] ?? -1e5) <= 1.5 * c.step, before = riding ? vec(m['#rail x'], m['#rail y'], m['#rail z']) : unit(b.v);
  const way = dot(before, q.along) < 0 ? mul(q.along, -1) : q.along, s = dot(b.v, before);
  m['#rail'] = c.now; m['#rail x'] = way.x; m['#rail y'] = way.y; m['#rail z'] = way.z;
  if (r.s.result === 'position') b.p = mad(b.p, sub(q.at, b.p), Math.min(1, k));
  b.v = add(mul(b.v, 1 - Math.min(1, k)), mul(way, s * Math.min(1, k)));
}
