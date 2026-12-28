/**
 * Collision queries: sweeping a box along a line, and asking whether a box overlaps a solid.
 * The sweep keeps the latest entry and earliest exit over all planes of a brush (the clipping method of Quake III's CM_TraceThroughBrush,
 * described at https://github.com/id-Software/Quake-III-Arena; rewritten here from the idea).
 * Bodies are upright boxes whose origin is the middle of the feet. half = half the width, height = full height.
 */
import type { Brush } from './brush';
import { dot, mad, mul, sub, unit, vec, ZERO, type Vec } from './vec';

export interface Solid extends Brush {
  /** Where a moving solid is now, relative to its start, and how fast it moves. */
  offset: Vec; velocity: Vec;
  tags: string[];
  /** Factor on the friction of rules that ask for it. */
  friction: number;
  /** Index into the level's piece list, so that rules can find what they touched. */
  piece: number;
  oneSided: boolean;
}
export interface Trace { fraction: number; normal: Vec; solid: Solid | null; startsInside: boolean }
export interface Overlap { depth: number; out: Vec; solid: Solid }

/** Distance kept from surfaces so that rounding never puts a body inside one (Quake uses 1/32 unit). */
export const SKIN = 0.0008;

/** How far the box reaches past its origin against a plane normal: the smallest n . corner. */
const reach = (n: Vec, half: number, height: number): number => -Math.abs(n.x) * half - Math.abs(n.z) * half + (n.y < 0 ? n.y * height : 0);

/** Grid of cells on the ground plane, so that only nearby solids are tested. */
export class SolidGrid {
  private cells = new Map<number, Solid[]>();
  private large: Solid[] = [];
  moving: Solid[] = [];
  private size = 8;
  private key = (i: number, j: number): number => (i + 32768) * 65536 + (j + 32768);
  add(s: Solid, moves: boolean): void {
    if (moves) { this.moving.push(s); return; }
    const [i0, i1, j0, j1] = [s.min.x, s.max.x, s.min.z, s.max.z].map((v) => Math.floor(v / this.size)) as [number, number, number, number];
    // Very large ones are asked about every time. So are those so far away that counting on by one changes nothing.
    if (!((i1 - i0 + 1) * (j1 - j0 + 1) <= 4096 && [i0, i1, j0, j1].every((x) => Math.abs(x) < 0x7fffffff))) { this.large.push(s); return; }
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = this.key(i, j), c = this.cells.get(k);
      if (c) c.push(s); else this.cells.set(k, [s]);
    }
  }
  /** Calls visit once for every solid whose bounding box meets the given box. */
  near(min: Vec, max: Vec, visit: (s: Solid) => void): void {
    const meets = (s: Solid): boolean => s.min.x + s.offset.x <= max.x && s.max.x + s.offset.x >= min.x && s.min.y + s.offset.y <= max.y
      && s.max.y + s.offset.y >= min.y && s.min.z + s.offset.z <= max.z && s.max.z + s.offset.z >= min.z;
    for (const s of this.large) if (meets(s)) visit(s);
    for (const s of this.moving) if (meets(s)) visit(s);
    const i0 = Math.floor(min.x / this.size), i1 = Math.floor(max.x / this.size), j0 = Math.floor(min.z / this.size), j1 = Math.floor(max.z / this.size);
    // A very fast body, or one whose place is no longer a number or so far away that counting on by one changes nothing: walk over the filled cells instead of an enormous range.
    if (!(i1 - i0 <= 64 && j1 - j0 <= 64 && Math.max(Math.abs(i0), Math.abs(j0)) < 0x7fffffff)) {
      const done = new Set<Solid>();
      for (const c of this.cells.values()) for (const s of c) if (!done.has(s) && meets(s)) { done.add(s); visit(s); }
      return;
    }
    const single = i0 === i1 && j0 === j1, done = single ? null : new Set<Solid>();
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const c = this.cells.get(this.key(i, j));
      if (c) for (const s of c) if (!done?.has(s) && meets(s)) { done?.add(s); visit(s); }
    }
  }
}

