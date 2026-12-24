/**
 * Reproducible maths. ECMAScript allows engines to approximate sin, exp, pow ... differently
 * (https://tc39.es/ecma262/#sec-function-properties-of-the-math-object), which would make replays drift apart between browsers.
 * These versions use only + - * / and sqrt, which IEEE 754 rounds the same way everywhere.
 * Method: reduce the argument to a small range, then a Taylor or atanh series long enough for double precision there.
 * Reduction constants (pi/2 and ln 2 split in two parts) follow the idea of fdlibm: https://www.netlib.org/fdlibm/
 */

export const PI = Math.PI;
const HALF_PI_HI = 1.5707963267341256;      // first 33 bits of pi/2, so that k * HI is exact for moderate k
const HALF_PI_LO = 6.077100506506192e-11;   // the rest of pi/2
const LN2_HI = 0.6931471803691238;          // ln 2, split the same way
const LN2_LO = 1.9082149292705877e-10;

/** sin on [-pi/4, pi/4]: x - x^3/3! + x^5/5! ... */
function sinCore(x: number): number {
  const z = x * x;
  return x * (1 + z * (-1 / 6 + z * (1 / 120 + z * (-1 / 5040 + z * (1 / 362880 + z * (-1 / 39916800 + z * (1 / 6227020800 - z / 1307674368000)))))));
}
/** cos on [-pi/4, pi/4]: 1 - x^2/2! + x^4/4! ... */
function cosCore(x: number): number {
  const z = x * x;
  return 1 + z * (-1 / 2 + z * (1 / 24 + z * (-1 / 720 + z * (1 / 40320 + z * (-1 / 3628800 + z * (1 / 479001600 - z / 87178291200))))));
}

/** Quarter turns are removed first; the remainder picks which core series and sign to use. */
function quarter(x: number, shift: number): number {
  if (!Number.isFinite(x)) return 0;
  const k = Math.round(x / (HALF_PI_HI + HALF_PI_LO));
  const r = x - k * HALF_PI_HI - k * HALF_PI_LO;
  switch ((((k + shift) % 4) + 4) % 4) {
    case 0: return sinCore(r);
    case 1: return cosCore(r);
    case 2: return -sinCore(r);
    default: return -cosCore(r);
  }
}
export const sin = (x: number): number => quarter(x, 0);
export const cos = (x: number): number => quarter(x, 1);
export const tan = (x: number): number => sin(x) / cos(x);

/** atan: halve the angle twice with atan(x) = 2 atan(x / (1 + sqrt(1 + x^2))), then the Gregory series on a small argument. */
export function atan(x: number): number {
  if (x > 1) return PI / 2 - atan(1 / x);
  if (x < -1) return -PI / 2 - atan(1 / x);
  const a = x / (1 + Math.sqrt(1 + x * x));
  const b = a / (1 + Math.sqrt(1 + a * a));
  const z = b * b;
  let sum = 0;
  for (let n = 27; n >= 1; n -= 2) sum = 1 / n - z * sum;
  return 4 * b * sum;
}
export function atan2(y: number, x: number): number {
  if (x > 0) return atan(y / x);
  if (x < 0) return y >= 0 ? atan(y / x) + PI : atan(y / x) - PI;
  return y > 0 ? PI / 2 : y < 0 ? -PI / 2 : 0;
}
export const acos = (x: number): number => atan2(Math.sqrt(Math.max(0, 1 - x * x)), x);
export const asin = (x: number): number => atan2(x, Math.sqrt(Math.max(0, 1 - x * x)));

/** 2^k for whole k, built by repeated squaring so that no library pow is involved. */
function twoTo(k: number): number {
  let base = k < 0 ? 0.5 : 2, n = Math.abs(k), out = 1;
  while (n > 0) { if (n % 2 === 1) out *= base; base *= base; n = Math.floor(n / 2); }
  return out;
}
/** exp: x = k ln 2 + r with |r| <= ln2 / 2, then the Taylor series of e^r. */
export function exp(x: number): number {
  if (x > 709) return Infinity;
  if (x < -745) return 0;
  const k = Math.round(x / (LN2_HI + LN2_LO));
  const r = x - k * LN2_HI - k * LN2_LO;
  let sum = 1;
  for (let n = 14; n >= 1; n--) sum = 1 + (r / n) * sum;
  return sum * twoTo(k);
}
/** ln: scale into [sqrt(1/2), sqrt(2)], then 2 atanh((m-1)/(m+1)). */
export function log(x: number): number {
  if (x <= 0) return x === 0 ? -Infinity : NaN;
  let k = 0, m = x;
  while (m > 1.4142135623730951) { m /= 2; k++; }
  while (m < 0.7071067811865476) { m *= 2; k--; }
  const s = (m - 1) / (m + 1), z = s * s;
  let sum = 0;
  for (let n = 23; n >= 1; n -= 2) sum = 1 / n + z * sum;
  return k * LN2_HI + (2 * s * sum + k * LN2_LO);
}
/** x^y. Whole powers are multiplied out exactly as written; other powers go through exp and log. Negative bases keep their sign for odd y. */
export function pow(x: number, y: number): number {
  if (y === Math.round(y) && Math.abs(y) <= 64) {
    let out = 1, base = y < 0 ? 1 / x : x, n = Math.abs(y);
    while (n > 0) { if (n % 2 === 1) out *= base; base *= base; n = Math.floor(n / 2); }
    return out;
  }
  if (x === 0) return y > 0 ? 0 : Infinity;
  return x < 0 ? NaN : exp(y * log(x));
}

/** Wrap an angle into (-pi, pi]. */
export function wrapAngle(a: number): number {
  const t = 2 * PI, r = a - t * Math.floor(a / t);
  return r > PI ? r - t : r;
}

/** One step of the mulberry32 generator, a public-domain 32-bit generator: state in, [new state, number in 0..1) out. */
export function random(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [s, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}
