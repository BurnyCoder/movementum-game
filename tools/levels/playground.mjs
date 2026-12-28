/** The sandbox map: one area per kind of movement, all reachable from the middle. */
import { row, sign, slab, slope, surfRamp, wall, zone } from './parts.mjs';

const surf = [ // A tower to the left; a portal at its foot leads to the top.
  slab(-90, 60, 10, 14, 14), sign('Surf\nHold A or D into the ramp, never W', -90, 62, 4),
  ...row(7, (i) => surfRamp(-90 + (i % 2 ? 9 : -9) * (i > 0 ? 1 : 0.8), 55 - i * 7.5, -22 - i * 38, 34)),
  zone('water', -90, -8, -330, 60, 8, 60), slab(-90, -8, -330, 60, 60), wall(-120.5, -9, -330, 1, 9, 60), wall(-59.5, -9, -330, 1, 9, 60), wall(-90, -9, -360.5, 62, 9, 1), wall(-90, -9, -299.5, 62, 9, 1),
  zone('portal', -90, 0, 22, 4, 4, 1, { exit: { at: [-90, 60.2, 14] }, label: 'To the top of the surf tower' }),
  // Surf without end: let go near the end of the last ramp and fall into this one. Its exit is in the air just in front of the tower: a touch of the tower's floor would brake you, and you would fall short of the first ramp.
  zone('portal', -97, -4, -268, 40, 2, 60, { exit: { at: [-95.5, 57, -4] }, label: 'Drop in: back to the first ramp with all your speed' }),
];
const climb = [ // Ledges that get higher and higher, for rocket jumps, wall climbs and grapples.
  sign('Climb it with rockets, stickies or walls', 80, 5, 20), ...row(8, (i) => wall(80 + i * 9, 0, 0, 9, 3 + i * i * 0.9 + i * 2, 20, { color: '#6d7f9e' })),
];
const hop = [ // Blocks to hop across, gaps growing.
  sign('Hop lane: gaps get longer', 25, 4, -30), ...row(16, (i) => slab(25, 1, -36 - i * (6 + i * 0.75), 5, 4, { color: '#5e8bd6' })),
];
const pads = [ // Neutral pieces: they do something only when a trick that needs them is on.
  sign('Pads for tricks: they do nothing until a trick uses them', 62, 4, -14), ...row(4, (i) => zone('trick-strip', 62, 0, -26 - i * 26, 10, 2, 4)), sign('Strips', 62, 3.4, -24),
  zone('trick-current', 50, 0, -50, 6, 30, 30), sign('Current', 50, 3.4, -33), slab(76, 0.06, -62, 8, 90, { kind: 'trick-floor' }, 0.1), sign('Oil, dirt, grass', 76, 2.6, -14),
  zone('trick-gate', 88, 0, -40, 4, 4, 0.6, { exit: { at: [88, 0.05, -14], yaw: 0 } }), sign('Gate', 88, 5, -40), ...row(3, (i) => zone('dummy', 88, 0, -56 - i * 9, 1.6, 1.8, 1.6)), sign('Dummies', 88, 3, -56),
];
export default {
  id: 'playground', name: 'Sandbox', mode: 'sandbox', about: 'A big map with something for every trick. Add blocks and change them while you move.',
  spawn: { at: [0, 0.01, 30], yaw: 0 }, floor: -60, stack: [{ id: 'base', strength: 1 }],
  pieces: [
    slab(0, 0, 0, 300, 300, { color: '#7d8aa3' }, 4), slab(0, 0, -900, 60, 1500, { color: '#7d8aa3' }, 4),
    sign('Tab: your stack    B: add a glitch', 0, 3.2, 18), sign('Long straight, 1.6 km', 0, 5, -140),
    ...hop, ...surf, ...climb, ...pads,
    slab(-25, 0.06, -70, 10, 120, { kind: 'ice' }, 0.1), sign('Ice', -25, 2.5, -12),
    ...row(5, (i) => slab(-40, 0.05, -20 - i * 26, 6, 9, { kind: 'booster' }, 0.1)), sign('Boosters', -40, 2.5, -10),
    slab(-55, 0.1, 20, 4, 4, { kind: 'bounce-pad' }, 0.2), slab(-55, 0.1, 5, 4, 4, { kind: 'launcher' }, 0.2), slab(-55, 0.1, -10, 5, 14, { kind: 'conveyor', flow: { dir: [0, 0, -1], speed: 8 } }, 0.2),
    { shape: 'stairs', at: [40, 5, 60], size: [20, 10, 8], steps: 25, yaw: 0, color: '#8d9ab3' }, slab(55, 10, 60, 10, 8, { color: '#8d9ab3' }), sign('Stairs', 30, 3, 60),
    wall(110, 0, 80, 1, 12, 60), wall(118, 0, 80, 1, 12, 60), sign('Two walls', 114, 13, 48),
    { shape: 'halfpipe', at: [0, 9, 110], size: [18, 9, 60], radius: 9, yaw: 90, color: '#8092c4' }, sign('Half-pipe', -34, 11, 110),
    slope(-110, 24, 100, 24, 70, 24, { color: '#7fa06b' }), slab(-110, 24, 112, 24, 24, { color: '#7fa06b' }), zone('portal', -110, 0, 26, 4, 4, 1, { exit: { at: [-110, 24.2, 112] }, label: 'To the top of the slope' }),
    { ...slab(30, 3, 30, 5, 5, { kind: 'platform', motion: { by: [0, 0, -30], every: 6 } }, 0.6) }, { ...slab(38, 1, 30, 5, 5, { kind: 'platform', motion: { by: [0, 14, 0], every: 5 } }, 0.6) }, sign('Moving platforms', 34, 6, 38),
    ...row(3, (i) => ({ kind: 'crate', at: [12 + i * 2.2, 0.62, 22] })),
    slab(-20, 2.05, 55, 6, 24, { color: '#c08457' }, 0.4), wall(-23.4, 0, 55, 0.8, 1.7, 24), wall(-16.6, 0, 55, 0.8, 1.7, 24), sign('Low ceiling', -20, 4, 42),
    zone('updraft', 60, 0, 100, 10, 30, 10, { label: 'Updraft' }), zone('low-gravity', 100, 0, -110, 50, 40, 50, { label: 'Low gravity' }), zone('wind', 0, 0, -520, 60, 14, 120, { label: 'Tailwind' }),
    { shape: 'loop', at: [-130, 14.5, -60], size: [1, 28, 10], radius: 14, yaw: 90, color: '#c8a24b' }, sign('Loop', -130, 31, -60),
  ],
};
