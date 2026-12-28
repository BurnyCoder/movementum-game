/**
 * Pull toward a speed. One rule covers speed limits, friction and engines:
 *   gap = limit - measured;  change = min(largest, (base + share x max(|gap|, lowest) + drag x gap^2) x dt), at most reach x |gap|
 * Quake's air acceleration is this rule measured along the pressed direction (PM_Accelerate, https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c),
 * ground friction is the same rule with limit 0 measured on the whole speed (PM_Friction in the same file).
 */
import { dot, flat, flatLen, len, mad, mul, sub, unit, vec, ZERO, type Vec } from '../sim/vec';
import type { Ctx, Rule } from './context';
import { AMOUNT_LIMIT } from './formula';
import { forwardOf } from './readings';

export function pull(c: Ctx, r: Rule, k: number): void {
  const b = c.b, n = r.n, use = r.clock === 'tick' ? 1 : c.dt;
  const measure = r.s.measure ?? '', kind = measure === 'flat' || measure === 'speed' || measure === 'drive' ? measure : 'axis';
  const vShare = n.verticalChanges!(c), vMeasure = n.verticalCounts!(c);
  const ref = r.d.relativeTo ? mul(r.d.relativeTo(c), n.relativeScale!(c)) : ZERO;
  const w = sub(b.v, ref), seen = vMeasure === 1 ? w : vec(w.x, w.y * vMeasure, w.z);
  const signed = kind === 'drive' && c.P.signed;
  const along = kind === 'axis' ? r.d.measure!(c) : kind === 'flat' ? unit(flat(w)) : kind === 'speed' ? unit(seen) : forwardOf(b.face);
  const m = signed ? b.drive : kind === 'flat' ? flatLen(w) : kind === 'speed' ? len(seen) : dot(seen, along);
  const limit = r.given.has('limit') ? n.limit!(c) : Infinity;

  if (r.f.eachAxis && limit < AMOUNT_LIMIT) { // some games treat the directions of the world as separate numbers, so a full one never holds back another
    const out = [b.v.x, b.v.y, b.v.z], own = [w.x, w.y, w.z], part = [along.x, along.y * vShare, along.z];
    for (let i = 0; i < 3; i++) {
      const sign = kind === 'axis' ? Math.sign(part[i]! * limit) : Math.sign(own[i]!), size = kind === 'axis' ? Math.abs(part[i]!) : i === 1 ? vShare : 1;
      if (sign !== 0 && size > 0) out[i]! += sign * change(c, r, k, kind === 'axis' ? Math.abs(limit) * size : limit, own[i]! * sign, size, use);
    }
    b.v = vec(out[0], out[1], out[2]);
    return;
  }
  const signedStep = change(c, r, k, limit, m, 1, use), step = Math.abs(signedStep);
  let way = signedStep < 0 ? -1 : 1;
  if (step === 0) return;
  if (signed && !r.d.push) { b.drive += way * step; return; }
  if (r.f.wholeShrinks && signedStep < 0 && !r.d.push && m > 0) { b.v = mul(b.v, Math.max(0, 1 + signedStep / m)); return; }
  if (r.d.push) way = limit >= AMOUNT_LIMIT || way === 1 ? 1 : -1;
  const dir: Vec = r.d.push ? r.d.push(c) : along;
  const dv = mul(dir, way * step);
  b.v = vec(b.v.x + dv.x, b.v.y + dv.y * vShare, b.v.z + dv.z);
  const side = n.sideways!(c);
  if (side > 0 && kind === 'axis') { // also correct part of the speed crosswise to the measured direction
    const across = mad(w, along, -dot(w, along)), s = Math.min(1, side * k * (n.shareAbove!(c) || n.shareBelow!(c) || 1) * use);
    b.v = vec(b.v.x - across.x * s, b.v.y - across.y * s * vShare, b.v.z - across.z * s);
  }
  if (limit < AMOUNT_LIMIT && n.stopBelow!(c) > 0 && len(sub(b.v, ref)) < n.stopBelow!(c)) b.v = ref;
}

/** How much the measured speed changes in one use: positive toward more, negative toward less. */
function change(c: Ctx, r: Rule, k: number, limit: number, m: number, scale: number, use: number): number {
  const n = r.n;
  if (Math.abs(limit) >= AMOUNT_LIMIT) { // an engine: no gap to close, so the share reads the speed itself; a limit of minus infinity pushes the other way
    const [base, share] = limit > 0 ? [n.baseBelow!(c), n.shareBelow!(c)] : [n.baseAbove!(c), n.shareAbove!(c)];
    return Math.sign(limit) * Math.min(n.largest!(c), (base + share * Math.max(Math.abs(m), n.lowest!(c)) + n.drag!(c) * m * m) * use) * k;
  }
  if (r.s.test === 'only exactly here' && m !== limit) // the limit is only noticed when it is hit exactly
    return (m < limit || n.baseAbove!(c) === 0 ? n.baseBelow!(c) : n.baseAbove!(c)) * use * k;
  const gap = limit - m, size = Math.abs(gap), above = gap < 0, noEngine = n.baseBelow!.fixed === true && n.baseBelow!(c) === 0;
  if (size === 0) return 0;
  const base = (above ? n.baseAbove!(c) : n.baseBelow!(c)) * scale, share = above ? n.shareAbove!(c) : n.shareBelow!(c);
  const rate = base + share * Math.max(size, n.lowest!(c)) + (above || noEngine ? n.drag!(c) * size * size : 0);
  const reach = n.reach!(c) * size, most = Math.min(n.largest!(c), rate >= AMOUNT_LIMIT ? reach : rate * use) * k;
  return Math.min(most, r.d.push ? reach * Math.max(1, k) : reach) * (above ? -1 : 1);
}
