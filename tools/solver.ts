/**
 * Finds a run through a level: a beam search over time. All runs that have lasted equally long are compared by how far along the route they are;
 * the best few are kept and continued with many short random moves. Beam search: https://en.wikipedia.org/wiki/Beam_search. Going back to stored
 * states instead of starting over is the idea of Go-Explore, https://arxiv.org/abs/1901.10995.
 * The result is an ordinary replay. The solver gets no help from the simulation: it only sends keys and view angles, like a player.
 */
import { goalsOf, type Goals } from './route';
import { random, randomSegment, keysUsed, Player } from '../src/finder/bot';
import type { Program } from '../src/forms/context';
import { KEYS, type Key } from '../src/forms/vocabulary';
import { yawOf } from '../src/forms/readings';
import { entered, handed, refit, Session, type Setup } from '../src/game/session';
import { Performer, type Hands } from '../src/hands/perform';
import type { Best } from '../src/modes/records';
import { Run } from '../src/modes/run';
import { compile, type Stack } from '../src/rows/compile';
import type { Chosen, Registry } from '../src/rows/registry';
import type { PieceData, Units } from '../src/rows/schema';
import { wrapAngle, atan2 } from '../src/sim/dmath';
import { quantize } from '../src/sim/replay';
import { step } from '../src/sim/schedule';
import { copyWorld } from '../src/sim/snapshot';
import type { Input, World } from '../src/sim/types';
import { dot, flatLen, len, sub, unit, type Vec } from '../src/sim/vec';

type Next = (P: Program, w: World) => Input;
/** The rules in force: they change on the way when the level hands out blocks. */
interface Rules { chosen: Chosen[]; P: Program; stack: Stack; keys: Key[]; ready: ReturnType<typeof handsOf> }
/** A chain of played pieces: each state only stores its own inputs and where it came from. */
interface State { w: World; rules: Rules; from: State | null; inputs: Input[]; at: number; seen: number; score: number }
export interface Options { keep: number; tries: number; limit: number; seed: number; /** Metres of progress that one m/s towards the goal is worth. */ look: number; log?: (text: string) => void }
export const DEFAULTS: Options = { keep: 40, tries: 24, limit: 90, seed: 1, look: 0.5 };
/** Runs are grouped by their length in steps of this many seconds. */
const SLICE = 0.25;

const bit = (k: Key): number => 1 << KEYS.indexOf(k);
const eye = (w: World): Vec => w.bodies[0]!.p;

/** Hands of the blocks in the stack that do not point in fixed directions of the world can be used as ready-made moves. */
function handsOf(reg: Registry, s: Setup): { hands: Hands; units: Units; seconds: number }[] {
  return s.chosen.flatMap((c) => { const b = reg.block(c.id), d = b.demo; return d && d.seconds < 6 && !JSON.stringify(d.hands).includes('"vec"') ? [{ hands: d.hands, units: b.units ?? {}, seconds: d.seconds }] : []; });
}

/** The stack after entering a piece: blocks that it gives or takes, and its slider at the value the level was built for. */
function changed(chosen: Chosen[], p: PieceData): Chosen[] {
  const next = handed(chosen, p), t = p.tune;
  return t?.best === undefined ? next : next.map((c) => (c.id === t.id ? { ...c, edits: { ...c.edits, [t.path]: t.unit ? `${t.best} ${t.unit}` : t.best } } : c));
}