/** Move a box from a by d. Returns how far it gets (0..1) and what it hits. Solids listed in skip are ignored. */
export function sweep(grid: SolidGrid, a: Vec, d: Vec, half: number, height: number, skip?: (s: Solid) => boolean): Trace {
  const out: Trace = { fraction: 1, normal: ZERO, solid: null, startsInside: false };
  const b = mad(a, d, 1), pad = half + SKIN * 2;
  const min = vec(Math.min(a.x, b.x) - pad, Math.min(a.y, b.y) - SKIN * 2, Math.min(a.z, b.z) - pad);
  const max = vec(Math.max(a.x, b.x) + pad, Math.max(a.y, b.y) + height + SKIN * 2, Math.max(a.z, b.z) + pad);
  grid.near(min, max, (s) => {
    if (skip?.(s)) return;
    let enter = -1, leave = 1, startsOut = false, hit: Vec | null = null, last = -1, real = -1, realN = ZERO, realLeft = 0, shallow = -Infinity, shallowN = ZERO, goesIn = false;
    for (let i = 0; i < s.planes.length; i++) {
      const pl = s.planes[i]!;
      const r = reach(pl.n, half, height), base = pl.d + dot(pl.n, s.offset);
      const da = dot(pl.n, a) + r - base, db = dot(pl.n, b) + r - base;
      if (da > 0) startsOut = true;
      else if (da > shallow) { shallow = da; shallowN = pl.n; goesIn = db < da - 1e-9; }
      // In front of this plane all the way: no contact. The tiny margin is for motion along the plane, which rounding turns into a hit otherwise.
      if (da > 0 && (db >= SKIN || db >= da - 1e-9)) return;
      if (da <= 0 && db <= 0) continue;
      if (da > db) { const f = Math.max(0, (da - SKIN) / (da - db)); if (f > enter) { enter = f; hit = pl.n; last = i; } if (i < s.faces.length && f >= real) { real = f; realN = pl.n; realLeft = da - db; } }
      else { const f = Math.min(1, (da + SKIN) / (da - db)); if (f < leave) leave = f; }
    }
    if (!startsOut) {
      if (shallow <= -SKIN * 1.5) { if (!s.oneSided) out.startsInside = true; return; }
      if (!goesIn) return;
      enter = 0; hit = shallowN; // less than a hair inside, for example because the solid moved: that still counts as touching it
    } else if (last >= s.faces.length && real >= 0 && (enter - real) * realLeft < SKIN * 2) { enter = real; hit = realN; } // at the seam of two plates the slanted face is what you slide on, not the invisible plane that rounds off its edge
    if (hit && enter < leave && enter > -1 && enter < out.fraction) {
      if (s.oneSided && dot(hit, d) >= 0) return;
      out.fraction = enter; out.normal = hit; out.solid = s;
    }
  });
  return out;
}

/** All solids the box overlaps by more than the skin, each with its depth and the shortest way out. */
export function overlaps(grid: SolidGrid, p: Vec, half: number, height: number, skip?: (s: Solid) => boolean): Overlap[] {
  const found: Overlap[] = [];
  grid.near(vec(p.x - half, p.y, p.z - half), vec(p.x + half, p.y + height, p.z + half), (s) => {
    if (skip?.(s) || s.oneSided) return;
    let depth = Infinity, out = ZERO;
    for (const pl of s.planes) {
      const inside = pl.d + dot(pl.n, s.offset) - dot(pl.n, p) - reach(pl.n, half, height);
      if (inside <= SKIN / 2) return;
      if (inside < depth) { depth = inside; out = pl.n; }
    }
    found.push({ depth, out, solid: s });
  });
  return found;
}

/** Is this point (a feeler, a wheel hub, a projectile) inside a solid? */
export const pointInside = (s: Solid, p: Vec): boolean => s.planes.every((pl) => dot(pl.n, sub(p, s.offset)) <= pl.d);

/** Share of the foot area that has floor right below it, sampled on a 5 x 5 grid. */
export function footSupport(grid: SolidGrid, p: Vec, half: number): number {
  let on = 0;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const q = vec(p.x + (i / 2) * half * 0.98, p.y - 0.02, p.z + (j / 2) * half * 0.98);
    let hit = false;
    grid.near(q, q, (s) => { if (!hit && pointInside(s, q)) hit = true; });
    if (hit) on++;
  }
  return on / 25;
}

/** Speed after touching a surface: remove k times the part that goes into it. k = 1 slides, k = 2 bounces. */
export const clip = (v: Vec, n: Vec, k = 1): Vec => { const into = dot(v, n); return into < 0 ? mad(v, n, -k * into) : v; };
/** Direction along a crease between two surfaces. */
export const crease = (a: Vec, b: Vec): Vec => unit({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const reverse = (v: Vec): Vec => mul(v, -1);
