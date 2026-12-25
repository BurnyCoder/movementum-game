/**
 * Validation, part 2 (reports/preregistration.md): the same flights and slides in our rows and in two public re-implementations of the original games.
 * Our side prepares starts and inputs, experiments/public/reference.mjs answers in its own process, and the paths are compared.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KEYS } from '../src/forms/vocabulary';
import { begin, change, runDemo, stageOf } from '../src/hands/demo';
import type { Registry } from '../src/rows/registry';
import type { Block } from '../src/rows/schema';
import { step } from '../src/sim/schedule';
import { root } from '../tools/data';
import { log, writeJson } from './pool';

const FOLDER = join(root, 'experiments', 'public'), rad = Math.PI / 180, key = (k: string): number => 1 << (KEYS as readonly string[]).indexOf(k);
/** Views over time (yaw and pitch in radians), chosen to visit every branch of the flight rule: level, dive and pull up, tight turns, steep climbs. */
const FLIGHTS: { name: string; rocket?: boolean; view: (tick: number) => [number, number] }[] = [
  { name: 'level', view: () => [0, 0] },
  { name: 'dive and pull up', view: (t) => [0, (t % 120 < 60 ? -40 : 30) * rad] },
  { name: 'spiral', view: (t) => [3 * t * rad, (-10 + 20 * Math.sin(t / 20)) * rad] },
  { name: 'steep and jerky', view: (t) => [(t % 50) * 7 * rad, [-80, 60, -20, 85][Math.floor(t / 25) % 4]! * rad] },
  { name: 'rocket, climbing turn', rocket: true, view: (t) => [t * rad, 20 * rad] },
];
const TICKS = 400, WARM = 4, PIXEL = 0.1, FRAME = 1 / 40, GAP = 9.5, FALL = 0.175;

/** Our path: the wings open in the first ticks, then every tick follows the view. */
function fly(reg: Registry, f: (typeof FLIGHTS)[number]): { start: number[]; path: number[][]; perTick: number } {
  const id = f.rocket ? 'elytra-rocket-minecraft' : 'elytra-minecraft', s = stageOf(reg, reg.block(id)), w = begin(s), me = w.bodies[0]!, perTick = s.P.dt, v = (): number[] => [me.v.x, me.v.y, me.v.z].map((x) => x * perTick);
  for (let i = 0; i < WARM; i++) step(s.P, w, { keys: i === 1 ? key('jump') : 0, yaw: 0, pitch: 0 });
  const start = v(), path: number[][] = [];
  for (let t = 0; t < TICKS; t++) { const [yaw, pitch] = f.view(t); step(s.P, w, { keys: f.rocket ? key('fire') : 0, yaw, pitch }); path.push(v()); }
  return { start, path, perTick };
}
/** Our throw out of a stack of n lines: the highest upward speed, and the free fall of the tick before it, which gives the start for the other side. */
function fling(reg: Registry, n: number): { up: number; height: number; next: number } {
  const b: Block = structuredClone(reg.block('line-rider-fling')), zone = (b.demo!.room as { pieces: { at: number[]; size: number[]; zone?: boolean }[] }).pieces.find((p) => p.zone)!, low = 0.95;
  change(b, 0, { set: `min(${n}, 11) - 1` });
  zone.size[1] = Math.max(0.2, (n - 1) * GAP * PIXEL); zone.at[1] = low + zone.size[1] / 2;
  const s = stageOf(reg, b), w = begin(s), me = w.bodies[0]!, plain = stageOf(reg, b, [{ id: b.demo!.on!, strength: 1 }]), free = begin(plain);
  let height = me.p.y;
  for (let i = 0; i < 20; i++) {
    height = me.p.y;
    step(s.P, w, { keys: 0, yaw: 0, pitch: 0 }); step(plain.P, free, { keys: 0, yaw: 0, pitch: 0 });
    if (me.v.y > 1) return { up: me.v.y, height, next: free.bodies[0]!.p.y };
  }
  return { up: 0, height, next: height };
}

/** Our speed after riding on n red lines for so many frames, plus the one tick in which the zone is entered. */
function ride(reg: Registry, n: number, frames: number): number {
  const b: Block = structuredClone(reg.block('red-lines-line-rider'));
  change(b, 0, { add: `${n} * 0.1 w/t` });
  b.demo!.seconds = (frames + 1) * FRAME;
  return runDemo(reg, b).value;
}

export async function comparePublic(reg: Registry): Promise<void> {
  if (!existsSync(join(FOLDER, 'node_modules'))) throw new Error('First run "npm install" in experiments/public.');
  const flights = FLIGHTS.map((f) => ({ f, ours: fly(reg, f) })), stacks = [1, 2, 4, 8, 16].map((n) => ({ n, ours: fling(reg, n) })), red = [1, 10, 100].flatMap((n) => [1, 10].map((frames) => ({ n, frames }))), tasks = join(root, 'build', 'public-tasks.json'), answers = join(root, 'build', 'public-answers.json');
  writeFileSync(tasks, JSON.stringify({
    glides: flights.map(({ f, ours }) => ({ start: ours.start, rocket: f.rocket, views: Array.from({ length: TICKS }, (_, t) => f.view(t)) })),
    rides: [
      ...stacks.map(({ n, ours }) => ({ frames: 1, position: { x: 100, y: -ours.height / PIXEL }, velocity: { x: 5, y: (ours.height - ours.next) / PIXEL - FALL }, lines: Array.from({ length: n }, (_, i) => ({ x1: 0, x2: 400, y1: -(i + 1) * GAP, y2: -(i + 1) * GAP })) })),
      ...red.map(({ n, frames }) => ({ frames, position: { x: 10, y: -0.05 }, velocity: { x: 3.3, y: 0 }, lines: Array.from({ length: n }, (_, i) => ({ red: true, x1: 0, x2: 4000, y1: i * 0.001, y2: i * 0.001 })) })),
    ],
  }));
  execFileSync(process.execPath, [join(FOLDER, 'reference.mjs'), tasks, answers], { stdio: 'inherit' });
  const theirs = JSON.parse(readFileSync(answers, 'utf8')) as { glides: number[][][]; rides: number[][] }, rows: Record<string, unknown>[] = [];
  flights.forEach(({ f, ours }, i) => {
    const far = Math.max(...ours.path.map((v, t) => Math.hypot(...v.map((x, k) => x - theirs.glides[i]![t]![k]!)))), fast = Math.max(...ours.path.map((v) => Math.hypot(...v)));
    rows.push({ with: 'prismarine-physics', what: `glide: ${f.name}`, ticks: TICKS, 'largest speed': fast / ours.perTick, 'largest difference': far / ours.perTick, same: far <= 0.01 * fast });
  });
  stacks.forEach(({ n, ours }, i) => { const up = (-theirs.rides[i]![1]! * PIXEL) / FRAME; rows.push({ with: 'lr-core', what: `${n} stacked lines, speed upwards`, ours: ours.up, theirs: up, same: Math.abs(ours.up - up) <= 0.01 * Math.abs(up) }); });
  red.forEach(({ n, frames }, i) => { const own = ride(reg, n, frames), x = (theirs.rides[stacks.length + i]![0]! * PIXEL) / FRAME; rows.push({ with: 'lr-core', what: `${n} red lines, speed after ${frames} frames`, ours: own, theirs: x, same: Math.abs(own - x) <= 0.01 * x }); });
  writeJson('results/validation/public.json', rows);
  for (const r of rows) log(`public: ${JSON.stringify(r)}`);
}
