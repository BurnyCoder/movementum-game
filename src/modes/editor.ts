/**
 * The map editor without its interface: small functions that take a level and give back a changed one. Maps are plain data like every built-in
 * level, are kept in this browser, and travel inside links (src/rows/share.ts).
 */
import { rotate } from '../sim/brush';
import { vec, type Vec } from '../sim/vec';
import { read, write } from '../game/storage';
import type { PieceKind } from '../rows/registry';
import type { LevelData, PieceData, Shape } from '../rows/schema';

/** Something you can put into a map: a plain shape, or a piece with rules such as a booster. */
export interface Part { id: string; name: string; plain: string; piece: Partial<PieceData> }
const shape = (id: Shape, name: string, plain: string, size: [number, number, number], more: Partial<PieceData> = {}): Part => ({ id: `shape-${id}`, name, plain, piece: { ...(id === 'box' ? {} : { shape: id }), size, ...more } });
export const SHAPES: Part[] = [
  shape('box', 'Block', 'Floor, wall, ledge or roof.', [8, 1, 8]), shape('wedge', 'Ramp', 'Rises to one side.', [8, 3, 6]), shape('roof', 'Steep roof', 'Two steep sides to slide along.', [11, 9, 40], { tags: ['steep'] }),
  shape('stairs', 'Stairs', 'Ten steps.', [6, 3, 4]), shape('halfpipe', 'Half-pipe', 'A round valley.', [16, 8, 40], { radius: 8 }), shape('curve', 'Quarter pipe', 'A wall you can ride up.', [8, 8, 20], { radius: 8 }),
  shape('loop', 'Loop', 'A full circle to drive through.', [16, 16, 8], { radius: 8 }), shape('tube', 'Pipe', 'A closed pipe.', [6, 6, 30], { radius: 3 }), shape('rail', 'Rail', 'A line to grind on.', [1, 1, 20]),
];
/** These rise or curl toward their own +x, so they are turned to face the way you look. */
const ACROSS: Shape[] = ['wedge', 'stairs', 'curve', 'loop'];
export const partsOf = (kinds: Iterable<PieceKind>): Part[] => [...SHAPES, ...[...kinds].map((k) => ({ id: k.id, name: k.name, plain: k.plain, piece: { kind: k.id, ...(k.size ? {} : { size: k.zone ? ([4, 4, 4] as [number, number, number]) : ([6, 0.5, 6] as [number, number, number]) }) } }))];

const PREFIX = 'own-map-';
export const isOwnMap = (l: { id: string }): boolean => l.id.startsWith(PREFIX);
const newId = (): string => PREFIX + Date.now().toString(36);
export const emptyMap = (): LevelData => ({ id: newId(), name: 'My map', mode: 'sandbox', about: 'Made by you.', spawn: { at: [0, 0.01, 0], yaw: 0 }, floor: -60, pieces: [{ at: [0, -0.5, -40], size: [40, 1, 100], color: '#7d8aa3' }] });
/** Any level can be the start of your own one. Solutions, medals and puzzle rules belong to the original and stay there. */
export function copyMap(l: LevelData): LevelData {
  const own: LevelData = { ...structuredClone(l), id: newId(), name: `${l.name} (mine)`, mode: 'sandbox', about: 'Made by you.' };
  for (const k of ['route', 'medals', 'solution', 'puzzle', 'hands', 'glitchless', 'limit']) delete own[k];
  return own;
}

const round = (v: number, step = 0.05): number => Number((Math.round(v / step) * step).toFixed(3));
const three = (v: Vec): [number, number, number] => [round(v.x), round(v.y), round(v.z)];
/** Size of a piece, also when its kind brings one. */
export const sizeOf = (p: PieceData, kinds: Map<string, PieceKind>): [number, number, number] => p.size ?? kinds.get(p.kind ?? '')?.size ?? [1, 1, 1];

/** Put a part on the spot you point at, turned the way you look (in steps of 15 degrees). Pieces that lead somewhere get an exit 20 m further on. */
export function place(l: LevelData, part: Part, at: Vec, yawRad: number, kinds: Map<string, PieceKind>): LevelData {
  const facing = Math.round((yawRad * 180) / Math.PI / 15) * 15, yaw = facing + (ACROSS.includes(part.piece.shape ?? 'box') ? 90 : 0), size = sizeOf(part.piece as PieceData, kinds), middle = vec(at.x, at.y + size[1] / 2, at.z), way = rotate(vec(0, 0, -1), (facing * Math.PI) / 180);
  const piece: PieceData = { ...structuredClone(part.piece), at: three(middle), ...(yaw ? { yaw } : {}) };
  if (piece.shape === 'rail') piece.path = [three(vec(at.x, at.y + 0.5, at.z)), three(vec(at.x + way.x * 20, at.y + 0.5, at.z + way.z * 20))];
  if (kinds.get(part.id)?.rules?.some((r) => r.to === 'exit')) piece.exit = { at: three(vec(at.x + way.x * 20, at.y + 0.05, at.z + way.z * 20)), yaw };
  return { ...l, pieces: [...l.pieces, piece] };
}
/** Change one piece. Rails and exits move along with their piece. */
export function change(l: LevelData, i: number, part: Partial<PieceData>): LevelData {
  return { ...l, pieces: l.pieces.map((p, k) => {
    if (k !== i) return p;
    const next = { ...p, ...part }, d = part.at ? part.at.map((v, j) => v - p.at[j]!) : null, shift = (q: number[]): [number, number, number] => q.map((v, j) => round(v + d![j]!, 0.001)) as [number, number, number];
    if (d && p.path) next.path = p.path.map(shift);
    if (d && p.exit && !part.exit) next.exit = { ...p.exit, at: shift(p.exit.at) };
    return next;
  }) };
}
export const move = (l: LevelData, i: number, by: Vec): LevelData => { const p = l.pieces[i]!; return change(l, i, { at: [round(p.at[0] + by.x), round(p.at[1] + by.y), round(p.at[2] + by.z)] }); };
export const remove = (l: LevelData, i: number): LevelData => ({ ...l, pieces: l.pieces.filter((_, k) => k !== i) });
/** The copy lands beside the original, on its long side. */
export function duplicate(l: LevelData, i: number, kinds: Map<string, PieceKind>): LevelData {
  const p = l.pieces[i]!, way = rotate(vec(0, 0, -1), ((p.yaw ?? 0) * Math.PI) / 180), far = sizeOf(p, kinds)[2];
  const all = { ...l, pieces: [...l.pieces, structuredClone(p)] };
  return move(all, all.pieces.length - 1, vec(way.x * far, 0, way.z * far));
}

const STORE = 'movementum-maps';
export const ownMaps = (): LevelData[] => read<LevelData[]>(STORE, []).filter((l) => Array.isArray(l?.pieces));
/** False when this browser did not store it. */
export const keepMap = (l: LevelData): boolean => write(STORE, [...ownMaps().filter((x) => x.id !== l.id), l]);
export const forgetMap = (id: string): boolean => write(STORE, ownMaps().filter((x) => x.id !== id));
