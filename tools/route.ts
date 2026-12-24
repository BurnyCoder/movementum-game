/** The way through a level as a list of points, and how far along it a place is. */
import type { LevelData } from '../src/rows/schema';
import { dot, len, sub, vec, type Vec } from '../src/sim/vec';

export interface Goals {
  points: { at: Vec; /** Close enough to go on to the next point. */ near: number; /** Checkpoint that must be touched first, or -1. */ needs: number }[];
  checkpoints: number[]; goal: number; all: number;
  next(p: Vec, at: number, seen: number): number;
  progress(p: Vec, at: number): number;
}
/** Points come from the level's "route" (x, y, z and optionally a radius); without one, checkpoints and goal in their order. */
export function goalsOf(l: LevelData): Goals {
  const tagged = (t: string): number[] => l.pieces.flatMap((p, i) => (p.tags?.includes(t) ? [i] : []));
  const checkpoints = tagged('checkpoint'), goal = tagged('goal')[0] ?? -1;
  if (goal < 0) throw new Error(`${l.id} has no goal`);
  const middle = (i: number): number[] => { const p = l.pieces[i]!, h = p.size?.[1] ?? 1; return [p.at[0], p.at[1] - h / 2 + Math.min(1, h / 2), p.at[2]]; };
  const route = (l.route as number[][] | undefined) ?? checkpoints.map(middle);
  const spawn = vec(...l.spawn.at), all = [...route.map(([x, y, z, near]) => ({ at: vec(x!, y!, z!), near: near ?? 5 })), { at: vec(...(middle(goal) as [number, number, number])), near: 0 }];
  // A point that lies inside a checkpoint only counts when the checkpoint was really touched.
  const points = all.map((q) => ({ ...q, needs: checkpoints.findIndex((i) => { const p = l.pieces[i]!, s = p.size ?? [1, 1, 1]; return Math.abs(q.at.x - p.at[0]) <= s[0] / 2 + 0.1 && Math.abs(q.at.y - p.at[1]) <= s[1] / 2 + 0.1 && Math.abs(q.at.z - p.at[2]) <= s[2] / 2 + 0.1; }) }));
  const before: number[] = [];
  points.reduce((sum, q, i) => { before[i] = sum; return sum + len(sub(q.at, i ? points[i - 1]!.at : spawn)); }, 0);
  const total = (i: number): number => before[i]! + len(sub(points[i]!.at, i ? points[i - 1]!.at : spawn));
  return {
    points, checkpoints, goal, all: (1 << checkpoints.length) - 1,
    next(p, at, seen) {
      while (at < points.length - 1) {
        const q = points[at]!, d = sub(p, q.at), after = sub(points[at + 1]!.at, q.at), touched = q.needs < 0 || (seen & (1 << q.needs)) !== 0;
        // Near enough, or already past it on the way to the next one.
        if (!touched || !(len(d) < q.near || q.needs >= 0 || (dot(d, after) > 0 && len(d) < q.near * 3))) break;
        at++;
      }
      return at;
    },
    progress: (p, at) => total(at) - len(sub(p, points[at]!.at)),
  };
}
