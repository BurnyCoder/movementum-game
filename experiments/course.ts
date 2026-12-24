/**
 * The course of experiments 3 and 4 (reports/preregistration.md): one place in which every kind of trick finds something to use. A corridor along
 * -z, 24 metres wide. The middle is flat and free. Each 60 metres the right side has a low ceiling, ice and a moving floor, and the left side a
 * ramp up, a ramp down and stairs. The pattern runs in both directions, so running backwards is no disadvantage; behind its end the
 * corridor goes on as flat ground, which only the very fastest runs reach.
 */
import type { LevelData, PieceData } from '../src/rows/schema';

/** Length of one part, and how many parts lie on each side of the start. */
const PART = 60, PARTS = 20, FAR = 40000;
const HALF = 12, INNER = 4, LANE = (HALF + INNER) / 2, WIDE = HALF - INNER;

/** A slope of the left lane, given by the heights of its two ends. */
function slope(z: number, length: number, from: number, to: number): PieceData {
  const rise = to - from, a = Math.atan2(rise, length), long = Math.hypot(rise, length);
  return { at: [-LANE, (from + to) / 2 - Math.cos(a) / 2, z - length / 2 + Math.sin(a) / 2], size: [WIDE, 1, long], pitch: (a * 180) / Math.PI };
}
/** One part, beginning at z. */
function part(z: number): PieceData[] {
  return [
    { at: [LANE, 2.6, z - 12], size: [WIDE, 1, 16], tags: ['low ceiling'] }, // 2.1 m of room: a person is 1.8 m tall
    { kind: 'ice', at: [LANE, 0.005, z - 32], size: [WIDE, 0.01, 16] },
    { kind: 'platform', at: [LANE, -0.4, z - 47], size: [WIDE, 1, 6], motion: { by: [0, 0, -7], every: 4, shape: 'triangle' } },
    slope(z - 4, 10, 0, 3), slope(z - 14, 14, 3, 0),
    ...Array.from({ length: 8 }, (_, i): PieceData => ({ at: [-LANE, (i + 1) * 0.15, z - 34 - i * 0.8 - (8 - i) * 0.4 - 2], size: [WIDE, (i + 1) * 0.3, (8 - i) * 0.8 + 4] })),
  ];
}
export const course: LevelData = {
  id: 'experiment-course', name: 'Course of the experiments', spawn: { at: [0, 0.001, 0] }, floor: -1000,
  pieces: [
    { at: [0, -5, 0], size: [HALF * 2 + 2, 10, FAR] },
    ...[-1, 1].map((side): PieceData => ({ at: [side * (HALF + 0.5), 20, 0], size: [1, 40, FAR], tags: ['wall'] })),
    ...Array.from({ length: PARTS * 2 }, (_, i) => part((PARTS - i) * PART)).flat(),
  ],
};
