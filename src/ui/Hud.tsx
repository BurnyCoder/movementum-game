/** What you see while playing: speed, time, keys, hints, and buttons for the panels. */
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { toggleBuild } from './building';
import { Aids } from './Aids';
import type { Key } from '../forms/vocabulary';
import { KEYS } from '../forms/vocabulary';
import type { Program } from '../forms/context';
import { hears } from '../finder/bot';
import { keyName, keySign } from '../game/input';
import { begin, stageOf } from '../hands/demo';
import { Performer } from '../hands/perform';
import type { Block } from '../rows/schema';
import { ownIn, stacksOf, TOO_LONG, tooLong } from '../rows/share';
import { flatLen, len, sub, type Vec } from '../sim/vec';
import { beat, blockOf, chosen, finished, game, ghost, hint, level, mode, reg, say, settings, speedText, start, unitFactor, UNIT_HELP, warn, watch, wheel, wheelValue } from './store';
import { causeIsOrdinary, labBlock, raceDemo, startOver, toggleBlock, toggleCause, watchDemo } from '../modes/lab';
import { LineChart } from './Chart';
import { Searching } from './Finder';
import { copyLink, Side } from './Panels';
import { showing, toggle } from './panel';
import { best as record, category, CATEGORIES, CATEGORY_HELP } from '../modes/records';
import { gap } from '../modes/run';
import { show } from '../rows/sliders';
import type { Replay, Session } from '../game/session';

const clock = (t: number): string => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const SHOWN: Key[] = ['swap', 'forward', 'dash', 'left', 'back', 'right', 'sprint', 'crouch', 'fire'];
/** Few tricks need these, so they are only shown while something that is on, or a piece of the map, listens to them. */
const RARE: Key[] = ['use', 'alt', 'load', 'pause'];
/** The rare keys of the running rules, looked up once per stack. */
let known: Program | null = null, rare: Key[] = [];
function rareKeys(s: Session): Key[] {
  if (known !== s.P) { known = s.P; const text = JSON.stringify([s.stack.blocks, s.level.pieces.map((p) => p.rules)]); rare = RARE.filter((k) => hears(text, k)); }
  return rare;
}
/** The simulation calls a rule by its place, "2.1" for block 2, rule 1. Here it gets the name on the card. */
function sourceName(s: Session, k: string): string {
  if (k.startsWith('p')) { const p = s.level.pieces[Number(k.slice(1).split('.')[0])] as { name?: string; tags?: string[] } | undefined; return p?.name ?? p?.tags?.[0] ?? 'the level'; }
  const [i, r] = k.split('.'), c = s.setup.chosen.filter((x) => x.strength > 0)[Number(i)];
  if (!c) return k === 'hit' || k === '#contact' ? 'Walls and floor' : k;
  const rule = s.stack.blocks[Number(i)]?.rules[Number(r)];
  return `${blockOf(c).name}: ${String(rule?.tag ?? rule?.form ?? r)}`;
}

/** Keys of the interface that are named before you play. In a puzzle only its own tricks count, so nothing is said about adding others. */
const START: [code: string, does: string][] = [['Tab', 'stack'], ['KeyB', 'add a glitch'], ['KeyR', 'restart'], ['KeyZ', 'hold to rewind']], PUZZLE: typeof START = [['Tab', 'tricks'], ...START.slice(2)];
function StartHint() {
  const free = (code: string): boolean => !game.controls!.holder(code);
  return (
    <div class="start-hint"><b>Click{free('Enter') && ' or press Enter'} to play</b><br />
      <span class="dim fine">{(mode.value === 'puzzle' ? PUZZLE : START).filter(([code]) => free(code)).map(([code, does]) => <span key={code}><kbd>{keyName(code)}</kbd> {does} &nbsp; </span>)}<kbd>Esc</kbd> free the mouse</span></div>
  );
}

