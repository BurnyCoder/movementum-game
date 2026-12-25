/** Draws the training aids over the picture: view angles, bars, timing. The numbers come from src/game/aids.ts. */
import { ANGLES, angleGains, gauges, pathAhead, Timing } from '../game/aids';
import type { Session } from '../game/session';
import type { Ctx } from '../forms/context';
import type { Program } from '../forms/context';
import type { World } from '../sim/types';
import { beat, game, settings, speedText } from './store';

export const timing = { now: new Timing() };
/** Upper ends of the stored numbers, looked up once per stack. */
let known: Program | null = null, ends = new Map<string, number>(), fuses = new Map<number, number>();
function endsOf(P: Program, w: World): Map<string, number> {
  if (known === P) return ends;
  known = P; ends = new Map(); fuses = new Map();
  const c: Ctx = { P, w, b: w.bodies[0]!, dt: P.dt, step: P.dt, now: w.yourTime, raise: () => undefined };
  for (const r of P.sets[0]!.all) if (r.form === 'memory' && r.given.has('largest') && !r.s.name!.startsWith('#')) { const x = r.n.largest!(c); if (x > 0 && x < 1000) ends.set(r.s.name!, x); } // larger ends belong to clocks and open numbers, not to charges
  return ends;
}

function Angles({ s }: { s: Session }) {
  void beat.value; // draws again only when a signal it reads has changed
  const b = s.w.bodies[0]!, gain = angleGains(s.P, s.w, { keys: b.keys, yaw: game.controls!.yaw, pitch: game.controls!.pitch }), most = Math.max(1, ...gain.map(Math.abs)), best = gain.indexOf(Math.max(...gain)), a = ANGLES[best]!, flat = Math.max(...gain) - Math.min(...gain) < 0.05;
  const text = flat ? 'every direction is the same now' : gain[best]! <= 0.05 ? 'no direction speeds you up now' : a === 0 ? 'keep looking where you look' : `look ${Math.abs(a)}° to the ${a > 0 ? 'left' : 'right'}`;
  return (
    <div class="angles" role="img" aria-label={text}>
      <svg viewBox="0 0 290 52">{gain.map((g, i) => { const h = Math.max(1, 20 * Math.sqrt(Math.abs(g) / most)); return <rect key={ANGLES[i]} x={i * 10 + 1} width="8" y={g > 0 ? 20 - h : 21} height={h} rx="2" fill={g > 0 ? 'var(--series-1)' : 'var(--series-2)'} opacity={i === best && !flat ? 1 : 0.6} />; })}
        <line x1="145" x2="145" y1="0" y2="42" stroke="#fff" stroke-width="1.5" />{[0, 5, 14, 23, 28].map((i) => <text key={i} x={i * 10 + 5} y="51" text-anchor="middle">{Math.abs(ANGLES[i]!)}°</text>)}</svg>
      <span>{text}{!flat && gain[best]! > 0.05 && `: +${speedText(gain[best]!)} ${settings.value.units} per second`}</span>
    </div>
  );
}
export function Aids({ s, on }: { s: Session; on: boolean }) {
  void beat.value;
  const o = settings.value, still = s.w.bodies[0]!, g = o.aidBars ? gauges(s.w, endsOf(s.P, s.w), fuses) : [], t = timing.now, fresh = t.last && s.w.time - t.last.at < 1.5 && s.w.time >= t.last.at ? t.last : null;
  const good = t.all.filter((x) => Math.abs(x) <= 1.5 * s.P.dt).length;
  game.scene?.setPath(on && o.aidPath && !s.paused ? pathAhead(s.P, s.w, { keys: still.keys, yaw: still.yaw, pitch: still.pitch }) : null);
  if (!on) return null;
  return (
    <>
      {o.aidAngle && <Angles s={s} />}
      {g.length > 0 && <div class="gauges">{g.map((x, i) => <div key={x.label + i}><span class="row fine"><span class="grow">{x.label}</span><span>{x.text}</span></span><i><i style={{ width: `${100 * Math.max(0, x.share)}%` }} /></i></div>)}</div>}
      {o.aidTiming && fresh && <div class="timing">Jump {Math.abs(fresh.off) <= s.P.dt / 2 ? 'exactly on landing' : `${Math.round(Math.abs(fresh.off) * 1000)} ms ${fresh.off > 0 ? 'late' : 'early'}`}<span class="fine dim">{good} of your last {t.all.length} within one step</span></div>}
    </>
  );
}
