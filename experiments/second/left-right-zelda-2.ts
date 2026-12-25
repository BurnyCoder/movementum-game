/**
 * Left and right together (Zelda II). Source: https://github.com/FiendsOfTheElements/z2disassembly (src/prg0.asm, src/prg7.asm).
 * The game looks up acceleration and top speed with (buttons & 3) - 1. Left and right together give index 2, one past both
 * two-byte tables, so it reads the bytes that follow them.
 */
import { everyTick, result, type Result, type Sheet } from "./b-tools";

// Links_Acceleration_Routine, prg0.asm ~3125-3140: tables indexed by $0742 - 1 (1 = right, 2 = left; $0742 from $F7 & 3, ~3418-3421).
// The ROM holds 01 FF | 18 E8 | 08 F8 in a row (Table_for_Link1 at $93B1, L93B3, L93B5), so index 2 of each table is the first byte of the next.
const STEP = [0x01, 0xff, 0x18]; // added per frame, 1/16 pixel per frame
const TOP = [0x18, 0xe8, 0x08]; // speed at which adding stops
const signed = (byte: number) => ((byte & 0xff) ^ 0x80) - 0x80; // 6502 bytes wrap at 256

export function run(s: Sheet): Result {
  const w = s.units.w!, t = s.units.t!;
  let v = Math.round((s.start.velocity[0] * t * 16) / w) & 0xff, facing = 1; // ASSUMPTION: Link faces right ($5F = 1) at the start
  const trace: number[] = [];
  for (const i of everyTick(s)) {
    const pad = (i.keys.includes("right") ? 1 : 0) + (i.keys.includes("left") ? 2 : 0);
    if (pad) {
      const at = pad - 1;
      if (v !== TOP[at]) {
        v = (v + STEP[at]) & 0xff;
        // the routine adds a second time while the pressed direction is not the way Link faces; index 3 never equals facing 1 or 2
        if (pad !== facing && v !== TOP[at]) v = (v + STEP[at]) & 0xff;
      }
      if (pad < 3) facing = pad;
    }
    // bank7_XY_Movements_Routine (prg7.asm ~2820-2850) moves Link by the signed speed / 16 pixels in the same frame
    trace.push(Math.abs(signed(v)) / 16 * w / t);
  }
  return result(s, trace);
}
