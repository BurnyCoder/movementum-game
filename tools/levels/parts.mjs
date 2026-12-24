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
export const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
