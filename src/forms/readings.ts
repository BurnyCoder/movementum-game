/** How each reading, direction and fact of the vocabulary is measured in the running world. */
import { atan2, cos, sin, wrapAngle, random as nextRandom, asin, acos } from '../sim/dmath';
import { footSupport, sweep } from '../sim/collide';
import { add, cross, dot, flat, flatLen, len, mad, mix, mul, sub, unit, vec, UP, ZERO, type Vec } from '../sim/vec';
import { rotate } from '../sim/brush';
import { solidOf, type Ctx, type Dir, type Num, type Test } from './context';
import { AXES, EVENTS, FACTS, KEYS, MOVERS, READINGS, type Key } from './vocabulary';

/** Yaw 0 looks along -z and turns left (counter-clockwise seen from above), as in three.js. */
export const forwardOf = (yaw: number, pitch = 0): Vec => { const c = cos(pitch); return vec(-sin(yaw) * c, sin(pitch), -cos(yaw) * c); };
export const rightOf = (yaw: number): Vec => vec(cos(yaw), 0, -sin(yaw));
export const yawOf = (d: Vec): number => atan2(-d.x, -d.z);
export const keyBit = (k: Key): number => 1 << KEYS.indexOf(k);
const held = (c: Ctx, k: Key): boolean => (c.b.keys & keyBit(k)) !== 0;
const angleBetween = (a: Vec, b: Vec): number => { const l = len(a) * len(b); return l < 1e-12 ? 0 : acos(Math.max(-1, Math.min(1, dot(a, b) / l))); };

const AIR: Record<string, (c: Ctx) => number> = {
  'speed': (c) => len(c.b.v),
  'flat speed': (c) => flatLen(c.b.v),
  'up speed': (c) => c.b.v.y,
  'fall speed': (c) => Math.max(0, -c.b.v.y),
  'drive': (c) => (c.P.signed ? c.b.drive : dot(c.b.v, forwardOf(c.b.face))),
  'wish speed': (c) => len(c.b.wish),
  'push so far': (c) => dot(sub(c.b.v, c.b.v0), unit(c.b.v0)),
  'impact speed': (c) => c.b.impact,
  'lost speed': (c) => c.b.lost,
  'real speed': (c) => c.b.moved,
  'speed before': (c) => len(c.b.v0),
  'flat speed before': (c) => flatLen(c.b.v0),
  'giver speed': (c) => len(giverVelocity(c, 'ground')) || len(giverVelocity(c, 'touched')),
  'gravity': (c) => gravityHere(c),
  'dt': (c) => c.dt,
  'time': (c) => c.now,
  'air time': (c) => (c.b.standing ? 0 : c.now - c.b.airSince),
  'ground time': (c) => (c.b.standing ? c.now - c.b.groundSince : 0),
  'stuck time': (c) => (c.b.stuck ? c.now - c.b.stuckSince : 0),
  'height': (c) => c.b.p.y,
  'above ground': (c) => heightAbove(c),
  'fallen': (c) => Math.max(0, c.b.highest - c.b.p.y),
  'depth': (c) => c.b.depth,
  'distance': (c) => (c.b.anchor ? len(sub(c.b.anchor, middle(c))) : 0),
  'travelled': (c) => c.b.travelled,
  'body height': (c) => c.b.height,
  'slope': (c) => (c.b.standing ? c.b.floorN.y : c.b.hitN.y),
  'climb': (c) => slopeTravel(c).y,
  'support': (c) => footSupport(c.P.grid, c.b.p, c.b.half),
  'surface friction': (c) => solidOf(c, c.b.floorSolid)?.friction ?? 1,
  'mass': (c) => c.b.mass,
  'ledge': (c) => ledgeAhead(c),
  'contacts': (c) => c.b.contacts,
  'view to travel': (c) => angleBetween(forwardOf(c.b.yaw), flat(c.b.v)),
  'keys to travel': (c) => angleBetween(flat(c.b.wish), flat(c.b.v)),
  'keys to facing': (c) => angleBetween(flat(c.b.wish), forwardOf(c.b.face)),
  'view to wall': (c) => angleBetween(forwardOf(c.b.yaw), mul(c.b.wallN, -1)),
  'view pitch': (c) => c.b.pitch,
  'slip': (c) => angleBetween(forwardOf(c.b.face), flat(c.b.v)),
  'turn rate': (c) => (c.dt > 0 ? wrapAngle(c.b.yaw - c.b.yawBefore) / c.dt : 0),
  'steer': (c) => Number(held(c, 'right')) - Number(held(c, 'left')),
  'throttle': (c) => Number(held(c, 'forward')) - Number(held(c, 'back')),
  'keys held': (c) => (['forward', 'back', 'left', 'right'] as const).filter((k) => held(c, k)).length,
  'blast distance': (c) => c.b.blastDistance,
  'random': (c) => { const [s, x] = nextRandom(c.w.random); c.w.random = s; return x; },
};

