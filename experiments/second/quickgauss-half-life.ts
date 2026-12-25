// Second version of sheet `quickgauss-half-life`: a short charge that a loaded game turns into a full one.
// Sources: dlls/gauss.cpp and dlls/weapons.cpp:1612 of https://github.com/ValveSoftware/halflife ,
// explained in https://github.com/Matherunner/hldoc/blob/master/source/weapons.rst (quick gauss).
// The gun, the load and the walking are in gauss-boost-half-life.ts; only the keys of the sheet differ.
import { playGauss } from './gauss-boost-half-life';
import type { Result, Sheet } from './a-tools';

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // ASSUMPTION: single player (a game can only be loaded there) and a game clock that starts with the run, so
  // the charge seems to be as old as the clock. The clock is past 4 s at the shot, which is a full charge.
  const noLoad: Sheet = { ...s, inputs: s.inputs.map(i => ({ ...i, keys: i.keys.filter(key => key !== 'load') })) };
  variants['loading does not touch the charge'] = playGauss(noLoad, false).value;
  return playGauss(s, false);
}