export function Hud() {
  void beat.value;
  const s = game.session;
  if (!s) return null;
  const b = s.w.bodies[0]!, timed = level.value?.pieces.some((p) => p.tags?.includes('goal') || p.kind === 'goal'), run = game.run, unit = settings.value.units, down = (k: Key): boolean => (b.keys & (1 << KEYS.indexOf(k))) !== 0;
  // The list follows from the stack at the start of the run, as in finish(): what the level hands out on the way does not change it.
  const kind = level.value && timed ? category(reg, level.value, s.begun.chosen, s.begun.body, s.spoiled) : null, best = kind ? record(level.value!.id, kind.list, kind.style) : null, active = game.controls?.active || game.demo || game.rerun || showing();
  return (
    <div class="hud">
      <div class="cross" aria-hidden="true" />
      {/* One column from the speed upwards, so that boxes push each other up instead of overlapping. */}
      <div class="low">
        {!active && !finished.value && <StartHint />}
        {s.w.runaway && <div class="hint">Runaway through "{sourceName(s, s.w.runaway)}": the speed reached the limit of the number range. Lower a strength or press R.</div>}
        {hint.value && <div class="hint">{hint.value}</div>}
        <Aids s={s} on={Boolean(active)} />
        {s.speed !== 1 && <span class="pill">Time ×{s.speed}</span>}
        <div class="speed" aria-label="Speed"><b>{speedText(flatLen(b.v))}</b><span title={UNIT_HELP[unit]}>{unit}{Math.abs(b.v.y) > 0.5 && ` · ${b.v.y > 0 ? '↑' : '↓'} ${speedText(Math.abs(b.v.y))}`}{b.stuck && ' · stuck'}{b.action && ` · ${b.action.name}`}</span></div>
      </div>
      {timed && run && <div class="clock">{clock(run.time)}<div>{run.checkpoints[1] > 0 && `checkpoint ${run.checkpoints[0]} of ${run.checkpoints[1]}`}{best && ` · best ${clock(best.time)}`}</div><LastSplit splits={run.splits} other={(best ?? ghost.value?.run)?.splits} />{kind && mode.value === 'speedrun' && <div title={CATEGORY_HELP[kind.list]}>{CATEGORIES[kind.list]}{ghost.value && ` · racing ${ghost.value.whose}`}</div>}</div>}
      {/* One column again: the slider of the mouse wheel sits on top of the keys, however many there are. */}
      <div class="corner">
        <WheelBar />
        {settings.value.keys && <div class="keys" aria-hidden="true">{[...SHOWN, ...rareKeys(s)].map((k) => <i key={k} class={down(k) ? 'down' : ''}>{keySign(game.controls!.bindings[k][0]!)}</i>)}<i class={`wide ${down('jump') ? 'down' : ''}`}>jump</i></div>}
      </div>
      <div class="on-list">{chosen.value.map((c) => <span class="pill" key={c.id}>{blockOf(c).name}{c.strength !== 1 && ` ×${c.strength.toFixed(2)}`}</span>)}</div>
    </div>
  );
}

/** The time at the checkpoint you passed last, and how far you were ahead (−) or behind (+) there. */
function LastSplit({ splits, other }: { splits: number[]; other?: number[] }) {
  const i = splits.length - 1;
  return i < 0 ? null : <div>{clock(splits[i]!)} <Gap time={splits[i]!} other={other?.[i]} /></div>;
}
function Gap({ time, other }: { time: number; other?: number }) { return <b class={other !== undefined && time > other ? 'behind' : 'ahead'}>{gap(time, other)}</b>; }

/** The slider under the mouse wheel. */
function WheelBar() {
  const w = wheel.value, c = w && chosen.value.find((x) => x.id === w.id);
  if (!w || !c) return null;
  const x = wheelValue(w, c);
  return <div class="wheel"><span>{w.label}: <b>{show(x)}{w.unit && ` ${w.unit}`}</b></span><i><i style={{ width: `${(100 * (x - w.lo)) / (w.hi - w.lo)}%` }} /></i><span class="dim fine">mouse wheel or + −</span></div>;
}

