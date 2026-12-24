/** A cannon of tubes (after the ones players build in factory games): every entrance makes you a fifth faster, so ten of them stand in a row before the long tube. */
import { on, row, sign, slab, zone } from './parts.mjs';

const EVERY = 1.6, COUNT = 12, from = -9, length = COUNT * EVERY + 8;
export default {
  id: 'tube-cannon', name: 'Tube cannon', mode: 'room', about: 'Twelve entrances in a row inside one tube, open air behind it.', stack: on('base'), floor: -90,
  spawn: { at: [0, 0.01, 0], yaw: 0 },
  pieces: [
    slab(0, 0, 0, 14, -2 * from + 2, { color: '#7d8aa3' }),
    zone('tube', 0, -0.5, from - length / 2, 4, 5, length),
    ...row(COUNT, (i) => zone('tube-entrance', 0, -0.5, from - 2 - i * EVERY, 4, 5, 0.4)),
    sign('Run into it and hold W', 0, 5.5, from),
    slab(0, -40, from - length - 1200, 300, 2400, { color: '#6db58a' }),
  ],
};
