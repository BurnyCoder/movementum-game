/** World shapes made of convex parts: boxes, ramps, stairs, and curves built from short straight segments. */
import type { BrushShape } from '../sim/brush';
import { outlines, rotate } from '../sim/brush';
import { cos, sin, PI } from '../sim/dmath';
import { add, vec } from '../sim/vec';
import type { PieceData } from './schema';

const RAD = PI / 180;

export function shapesOf(d: PieceData): BrushShape[] {
  const [w, h, depth] = d.size ?? [1, 1, 1], turn = { yaw: (d.yaw ?? 0) * RAD, pitch: (d.pitch ?? 0) * RAD, roll: (d.roll ?? 0) * RAD };
  const whole = (outline: [number, number][]): BrushShape => ({ outline, depth, at: d.at, ...turn });
  /** Part placed in the piece's own frame, then turned with it. */
  const part = (outline: [number, number][], x: number, y: number, z = 0, len = depth): BrushShape => {
    const p = add(rotate(vec(x, y, z), turn.yaw, turn.pitch, turn.roll), vec(...d.at));
    return { outline, depth: len, at: [p.x, p.y, p.z], ...turn };
  };
  /** Wall of a round shape: thick plates between two angles (degrees, 0 = +x, 90 = up) around the centre. */
  const arc = (radius: number, thick: number, from: number, to: number, count: number): BrushShape[] =>
    Array.from({ length: count }, (_, i) => {
      const a = (from + ((to - from) * i) / count) * RAD, b = (from + ((to - from) * (i + 1)) / count) * RAD, R = radius + thick;
      return part([[radius * cos(a), radius * sin(a)], [R * cos(a), R * sin(a)], [R * cos(b), R * sin(b)], [radius * cos(b), radius * sin(b)]], 0, 0);
    });
  switch (d.shape ?? 'box') {
    case 'box': return [whole(outlines.box(w, h))];
    case 'wedge': return [whole(outlines.wedge(w, h))];
    case 'roof': return [whole(outlines.roof(w, h))];
    case 'stairs': { const n = d.steps ?? 10; return Array.from({ length: n }, (_, i) => part(outlines.box(w / n, (h * (i + 1)) / n), -w / 2 + (w * (i + 0.5)) / n, (h * (i + 1)) / n / 2 - h / 2)); }
    case 'loop': return arc(d.radius ?? h / 2, 0.5, 0, 360, d.steps ?? 48);
    case 'tube': return arc(d.radius ?? h / 2, 0.3, 0, 360, d.steps ?? 16);
    case 'halfpipe': return arc(d.radius ?? h, 0.5, 180, 360, d.steps ?? 24);
    case 'curve': return arc(d.radius ?? h, 0.5, 270, 360, d.steps ?? 16);
    case 'rail': return [];
  }
}