/** Does the ghost of this demo go anywhere? If not, there is nothing to race. Most answers come after a few ticks, long before the whole ghost would be ready. */
function goes(b: Block): boolean {
  const s = stageOf(reg, b), w = begin(s), hands = new Performer(s.demo.hands, b.units), start = w.bodies[0]!.p;
  let from: Vec | null = null;
  for (let left = Math.round(s.demo.seconds / s.P.dt); left > 0; left--) {
    hands.run(s.P, w);
    const { p, keys } = w.bodies[0]!;
    if (from) { if (len(sub(p, from)) > 0.01) return true; } else if (keys !== 0 || len(sub(p, start)) > 0.1) from = p; // here the clock of a run starts, and with it the ghost
  }
  return false;
}

export function TopBar() {
  const lab = mode.value === 'lab' && labBlock.value ? reg.block(labBlock.value) : null, ordinary = lab && causeIsOrdinary(), race = useMemo(() => lab !== null && goes(lab), [lab]);
  return (
    <nav class="top" aria-label="Game">
      <button onClick={() => { game.controls?.release(); mode.value = 'home'; }}>Menu</button>
      <button onClick={() => toggle('stack')}>{mode.value === 'puzzle' ? 'Tricks' : 'Stack'}</button>
      {mode.value !== 'puzzle' && <button onClick={() => toggle('catalogue')}>Add</button>}
      <button onClick={() => toggle('live')}>Graphs</button>
      {mode.value !== 'puzzle' && <><button onClick={() => toggle('finder')}>Find glitches</button><button onClick={toggleBuild}>Build</button></>}
      <button onClick={() => toggle('settings')}>Settings</button>
      {lab && <><button class="main" onClick={watchDemo}>Watch demo</button>{(race || ghost.value) && <button onClick={raceDemo}>{ghost.value ? 'No ghost' : 'Race the demo'}</button>}<button onClick={startOver}>Start again</button>
        {ordinary !== null && <button onClick={toggleCause} title="Sets what we name as the cause to an ordinary value and changes nothing else.">{ordinary ? 'Back to the trick' : 'Set its cause to an ordinary value'}</button>}
        <button onClick={toggleBlock}>{chosen.value.some((c) => c.id === lab.id) ? 'Turn it off' : 'Turn it on'}</button></>}
      <Searching />
    </nav>
  );
}

/** Speed over time and what caused it. The bars come from the ledger that the simulation keeps for every rule. */
export function LivePanel() {
  void beat.value;
  const s = game.session;
  if (!s) return null;
  const factor = unitFactor[settings.value.units], sums = new Map<string, number>();
  for (const [k, v] of Object.entries(s.w.ledger)) { const name = sourceName(s, k); sums.set(name, (sums.get(name) ?? 0) + v); }
  const rows = [...sums].filter(([, v]) => Math.abs(v * factor) >= 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 9), most = Math.max(1e-9, ...rows.map(([, v]) => Math.abs(v)));
  const p = s.w.bodies[0]!;
  return (
    <Side title="Graphs">
      <LineChart title="Speed" values={s.history.map((v) => v * factor)} step={0.1} unit={settings.value.units} />
      <div class="ledger"><h3>Where your speed came from</h3>
        <p class="dim fine">Total speed won or lost per rule since the start, in {settings.value.units}. Blue adds, orange takes away.</p>
        {rows.length === 0 && <p class="dim">Move to see it fill.</p>}
        {rows.map(([k, v]) => <div key={k}><div class="row fine"><span class="grow">{k}</span><span>{v > 0 ? '+' : '−'}{Math.round(Math.abs(v * factor)).toLocaleString('en')}</span></div><div class={`b ${v < 0 ? 'neg' : ''}`} style={{ width: `${(100 * Math.abs(v)) / most}%` }} /></div>)}
      </div>
      <table class="simple"><tbody>
        {([['Total speed', `${speedText(len(p.v))} ${settings.value.units}`], ['Height of your feet', `${p.p.y.toFixed(1)} m`], ['Standing', p.standing ? 'yes' : 'no'], ['Ticks per second', String(Math.round(1 / s.P.dt))], ...Object.entries(p.mem).filter(([k]) => !k.startsWith('#') && k !== 'blast strength').slice(0, 12).map(([k, v]): [string, string] => [`Memory: ${k}`, v.toFixed(2)])] as [string, string][]).map(([k, v]) => <tr key={k}><td>{k}</td><td class="num">{v}</td></tr>)}
      </tbody></table>
    </Side>
  );
}