export function solve(reg: Registry, setup: Setup, options: Partial<Options> = {}): Best | null {
  const o = { ...DEFAULTS, ...options }, d = random(o.seed), pick = <T>(l: readonly T[]): T => l[Math.floor(d() * l.length)]!, between = (a: number, b: number): number => a + d() * (b - a);
  const s = new Session(reg, setup), goals: Goals = goalsOf(s.level), cache = new Map<string, Rules>();
  const rulesFor = (chosen: Chosen[]): Rules => {
    const id = JSON.stringify(chosen), old = cache.get(id);
    if (old) return old;
    const stack = reg.stack(chosen, setup.body, setup.controls), P = compile(stack, s.level), r = { chosen, P, stack, keys: [...keysUsed(P, stack), ...(JSON.stringify(stack.blocks).includes('load"') ? ['load' as const] : [])], ready: handsOf(reg, { ...setup, chosen }) };
    cache.set(id, r);
    return r;
  };
  const layers = Math.ceil(o.limit / SLICE), open: State[][] = Array.from({ length: layers + 12 }, () => []);
  let best: State | null = null, limit = o.limit;

  const presses = (keys: Key[]): number => { let m = 0; for (const k of keys) if (d() < 0.3) m |= bit(k); return m; };
  /** One random move for a state: how it plays and how long. */
  const move = (x: State): { next: Next; seconds: number } => {
    const { P, keys, ready } = x.rules, driving = P.controls.faces === 'steering';
    const kind = d(), seconds = pick([0.25, 0.25, 0.5, 0.5, 0.75, 1, 1.5, ...(d() < 0.1 ? [3, 4] : [])]), hold = presses(keys), tapped = presses(keys), every = pick([1, 2, 3, 5, 8, 15]), off = pick([0, 0, 0, between(-0.3, 0.3), between(-1.2, 1.2), between(-Math.PI, Math.PI)]), start = x.w.tick;
    const pitchKind = d(), pitch = pick([0, 0, -1.55, -1.2, between(-1.55, 0.8)]);
    const tap = (w: World): number => (Math.floor((w.tick - start) / every) % 2 === 0 ? tapped : 0) | hold;
    const aim = (w: World): Vec => sub(goals.points[Math.min(x.at, goals.points.length - 1)]!.at, eye(w));
    const look = (w: World): number => { if (pitchKind > 0.3) return pitch; const a = aim(w); return atan2(a.y, flatLen(a)) + pitch * 0.2; };
    if (P.lock) { // seen from the side: left and right keys only, the other two point the aim
      const side = d() < 0.8 ? 0 : pick([1, -1, 2]), up = pick([0, 0, 0, bit('forward'), bit('back')]);
      return { seconds: Math.min(seconds, 0.75), next: (_, w) => { const s = side || Math.sign(aim(w).x); return { keys: tap(w) | up | (s === 2 ? 0 : bit(s > 0 ? 'right' : 'left')), yaw: 0, pitch: 0 }; } };
    }
    if (ready.length && kind < 0.18) { // what the block's own hands do, starting towards the next goal
      const h = pick(ready), p = new Performer(h.hands, h.units), yaw = yawOf(aim(x.w)) + off * 0.3;
      let first = true;
      return { seconds: Math.min(h.seconds, pick([0.25, 0.5, 1, 1.5, 2, 9])), next: (Q, w) => { if (first) { first = false; w.bodies[0]!.yaw = wrapAngle(yaw); } return p.next(Q, w); } };
    }
    if (kind < (driving ? 0.25 : 0.42)) { // walk or fly towards the next goal, looking a bit aside
      const way = pick(['forward', 'forward', 'forward', 'back', 'none'] as const), side = pick([0, 0, bit('left'), bit('right')]);
      return { seconds, next: (_, w) => ({ keys: tap(w) | side | (way === 'none' ? 0 : bit(way)), yaw: wrapAngle(yawOf(aim(w)) + off + (way === 'back' ? Math.PI : 0)), pitch: look(w) }) };
    }
    if (!driving && kind < 0.72) { // steer in the air: look along the travel, press the side key that turns towards the goal, or always the same one
      const fixed = pick([0, 0, 1, -1]), lean = pick([0, 0, 0.05, 0.12, 0.25, -0.1]), forward = d() < 0.15 ? bit('forward') : 0;
      return { seconds, next: (_, w) => { const v = w.bodies[0]!.v, travel = flatLen(v) > 0.3 ? yawOf(v) : yawOf(aim(w)), turn = fixed || Math.sign(wrapAngle(yawOf(aim(w)) - travel)) || 1; return { keys: tap(w) | forward | bit(turn > 0 ? 'left' : 'right'), yaw: wrapAngle(travel + lean * turn), pitch: look(w) }; } };
    }
    if (driving && kind < 0.97) { // turn the front towards the goal with the steering keys
      const way = d() < 0.9 ? bit('forward') : bit('back'), slack = pick([0.02, 0.1, 0.3]), extra = pick([0, 0, 0, 1, -1]);
      return { seconds, next: (_, w) => { const b = w.bodies[0]!, e = extra || (() => { const a = wrapAngle(yawOf(aim(w)) + off * 0.3 - b.face); return Math.abs(a) < slack ? 0 : Math.sign(a); })(); return { keys: tap(w) | way | (e > 0 ? bit('left') : e < 0 ? bit('right') : 0), yaw: b.face, pitch: look(w) }; } };
    }
    const seg = randomSegment(d, keys), p = new Player([seg]);
    return { seconds, next: (Q, w) => p.next(Q, w) };
  };

  /** Play a move from a state. Null when the run is lost. */
  const extend = (x: State, m = move(x)): void => {
    const ticks = Math.round(m.seconds / x.rules.P.dt), inputs: Input[] = [];
    let w = copyWorld(x.w), rules = x.rules;
    let at = x.at, seen = x.seen;
    for (let i = 0; i < ticks; i++) {
      const input = quantize(m.next(rules.P, w)); inputs.push(input);
      step(rules.P, w, input);
      for (const e of w.events) {
        if (e.name === 'x:void' || e.name === 'x:lost') return;
        const n = /^enter:#(\d+)$/.exec(e.name), piece = n ? Number(n[1]) : -1;
        if (piece >= 0 && goals.checkpoints.includes(piece)) seen |= 1 << goals.checkpoints.indexOf(piece);
        if (piece === goals.goal && seen === goals.all) {
          if (w.time < limit) { limit = w.time; best = { w, rules, from: x, inputs, at, seen, score: 0 }; o.log?.(`goal after ${w.time.toFixed(2)} s`); }
          return;
        }
      }
      for (const p of entered(w, s.level)) {
        const next = changed(rules.chosen, p);
        if (next !== rules.chosen) { rules = rulesFor(next); w = refit(rules.P, rules.stack, s.level, w); }
      }
      at = goals.next(w.bodies[0]!.p, at, seen);
      if (w.time >= limit) return;
    }
    const b = w.bodies[0]!, to = goals.points[at]!.at, way = unit(sub(to, b.p));
    // Speed towards the next point counts, but no more than what is needed to get there and carry on.
    // Being too low for the next point is bad unless the present climb will make up for it.
    const low = Math.max(0, to.y - 1.5 - b.p.y - (b.v.y > 0 ? (b.v.y * b.v.y) / 40 : 0));
    const score = goals.progress(b.p, at) - 2 * low + o.look * Math.min(dot(b.v, way), 80) + 0.1 * Math.min(len(b.v), 80);
    open[Math.round(w.time / SLICE)]?.push({ w, rules, from: x, inputs, at, seen, score });
  };

  const root: State = { w: copyWorld(s.w), rules: rulesFor(setup.chosen), from: null, inputs: [], at: 0, seen: 0, score: 0 };
  // A level may bring a run-up of its own ("hands"), for things that no step-by-step search would try, such as going in circles for a while.
  const script = s.level.hands as Hands | undefined;
  if (script) { const p = new Performer(script); extend(root, { seconds: script.steps.reduce((t, x) => t + (x.for ?? 0), 0), next: (Q, w) => p.next(Q, w) }); } else open[0]!.push(root);
  let far = 0;
  for (let i = 0; i < layers && i * SLICE < limit; i++) {
    // Part of the places is reserved for runs that touch something: the far ones in the air may all be falling.
    const flying = spread(open[i]!, Math.ceil(o.keep * 0.6)), taken = new Set(flying), kept = [...flying, ...spread(open[i]!.filter((x) => !taken.has(x) && (x.w.bodies[0]!.standing || x.w.bodies[0]!.contacts > 0)), o.keep - flying.length)];
    open[i] = [];
    if (kept[0] && i % 8 === 0) { far = kept[0].at; o.log?.(`${(i * SLICE).toFixed(1)} s: point ${far} of ${goals.points.length - 1}, ${kept.length} runs, ${flatLen(kept[0].w.bodies[0]!.v).toFixed(1)} m/s at ${Object.values(kept[0].w.bodies[0]!.p).map((v) => v.toFixed(0)).join(' ')}`); }
    for (const x of kept) for (let k = 0; k < (i === 0 ? o.keep * o.tries : o.tries); k++) extend(x);
  }
  return best ? record(reg, setup, best) : null;
}

