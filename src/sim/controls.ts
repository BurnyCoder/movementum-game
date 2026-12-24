/** Controls: how held keys and the view become a wished direction and speed. All run styles and air-control quirks of games are settings here. */
import type { Ctx } from '../forms/context';
import { forwardOf, keyBit, rightOf, yawOf } from '../forms/readings';
import { wrapAngle } from './dmath';
import type { Input } from './types';
import { add, cross, dot, flat, len, mad, mul, unit, vec, UP, ZERO, type Vec } from './vec';

export function readControls(c: Ctx, input: Input): void {
  const b = c.b, C = c.P.controls;
  b.keysBefore = b.keys; b.keys = input.keys & (b.id === 0 ? C.allowed : 0);
  b.yawBefore = b.yaw; b.yaw = input.yaw; b.pitch = input.pitch;
  if (b.id > 0) { b.wish = ZERO; return; }
  const down = (k: Parameters<typeof keyBit>[0]): number => ((b.keys & keyBit(k)) !== 0 ? 1 : 0);
  // Opposite keys normally cancel. Some games add both, or let one of them win.
  const pair = (plus: number, minus: number, sp: number, sm: number): number => (plus && minus ? (C.opposite === 'both add' ? sp + sm : C.opposite === 'first wins' ? sp : 0) : plus * sp - minus * sm);
  const f = pair(down('forward'), down('back'), C.forward(c), C.back(c)), s = pair(down('right'), down('left'), C.side(c), C.side(c));
  const lift = down('jump') - down('crouch'), u = C.up(c) * lift;
  const turnRate = C.turnRate(c);
  if (C.faces === 'steering') b.face = wrapAngle(b.face - (down('right') - down('left')) * turnRate * c.dt);
  const base = C.faces === 'steering' ? b.face : b.yaw;
  let fw: Vec = C.plane === 'view' ? forwardOf(base, b.pitch) : forwardOf(base), rt = rightOf(base);
  if (C.plane === 'slope' && b.standing) { const n = b.floorN; fw = unit(mad(fw, n, -dot(fw, n))); rt = unit(mad(rt, n, -dot(rt, n))); }
  else if (!b.standing && C.keepUp(c) > 0) { const n = b.floorN, k = C.keepUp(c); fw = unit(mad(fw, n, -dot(fw, n) * k)); rt = unit(mad(rt, n, -dot(rt, n) * k)); }
  const sf = C.faces === 'steering' ? 0 : s;
  let wish = add(add(mul(fw, f), mul(rt, sf)), vec(0, u, 0));
  const biggest = Math.max(Math.abs(f), Math.abs(sf), C.upCounts ? Math.abs(u) : 0), size = len(wish);
  if (size > 0) {
    if (C.combine === 'normalised') wish = mul(wish, biggest / size);
    else if (C.combine === 'scaled by the largest key') { const all = Math.sqrt(f * f + sf * sf + u * u); wish = mul(wish, biggest / all); }
    if (f !== 0 && sf !== 0) wish = mul(wish, C.diagonal(c));
    if (C.snap > 0) { const step = (2 * Math.PI) / C.snap, w = flat(wish); wish = add(mul(forwardOf(Math.round(yawOf(w) / step) * step), len(w)), vec(0, wish.y, 0)); }
    const l = len(wish), speed = len(b.v), low = C.shortest(c) * speed, high = C.longest(c);
    if (l < low) wish = mul(wish, low / l); else if (l > high) wish = mul(wish, high / l);
    const against = C.against(c), t = unit(flat(b.v)), back = dot(wish, t);
    if (against !== 1 && back < 0) wish = mad(wish, t, back * (against - 1));
  }
  for (const f of C.times) wish = mul(wish, f(c));
  b.wish = wish;
  if (C.faces === 'view') b.face = b.yaw;
  else if (C.faces === 'keys' && len(flat(wish)) > 0) {
    const goal = yawOf(wish), gap = wrapAngle(goal - b.face), most = turnRate * c.dt;
    b.face = turnRate > 0 ? wrapAngle(b.face + Math.max(-most, Math.min(most, gap))) : goal;
  } else if (C.faces === 'travel' && len(flat(b.v)) > 0.05) b.face = yawOf(b.v);
}
export const sideOf = (n: Vec): Vec => cross(UP, n);
