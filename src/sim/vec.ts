/** Small 3D vector helpers. Axes: x right, y up, z toward the viewer, as in three.js. Every function returns a new vector. */
export interface Vec { x: number; y: number; z: number }

export const vec = (x = 0, y = 0, z = 0): Vec => ({ x, y, z });
export const copy = (a: Vec): Vec => ({ x: a.x, y: a.y, z: a.z });
export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mul = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k, z: a.z * k });
/** a + k b */
export const mad = (a: Vec, b: Vec, k: number): Vec => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
export const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: Vec, b: Vec): Vec => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const len = (a: Vec): number => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
export const flatLen = (a: Vec): number => Math.sqrt(a.x * a.x + a.z * a.z);
export const flat = (a: Vec): Vec => ({ x: a.x, y: 0, z: a.z });
export const dist = (a: Vec, b: Vec): number => len(sub(a, b));
/** Straight blend: 0 gives a, 1 gives b. */
export const mix = (a: Vec, b: Vec, t: number): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
/** Length 1 in the same direction; the zero vector stays zero, so "no direction" never becomes NaN. */
export function unit(a: Vec): Vec {
  const l = len(a);
  return l > 1e-12 ? { x: a.x / l, y: a.y / l, z: a.z / l } : { x: 0, y: 0, z: 0 };
}
export const isFinite3 = (a: Vec): boolean => Number.isFinite(a.x) && Number.isFinite(a.y) && Number.isFinite(a.z);
export const UP: Vec = Object.freeze({ x: 0, y: 1, z: 0 });
export const ZERO: Vec = Object.freeze({ x: 0, y: 0, z: 0 });