/** The best states, at most a few from the same place with the same speed, so that one idea does not crowd out the others. */
function spread(l: State[], most: number): State[] {
  const cells = new Map<string, number>(), out: State[] = [];
  for (const x of l.sort((a, b) => b.score - a.score)) {
    const b = x.w.bodies[0]!, key = `${x.at}/${Math.round(b.p.x / 2)}/${Math.round(b.p.y / 2)}/${Math.round(b.p.z / 2)}/${Math.round(b.v.x / 3)}/${Math.round(b.v.y / 3)}/${Math.round(b.v.z / 3)}`, n = cells.get(key) ?? 0;
    if (n >= 2) continue;
    cells.set(key, n + 1); out.push(x);
    if (out.length >= most) break;
  }
  return out;
}

/** Play the found inputs in a real session, which gives the replay, the time and the path of the ghost. */
function record(reg: Registry, setup: Setup, x: State): Best {
  const parts: Input[][] = [];
  for (let y: State | null = x; y; y = y.from) parts.unshift(y.inputs);
  const s = new Session(reg, setup), run = new Run(s);
  for (const i of parts.flat()) {
    s.tick(i); run.tick();
    if (run.ended !== null) break;
    // The level gives and takes on its own; only the slider is turned by the player.
    for (const p of entered(s.w, s.level)) if (p.tune?.best !== undefined) s.restack(changed(s.setup.chosen, p));
  }
  if (run.ended === null) throw new Error('The recorded run does not reach the goal');
  return { time: run.time, splits: run.splits, path: run.path, step: run.step, replay: s.replay(run.time) };
}
