/** Small helpers for writing levels: each returns plain piece data. Sizes and places in metres; x right, y up, -z forward. */
const r = (v) => Math.round(v * 1000) / 1000;
/** A box given by its top surface: the middle of the top, width, length and thickness. */
export const slab = (x, top, z, w, l, more = {}, thick = 1) => ({ at: [r(x), r(top - thick / 2), r(z)], size: [w, thick, l], ...more });
export const wall = (x, bottom, z, w, h, l, more = {}) => ({ at: [r(x), r(bottom + h / 2), r(z)], size: [w, h, l], tags: ['wall'], ...more });
export const zone = (kind, x, bottom, z, w, h, l, more = {}) => ({ kind, at: [r(x), r(bottom + h / 2), r(z)], size: [w, h, l], ...more });
/** A ramp you slide along: ridge on top, steeper than you can stand on. The ridge points along yaw. */
export const surfRamp = (x, ridge, z, length, more = {}, w = 11, h = 9) => ({ shape: 'roof', at: [r(x), r(ridge - h / 2), r(z)], size: [w, h, length], tags: ['steep'], ...more });
/** A slope that goes down along -z, from one height to another. */
export const slope = (x, from, z, w, l, drop, more = {}) => { const a = Math.atan2(drop, l), len = Math.hypot(drop, l); return { at: [r(x), r(from - drop / 2 - Math.cos(a) * 0.5), r(z - l / 2 - Math.sin(a) * 0.5)], size: [w, 1, r(len)], pitch: r((-a * 180) / Math.PI), ...more }; };
export const sign = (text, x, y, z) => ({ at: [r(x), r(y), r(z)], size: [0.2, 0.2, 0.2], zone: true, label: text });
export const tell = (hint, x, bottom, z, w, h, l, more = {}) => ({ zone: true, color: '#3b4a6b', at: [r(x), r(bottom + h / 2), r(z)], size: [w, h, l], hint, ...more });
/** A thin red field: touching it counts as a fall. */
export const laser = { zone: true, color: '#ff4d6d', tags: ['deadly'], rules: [{ form: 'memory', when: 'enter', name: 'lost', add: 1, then: ['x:void'] }] };
export const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();

/** Tricks at their original strength. */
export const on = (...ids) => ids.map((id) => ({ id, strength: 1 }));
/**
 * Builds a course by walking along it: every part starts where the last one ended, in the current direction. Collects the pieces and the route.
 * Heading 0 points along -z, positive turns left, like the view angle of the game.
 */
export class Path {
  pieces = []; route = [];
  /** The path starts under the player; "back" metres of the first floor may lie behind. */
  constructor(x = 0, y = 0, z = 0, heading = 0, back = 0) { Object.assign(this, { x, y, z, heading, start: [x, y, z, heading] }); this.go(-back); }
  get dir() { const a = (this.heading * Math.PI) / 180; return [-Math.sin(a), -Math.cos(a)]; }
  /** A place some metres ahead and to the right. */
  ahead(forward, right = 0) { const [dx, dz] = this.dir; return [r(this.x + dx * forward - dz * right), r(this.z + dz * forward + dx * right)]; }
  go(forward, right = 0, up = 0) { [this.x, this.z] = this.ahead(forward, right); this.y = r(this.y + up); return this; }
  turn(degrees) { this.heading += degrees; return this; }
  add(...p) { this.pieces.push(...p.flat()); return this; }
  /** A point of the route here: height above the ground, and how close counts. */
  via(up = 1, near = 5) { this.route.push([r(this.x), r(this.y + up), r(this.z), near]); return this; }
  /** A flat piece of ground, after a gap, which may be higher or lower and to the side. */
  floor(gap, length, width, more = {}, { up = 0, right = 0, thick = 1, near = Math.max(3, width / 2), silent = false } = {}) {
    this.go(gap + length / 2, right, up);
    this.pieces.push({ at: [r(this.x), r(this.y - thick / 2), r(this.z)], size: [width, thick, length], ...(this.heading ? { yaw: this.heading } : {}), ...more });
    if (!silent) this.via(1, near);
    return this.go(length / 2);
  }
  /** Ground that falls (or rises, with a negative drop) while you go forward. */
  down(length, width, drop, more = {}, near = 6) {
    const a = Math.atan2(drop, length), [mx, mz] = this.ahead(length / 2 - Math.sin(a) * 0.5), l = Math.hypot(drop, length);
    this.pieces.push({ at: [mx, r(this.y - drop / 2 - Math.cos(a) * 0.5), mz], size: [width, 1, r(l)], pitch: r((-a * 180) / Math.PI), ...(this.heading ? { yaw: this.heading } : {}), ...more });
    this.go(length / 2, 0, -drop / 2).via(1, near);
    return this.go(length / 2, 0, -drop / 2);
  }
  /** A box beside, above or on the way, placed relative to here: its lower middle is forward, right and up from the current place. */
  box(forward, right, up, w, h, l, more = {}) {
    const [x, z] = this.ahead(forward, right);
    this.pieces.push({ at: [x, r(this.y + up + h / 2), z], size: [w, h, l], ...(this.heading ? { yaw: this.heading } : {}), ...more });
    return this;
  }
  zone(kind, forward, w, h, l, more = {}, right = 0, up = 0) { return this.box(forward, right, up, w, h, l, { kind, ...more }); }
  check(w = 10, h = 6, l = 2, back = 0) { this.zone('checkpoint', -back, w, h, l); const [x, z] = this.ahead(-back); this.route.push([x, r(this.y + 1), z, 4]); return this; }
  goal(w = 10, h = 6, l = 3, back = 0) { return this.zone('goal', -back, w, h, l); }
  sign(text, forward = 0, up = 3, right = 0) { const [x, z] = this.ahead(forward, right); this.pieces.push(sign(text, x, this.y + up, z)); return this; }
  /** A ramp to slide along, ridge towards the heading; right moves it beside the way. */
  ramp(length, right = 0, more = {}, w = 11, h = 9, near = 7) {
    const [x, z] = this.ahead(length / 2, right), side = right > 0 ? -1 : 1;
    this.pieces.push({ shape: 'roof', at: [x, r(this.y - h / 2), z], size: [w, h, length], tags: ['steep'], ...(this.heading ? { yaw: this.heading } : {}), ...more });
    const [px, pz] = this.ahead(length * 0.75, right + (right ? side * w * 0.25 : w * 0.25));
    this.route.push([px, r(this.y - h * 0.5), pz, near]);
    return this;
  }
}

/** Falling this far below the lowest piece of a level puts you back. */
export const fallLimit = (pieces) => Math.floor(Math.min(...pieces.map((q) => q.at[1] - (q.size?.[1] ?? 0) / 2)) - 8);