/** All rules that play the part of gravity, added up whether or not they act in this very moment. A gravity rule may itself ask for gravity: then it gets 0. */
let summing = false;
function gravityHere(c: Ctx): number {
  if (summing) return 0;
  summing = true;
  let sum = 0;
  for (const r of c.P.sets[c.b.set]!.gravity) if (r.piece < 0 || c.b.inside.includes(r.piece)) sum -= r.k(c) * r.n.baseBelow!(c) * r.slots.size * (r.d.push ?? r.d.measure ?? (() => ZERO))(c).y;
  summing = false;
  return sum;
}
/** How far below your feet the floor is at a point that far ahead along your motion; at most 5 m. Edge friction and ledge warnings ask for it. */
function dropAhead(c: Ctx, ahead: number): number {
  const at = mad(mad(c.b.p, unit(flat(c.b.v)), ahead), UP, 0.02), t = sweep(c.P.grid, at, vec(0, -5.02, 0), 0.01, 0.02);
  return Math.max(0, t.fraction * 5.02 - 0.02);
}

/** Middle of the body, where ropes attach. */
export const middle = (c: Ctx): Vec => mad(c.b.p, UP, c.b.height / 2);

function heightAbove(c: Ctx): number {
  const t = sweep(c.P.grid, c.b.p, vec(0, -200, 0), c.b.half * 0.9, c.b.height);
  return t.fraction * 200;
}
/** Up, a little forward and down again, like a hand that feels for the top of a wall. */
function ledgeAhead(c: Ctx): number {
  const b = c.b, most = 3, f = forwardOf(b.face), up = most * sweep(c.P.grid, b.p, vec(0, most, 0), b.half, b.height).fraction;
  const top = mad(b.p, UP, up), reach = b.half + 0.3, over = sweep(c.P.grid, top, mul(f, reach), b.half, b.height);
  if (over.solid) return 0;
  const down = sweep(c.P.grid, mad(top, f, reach), vec(0, -up, 0), b.half, b.height), rise = up * (1 - down.fraction);
  return down.solid && down.normal.y > 0.7 && rise > 0.02 ? rise : 0;
}
/** How much of the body's height is inside a zone with this tag: 0.5 in water means up to the hips. */
function shareIn(c: Ctx, tag: string): number {
  let most = 0;
  for (const i of c.b.inside) if (c.P.pieces[i]!.tags.includes(tag)) for (const z of c.P.pieces[i]!.zone) most = Math.max(most, Math.min(z.max.y + z.offset.y, c.b.p.y + c.b.height) - Math.max(z.min.y + z.offset.y, c.b.p.y));
  return Math.max(0, most) / c.b.height;
}
function slopeTravel(c: Ctx): Vec {
  const n = c.b.standing || c.b.airSince === c.now ? c.b.floorN : UP, t = flat(c.b.v); // the jump of this tick still knows its slope
  return unit(mad(t, n, -dot(t, n)));
}
/** Velocity of whatever may carry you. Kept for a moment after contact so that late jumps still profit. */
export function giverVelocity(c: Ctx, who: string): Vec {
  const b = c.b, pace = b.id > 0 ? 1 : c.w.pace; // to you, things and the wind are slowed down with the world; solids already are (syncSolids)
  switch (who) {
    case 'ground': return b.standing ? solidOf(c, b.floorSolid)?.velocity ?? ZERO : b.airSince === c.now && b.giverAt === c.now ? b.giver : ZERO;
    case 'touched': return solidOf(c, b.touched)?.velocity ?? ZERO;
    case 'held': return b.held >= 0 ? mul(c.w.bodies[b.held]?.v ?? ZERO, pace) : ZERO;
    case 'wind': return mul(c.P.wind, pace);
    default: return b.giver;
  }
}

