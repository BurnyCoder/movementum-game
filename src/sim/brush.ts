/**
 * Convex solids ("brushes"). A brush is a convex polygon pushed along a line, then rotated and placed. Boxes, ramps, wedges,
 * and the segments of loops, half-pipes and tubes are all made this way.
 *
 * Moving a box through a brush is turned into moving a point through a slightly larger brush: every plane is pushed out by the
 * reach of the box in that direction. That alone leaves invisible overhangs at sharp edges, so extra "bevel" planes are added,
 * as Quake III's map compiler does (AddBrushBevels, https://github.com/id-Software/Quake-III-Arena, read, not copied).
 */
import { cos, sin } from './dmath';
import { add, cross, dot, len, mul, sub, unit, vec, type Vec } from './vec';

export interface Plane { n: Vec; d: number }
export interface Brush {
  id: number;
  /** Real faces first, then bevel planes. Inside means n . p <= d for all of them. */
  planes: Plane[];
  faces: Vec[][];
  min: Vec; max: Vec;
}
export interface BrushShape {
  /** Corner points of the convex outline, counter-clockwise, in the local x-y plane. */
  outline: [number, number][];
  /** Length along local z; the outline sits in the middle. */
  depth: number;
  at: [number, number, number];
  /** Rotations in radians: about y, then about the local x, then about the local z. */
  yaw?: number; pitch?: number; roll?: number;
}

/** Rotate by roll (z), pitch (x), yaw (y), in that order. */
export function rotate(p: Vec, yaw = 0, pitch = 0, roll = 0): Vec {
  let { x, y, z } = p;
  if (roll) { const c = cos(roll), s = sin(roll); [x, y] = [x * c - y * s, x * s + y * c]; }
  if (pitch) { const c = cos(pitch), s = sin(pitch); [y, z] = [y * c - z * s, y * s + z * c]; }
  if (yaw) { const c = cos(yaw), s = sin(yaw); [x, z] = [x * c + z * s, -x * s + z * c]; }
  return { x, y, z };
}

export function makeBrush(id: number, s: BrushShape): Brush {
  const at = vec(...s.at), place = (x: number, y: number, z: number): Vec => add(rotate(vec(x, y, z), s.yaw, s.pitch, s.roll), at);
  const h = s.depth / 2, n = s.outline.length;
  const front = s.outline.map(([x, y]) => place(x, y, h)), back = s.outline.map(([x, y]) => place(x, y, -h));
  const faces: Vec[][] = [front, [...back].reverse()];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; faces.push([front[i]!, back[i]!, back[j]!, front[j]!]); }
  const points = [...front, ...back];
  const planes: Plane[] = faces.map((f) => { const nrm = unit(cross(sub(f[1]!, f[0]!), sub(f[2]!, f[0]!))); return { n: nrm, d: dot(nrm, f[0]!) }; });
  addBevels(planes, faces, points);
  return { id, planes, faces, min: bound(points, Math.min), max: bound(points, Math.max) };
}

const bound = (ps: Vec[], f: (...v: number[]) => number): Vec => vec(f(...ps.map((p) => p.x)), f(...ps.map((p) => p.y)), f(...ps.map((p) => p.z)));

/** Adds the six axis planes and, for every edge, the planes square to the edge and an axis, if the whole brush lies behind them. */
function addBevels(planes: Plane[], faces: Vec[][], points: Vec[]): void {
  const axes = [vec(1), vec(0, 1), vec(0, 0, 1)];
  const tryPlane = (nrm: Vec): void => {
    if (len(nrm) < 1e-6) return;
    const nn = unit(nrm), d = Math.max(...points.map((p) => dot(nn, p)));
    if (!planes.some((q) => dot(q.n, nn) > 0.99999)) planes.push({ n: nn, d });
  };
  for (const a of axes) { tryPlane(a); tryPlane(mul(a, -1)); }
  for (const f of faces) for (let i = 0; i < f.length; i++) {
    const e = unit(sub(f[(i + 1) % f.length]!, f[i]!));
    for (const a of axes) for (const side of [1, -1]) {
      const nrm = mul(cross(e, a), side);
      if (len(nrm) < 1e-3) continue;
      const nn = unit(nrm), here = dot(nn, f[i]!);
      if (points.every((p) => dot(nn, p) <= here + 1e-6)) tryPlane(nn);
    }
  }
}

/** Shorthand outlines used by level data. All sizes in metres, measured from the piece's centre. */
export const outlines = {
  box: (w: number, h: number): [number, number][] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]],
  /** Right-angled ramp rising toward +x. */
  wedge: (w: number, h: number): [number, number][] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2]],
  /** Roof shape: the two sides of a surf ramp. */
  roof: (w: number, h: number): [number, number][] => [[-w / 2, -h / 2], [w / 2, -h / 2], [0, h / 2]],
};
