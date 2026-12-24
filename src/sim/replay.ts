/**
 * Replays: the start situation plus the input of every tick. Because the simulation is deterministic, that is enough to play a run again exactly.
 * Inputs are stored as runs of equal values, so holding a key for a second costs a few characters. Angles are rounded before the simulation
 * sees them (quantize), so what is stored is exactly what was played.
 */
import type { Program } from '../forms/context';
import type { Input, World } from './types';
import { step } from './schedule';
import { hashWorld } from './snapshot';

const STEP = Math.PI / 32768; // 16-bit angles, about 0.0055 degrees
export const quantize = (i: Input): Input => ({ keys: i.keys, yaw: Math.round(i.yaw / STEP) * STEP, pitch: Math.round(i.pitch / STEP) * STEP });

/** [ticks, keys, yaw steps, pitch steps] per run of equal input. */
export type Track = [number, number, number, number][];
export function record(track: Track, i: Input): void {
  const y = Math.round(i.yaw / STEP), p = Math.round(i.pitch / STEP), last = track[track.length - 1];
  if (last && last[1] === i.keys && last[2] === y && last[3] === p) last[0]++; else track.push([1, i.keys, y, p]);
}
export function* inputs(track: Track): Generator<Input> {
  for (const [n, keys, y, p] of track) for (let i = 0; i < n; i++) yield { keys, yaw: y * STEP, pitch: p * STEP };
}
export function playBack(P: Program, w: World, track: Track, watch: (w: World) => void = () => undefined): { world: World; hash: number } {
  for (const i of inputs(track)) { step(P, w, i); watch(w); }
  return { world: w, hash: hashWorld(w) };
}
/** Compact text form for links and files. */
export const packTrack = (t: Track): string => { let py = 0, pp = 0; return t.map(([n, k, y, p]) => { const s = [n, k, y - py, p - pp].map((x) => x.toString(36)).join(','); py = y; pp = p; return s; }).join(';'); };
export const unpackTrack = (s: string): Track => { let y = 0, p = 0; return s ? s.split(';').map((q) => { const [n, k, dy, dp] = q.split(',').map((x) => parseInt(x, 36)) as [number, number, number, number]; y += dy; p += dp; return [n, k, y, p]; }) : []; };