/** Moving things that a speed can be measured against. Any other name there is a direction, and "relativeScale" is its speed. */
export const velocityOf = (who: string): Dir | null => (who in MOVERS ? (c) => giverVelocity(c, who) : null);

const DIRS: Record<string, Dir> = {
  'up': () => UP, 'down': () => vec(0, -1), 'gravity': () => vec(0, -1),
  'view': (c) => forwardOf(c.b.yaw, c.b.pitch),
  'facing': (c) => forwardOf(c.b.face),
  'side': (c) => rightOf(c.b.face),
  'keys': (c) => unit(c.b.wish),
  'travel': (c) => unit(flat(c.b.v)),
  'motion': (c) => unit(c.b.v),
  'beside travel': (c) => { const t = unit(flat(c.b.v)); return vec(t.z, 0, -t.x); },
  'normal': (c) => (c.b.standing ? c.b.floorN : c.b.hitN),
  'wall': (c) => unit(flat(c.b.wallN)),
  'along wall': (c) => { const a = cross(UP, unit(flat(c.b.wallN))), s = dot(a, c.b.v); return s < 0 ? mul(a, -1) : a; },
  'downhill': (c) => { const n = c.b.floorN; return c.b.standing ? unit(vec(n.x * n.y, n.y * n.y - 1, n.z * n.y)) : vec(0, -1); },
  'slope travel': slopeTravel,
  'anchor': (c) => (c.b.anchor ? unit(sub(c.b.anchor, middle(c))) : ZERO),
  'around anchor': (c) => { if (!c.b.anchor) return ZERO; const a = unit(flat(sub(c.b.anchor, middle(c)))); return vec(a.z, 0, -a.x); },
  'blast': (c) => unit(sub(middle(c), c.b.blastFrom)),
  'giver': (c) => unit(c.b.giver),
  'wind': (c) => unit(c.P.wind),
  'old motion': (c) => unit(c.b.v0),
  'exit': (c) => { for (const i of c.b.inside) { const e = c.P.pieces[i]?.exit; if (e) return forwardOf(e.yaw); } return ZERO; },
};

/** Look up a reading by its vocabulary name. */
export function reading(name: string): Num {
  if (AIR[name] && READINGS[name]) return AIR[name]!;
  if (name.startsWith('share in:')) { const tag = name.slice(9); return (c) => shareIn(c, tag); }
  if (name.startsWith('drop ahead:')) { const far = Number(name.slice(11)); if (!(far >= 0)) throw new Error('"drop ahead:" takes a distance in metres'); return (c) => dropAhead(c, far); }
  if (name.startsWith('mem:')) { const k = name.slice(4); return (c) => c.b.mem[k] ?? 0; }
  if (name.startsWith('since:')) { const k = name.slice(6); return (c) => c.now - (c.b.seen[k] ?? -1e5); }
  if (name.startsWith('along ')) { const d = direction(name.slice(6)); return (c) => dot(c.b.v, d(c)); }
  const f = fact(name);
  return (c) => (f(c) ? 1 : 0);
}

/** Look at an earlier moment: the reading is taken from the stored position and velocity of that tick. */
export function history(name: string, how: 'past' | 'mean' | 'low' | 'high', span: Num): Num {
  const f = reading(name);
  const at = (c: Ctx, back: number): number => {
    const h = c.b.past, last = h.length / 6 - 1, i = Math.max(0, last - back) * 6;
    if (last < 0) return f(c);
    const b = { ...c.b, p: vec(h[i], h[i + 1], h[i + 2]), v: vec(h[i + 3], h[i + 4], h[i + 5]) };
    return f({ ...c, b });
  };
  return (c) => {
    const n = Math.max(0, Math.round(span(c) / c.step));
    if (how === 'past') return at(c, n);
    const count = Math.min(n, c.b.past.length / 6 - 1);
    let sum = 0, lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= count; i++) { const x = at(c, i); sum += x; lo = Math.min(lo, x); hi = Math.max(hi, x); }
    return count < 0 ? f(c) : how === 'mean' ? sum / (count + 1) : how === 'low' ? lo : hi;
  };
}

