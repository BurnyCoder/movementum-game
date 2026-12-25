/**
 * Turn: steer without paying speed. The goal is a blend of your motion and the new direction; "goal length" 1 stretches it back to
 * your old speed, 0 cuts the corner. The change is limited, so sharp turns still cost something.
 * The limited blend follows public re-creations of the key-tap turn (see research/reports/modern-first-person.md);
 * the push that is stretched back is Quake 3's CPM air control (research/reports/quake-source.md).
 */
import { wrapAngle } from '../sim/dmath';
import { add, dot, flat, len, mul, sub, unit, vec, type Vec } from '../sim/vec';
import { rotate } from '../sim/brush';
import type { Ctx, Rule } from './context';
import { yawOf } from './readings';

export function turn(c: Ctx, r: Rule, k: number): void {
  const b = c.b, n = r.n, target = r.d.toward!(c), use = r.clock === 'tick' ? 1 : c.dt;
  if (len(target) === 0) return;
  if (r.s.what === 'facing') {
    const gap = wrapAngle(yawOf(target) - b.face), most = n.rate!(c) * use * k, share = n.share!(c), byShare = Math.min(Math.max(1, share), share * k) * gap; // a strong rule stops at the goal too
    b.face = wrapAngle(b.face + (n.rate!(c) > 0 ? Math.max(-most, Math.min(most, gap)) : byShare));
    return;
  }
  const whole = r.f.vertical, v = whole ? b.v : flat(b.v), speed = len(v), way = whole ? target : unit(flat(target));
  if (speed === 0) return;
  let goal: Vec;
  if (n.rate!(c) > 0) { // turn by an angle: rotate toward the target in the plane both share
    const now = unit(v), cosine = dot(now, way), most = n.rate!(c) * use * k;
    goal = mul(whole ? towards(now, way, most) : rotate(now, clampAbs(wrapAngle(yawOf(way) - yawOf(now)), most)), speed);
    if (cosine > 0.999999) goal = v;
  } else if (n.push!(c) > 0) { // push sideways, then stretch back to the old speed
    goal = mul(unit(add(v, mul(way, n.push!(c) * k * use))), speed);
  } else {
    const s = Math.min(1, n.share!(c) * k);
    goal = add(mul(v, 1 - s), mul(way, speed * s));
    const l = len(goal), wanted = l + (speed - l) * n.goalLength!(c);
    if (l > 1e-9) goal = mul(goal, wanted / l);
  }
  let dv = sub(goal, v);
  const most = n.largest!(c) * k, size = len(dv);
  if (size > most) dv = mul(dv, most / size);
  let out = add(v, dv);
  const l = len(out), low = n.lowestKept!(c) * speed, high = n.highestKept!(c) * speed;
  if (l > 1e-9 && (l < low || l > high)) out = mul(out, Math.min(high, Math.max(low, l)) / l);
  b.v = whole ? out : vec(out.x, b.v.y, out.z);
}
const clampAbs = (x: number, m: number): number => Math.max(-m, Math.min(m, x));
/** Rotate unit vector a toward unit vector b by at most the given angle, using a straight blend that is stretched to length 1. */
function towards(a: Vec, b: Vec, angle: number): Vec {
  const gap = Math.sqrt(Math.max(0, 2 - 2 * dot(a, b))); // chord length, close to the angle for the small steps used here
  return gap <= angle ? b : unit(add(mul(a, 1 - angle / gap), mul(b, angle / gap)));
}