/** Where time was won or lost: every checkpoint of the run, next to your best run, or else the one you raced. */
function Splits({ splits, other, whose }: { splits: number[]; other?: number[]; whose?: string }) {
  return (
    <table class="simple"><tbody>
      {other && <tr class="dim"><td>Checkpoint</td><td class="num">Time</td><td class="num">Against {whose}</td></tr>}
      {splits.map((t, i) => <tr key={i}><td>{i + 1}</td><td class="num">{clock(t)}</td>{other && <td class="num"><Gap time={t} other={other[i]} /></td>}</tr>)}
    </tbody></table>
  );
}

function save(r: Replay): void {
  if (tooLong(r)) { warn(`${TOO_LONG} to be played again from a file.`); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: 'application/json' })); a.download = `movementum-${typeof r.level === 'string' ? r.level : 'own-level'}-${(r.time ?? 0).toFixed(2)}.json`; a.click(); URL.revokeObjectURL(a.href);
  if (ownIn(reg, stacksOf(r)).length) say('The file only names your own blocks, so it plays only where they are. A link takes them along.', 8);
}

/** The end of a run. While this dialog is open the browser keeps the focus in it, and nothing behind it can be used: https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal */
export function Finish({ children }: { children: ComponentChildren }) {
  const f = finished.value, l = level.value, box = useRef<HTMLDialogElement>(null), text = useRef<HTMLDivElement>(null);
  // The text gets the focus and not "Again", because you may still hold the key for jumping.
  useLayoutEffect(() => { box.current?.showModal(); text.current?.focus(); }, []);
  if (!f || !l) return null;
  const next = mode.value === 'puzzle' || mode.value === 'speedrun' ? reg.data.levels.filter((x) => x.mode === mode.value) : [], after = next[next.findIndex((x) => x.id === l.id) + 1];
  return (
    <dialog class="modal" aria-label="Run finished" ref={box} onClose={startOver}><div ref={text} tabIndex={-1}>
      <h2>{mode.value === 'puzzle' ? 'Solved' : l.name}</h2><div class="big">{clock(f.time)}</div>
      {mode.value !== 'puzzle' && <p class="dim">{CATEGORIES[f.list]}{f.style && `, ${reg.block(f.style).name}`}. {f.medal ? `${f.medal[0]!.toUpperCase()}${f.medal.slice(1)} medal. ` : ''}{f.unranked ? `${f.unranked} No ranking.` : f.old === null ? 'Your first time in this list.' : f.time < f.old.time ? `Faster than your best by ${(f.old.time - f.time).toFixed(2)} s.` : `Your best is ${clock(f.old.time)}.`}</p>}
      {f.splits.length > 0 && <Splits splits={f.splits} other={f.old?.splits ?? ghost.value?.run.splits} whose={f.old ? 'your best' : ghost.value?.whose} />}
      {l.after && !f.list.startsWith('anything') && <p>{String(l.after)}</p>}
      {!f.valid && <p class="problem">The check run did not end in the same place, so this time does not count. Please report it.</p>}
      {!f.kept && <p class="problem">This time could not be stored in this browser. Save the replay file to keep the run.</p>}
      <div class="row wrap centre"><button class="main" onClick={() => { startOver(); game.controls?.lock(); }}>Again</button>
        {after && <button onClick={() => start(after, mode.value)}>Next: {after.name}</button>}
        <button onClick={() => (mode.value = 'home')}>Menu</button></div>
      <div class="row wrap centre"><button class="small quiet" onClick={() => watch(f.replay)}>Watch it</button><button class="small quiet" onClick={() => save(f.replay)}>Save replay file</button>
        <button class="small quiet" onClick={() => void copyLink(f.replay)}>Copy a link to race me</button></div>
    </div>{children}</dialog>
  );
}