export type DirData = string | { vec: [number, number, number] } | { past: string; ago: number | string }
  | { of: DirData; flat?: boolean; rotate?: number | string; snap?: number; tilt?: number | string; mirror?: DirData }
  | { blend: [DirData, number | string][] };

/** Build a direction from its data form. num turns a number or formula into a function. */
export function direction(d: DirData, num: (x: number | string) => Num = (x) => () => Number(x)): Dir {
  if (typeof d === 'string') {
    if (d.startsWith('-')) { const f = direction(d.slice(1), num); return (c) => mul(f(c), -1); }
    if (!DIRS[d] || !AXES[d]) throw new Error(`Unknown direction "${d}"`);
    return DIRS[d]!;
  }
  if ('vec' in d) { const v = unit(vec(...d.vec)); return () => v; }
  if ('past' in d) {
    const f = direction(d.past, num), ago = num(d.ago);
    return (c) => { const h = c.b.past, i = Math.max(0, h.length / 6 - 1 - Math.round(ago(c) / c.step)) * 6; return h.length ? f({ ...c, b: { ...c.b, p: vec(h[i], h[i + 1], h[i + 2]), v: vec(h[i + 3], h[i + 4], h[i + 5]) } }) : f(c); };
  }
  if ('blend' in d) {
    const parts = d.blend.map(([x, w]) => [direction(x, num), num(w)] as const);
    return (c) => unit(parts.reduce((s, [f, w]) => mad(s, f(c), w(c)), ZERO));
  }
  const f = direction(d.of, num), turn = d.rotate === undefined ? null : num(d.rotate), tilt = d.tilt === undefined ? null : num(d.tilt), mir = d.mirror === undefined ? null : direction(d.mirror, num);
  return (c) => {
    let v = f(c);
    if (d.flat) v = unit(flat(v));
    if (mir) { const n = mir(c); v = mad(v, n, -2 * dot(v, n)); }
    if (turn) v = rotate(v, turn(c));
    if (tilt) { const p = asin(Math.max(-1, Math.min(1, v.y))) + tilt(c); v = forwardOf(yawOf(v), p); }
    if (d.snap && flatLen(v) > 0) { const s = (2 * Math.PI) / d.snap; v = forwardOf(Math.round(yawOf(v) / s) * s); }
    return v;
  };
}

/** Look up a yes/no fact, "!" in front negates it. */
export function fact(name: string): Test {
  if (name.startsWith('!')) { const f = fact(name.slice(1)); return (c) => !f(c); }
  const [head, ...rest] = name.split(':'), arg = rest.join(':');
  if (rest.length) switch (head) {
    case 'key': { const i = KEYS.indexOf(arg as Key); if (i < 0) throw new Error(`Unknown key "${arg}"`); return (c) => (c.b.keys & (1 << i)) !== 0; }
    case 'action': return (c) => c.b.action?.name === arg || arg in c.b.also;
    case 'in': return (c) => c.b.inside.some((i) => c.P.pieces[i]!.tags.includes(arg));
    case 'on': return (c) => c.b.standing && (solidOf(c, c.b.floorSolid)?.tags.includes(arg) ?? false);
  }
  switch (name) {
    case 'standing': return (c) => c.b.standing;
    case 'touching wall': return (c) => c.b.touchWall;
    case 'touching ceiling': return (c) => c.b.touchCeiling;
    case 'stuck': return (c) => c.b.stuck;
    case 'crouched': return (c) => c.b.height < c.b.full - 1e-6;
    case 'holding': return (c) => c.b.held >= 0;
    case 'moving': return (c) => len(c.b.v) > 1e-6;
    case 'rising': return (c) => c.b.v.y > 0;
    case 'falling': return (c) => c.b.v.y < 0;
    case 'keys pressed': return (c) => len(c.b.wish) > 1e-9;
    case 'anchored': return (c) => c.b.anchor !== null;
  }
  throw new Error(`Unknown reading or fact "${name}"${FACTS[name] ? ' (listed but not built)' : ''}`);
}
export const isEvent = (e: string): boolean => e in EVENTS || /^(press|release|enter|leave|start|end|x|throw):/.test(e);
export { add, mix };
