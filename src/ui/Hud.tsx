/** What you see while playing: speed, time, keys, hints, and buttons for the panels. */
import { toggleBuild } from './building';
import { Aids } from './Aids';
import type { Key } from '../forms/vocabulary';
import { KEYS } from '../forms/vocabulary';
import { flatLen, len } from '../sim/vec';
import { beat, body, chosen, finished, game, ghost, hint, level, message, mode, openCard, panel, play, reg, restart, say, settings, shareLink, speedText, watch, wheel, wheelValue } from './store';
import { labBlock, watchDemo, giveStart } from '../modes/lab';
import { LineChart } from './Chart';
import { Side } from './Panels';
import { best as record, category, CATEGORIES, CATEGORY_HELP } from '../modes/records';
import { show } from '../rows/sliders';
import type { Replay } from '../game/session';

const clock = (t: number): string => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const SHOWN: [Key, string][] = [['swap', 'Q'], ['forward', 'W'], ['dash', 'E'], ['left', 'A'], ['back', 'S'], ['right', 'D'], ['sprint', '⇧'], ['crouch', 'C'], ['fire', '●']];

export function Hud() {
  void beat.value;
  const s = game.session;
  if (!s) return null;
  const b = s.w.bodies[0]!, timed = level.value?.pieces.some((p) => p.tags?.includes('goal') || p.kind === 'goal'), run = game.run, unit = settings.value.units, down = (k: Key): boolean => (b.keys & (1 << KEYS.indexOf(k))) !== 0;
  const kind = level.value && timed ? category(reg, level.value, chosen.value, body.value, s.touched) : null, best = kind ? record(level.value!.id, kind.list, kind.style) : null, active = game.controls?.active || game.demo || game.rerun || panel.value !== 'none' || openCard.value;
  return (
    <div class="hud">
      <div class="cross" aria-hidden="true" />
      <div class="speed" aria-label="Speed"><b>{speedText(flatLen(b.v))}</b><span>{unit}{Math.abs(b.v.y) > 0.5 && ` · ${b.v.y > 0 ? '↑' : '↓'} ${speedText(Math.abs(b.v.y))}`}{b.stuck && ' · stuck'}{b.action && ` · ${b.action.name}`}</span></div>
      {timed && run && <div class="clock">{clock(run.time)}<div>{run.checkpoints[1] > 0 && `checkpoint ${run.checkpoints[0]} of ${run.checkpoints[1]}`}{best && ` · best ${clock(best.time)}`}</div>{kind && mode.value === 'speedrun' && <div title={CATEGORY_HELP[kind.list]}>{CATEGORIES[kind.list]}{ghost.value && ` · racing ${ghost.value.whose}`}</div>}</div>}
      <WheelBar />
      <Aids s={s} on={Boolean(active)} />
      {hint.value && <div class="hint">{hint.value}</div>}
      {message.value && <div class="toast" role="status">{message.value}</div>}
      {s.w.runaway && <div class="hint">Runaway: speed reached the limit of the number range. Lower a strength or press R.</div>}
      {settings.value.keys && <div class="keys" aria-hidden="true">{SHOWN.map(([k, t]) => <i key={k} class={down(k) ? 'down' : ''}>{t}</i>)}<i class={`wide ${down('jump') ? 'down' : ''}`}>jump</i></div>}
      <div class="on-list">{chosen.value.map((c) => <span class="pill" key={c.id}>{(c.own ?? reg.block(c.id)).name}{c.strength !== 1 && ` ×${c.strength.toFixed(2)}`}</span>)}</div>
      {!active && !finished.value && <div class="start-hint"><b>Click to play</b><br /><span class="dim fine"><kbd>Tab</kbd> stack &nbsp; <kbd>B</kbd> add a glitch &nbsp; <kbd>R</kbd> restart &nbsp; <kbd>Z</kbd> hold to rewind &nbsp; <kbd>Esc</kbd> free the mouse</span></div>}
    </div>
  );
}

/** The slider under the mouse wheel. */
function WheelBar() {
  const w = wheel.value, c = w && chosen.value.find((x) => x.id === w.id);
  if (!w || !c) return null;
  const x = wheelValue(w, c);
  return <div class="wheel"><span>{w.label}: <b>{show(x)}{w.unit && ` ${w.unit}`}</b></span><i><i style={{ width: `${(100 * (x - w.lo)) / (w.hi - w.lo)}%` }} /></i><span class="dim fine">mouse wheel or + −</span></div>;
}

export function TopBar() {
  const lab = mode.value === 'lab' && labBlock.value ? reg.block(labBlock.value) : null, toggle = (p: typeof panel.value): void => { game.controls?.release(); openCard.value = null; panel.value = panel.value === p ? 'none' : p; };
  return (
    <nav class="top" aria-label="Game">
      <button onClick={() => { game.controls?.release(); mode.value = 'home'; }}>Menu</button>
      <button onClick={() => toggle('stack')}>{mode.value === 'puzzle' ? 'Tricks' : 'Stack'}</button>
      {mode.value !== 'puzzle' && <button onClick={() => toggle('catalogue')}>Add</button>}
      <button onClick={() => toggle('live')}>Graphs</button>
      {mode.value !== 'puzzle' && <><button onClick={() => toggle('finder')}>Find glitches</button><button onClick={toggleBuild}>Build</button></>}
      <button onClick={() => toggle('settings')}>Settings</button>
      {lab && <><button class="main" onClick={watchDemo}>Watch demo</button><button onClick={() => { restart(); giveStart(); }}>Start again</button>
        <button onClick={() => { const on = chosen.value.some((c) => c.id === lab.id); chosen.value = on ? chosen.value.filter((c) => c.id !== lab.id) : [...chosen.value, { id: lab.id, strength: 1 }]; restart(); giveStart(); say(on ? `${lab.name} is off. Try the same again.` : `${lab.name} is on`); }}>{chosen.value.some((c) => c.id === lab.id) ? 'Turn it off' : 'Turn it on'}</button></>}
    </nav>
  );
}

/** Speed over time and what caused it. The bars come from the ledger that the simulation keeps for every rule. */
export function LivePanel() {
  void beat.value;
  const s = game.session;
  if (!s) return null;
  const factor = { 'u/s': 40, 'm/s': 1, 'km/h': 3.6 }[settings.value.units], name = (k: string): string => {
    if (k.startsWith('p')) { const p = s.level.pieces[Number(k.slice(1).split('.')[0])] as { name?: string; tags?: string[] } | undefined; return p?.name ?? p?.tags?.[0] ?? 'the level'; }
    const [i, r] = k.split('.'), c = s.setup.chosen.filter((x) => x.strength > 0)[Number(i)];
    if (!c) return k === 'hit' || k === '#contact' ? 'Walls and floor' : k;
    const b = c.own ?? reg.block(c.id), rule = b.rules[Number(r)];
    return `${b.name}: ${String(rule?.tag ?? rule?.form ?? r)}`;
  };
  const sums = new Map<string, number>();
  for (const [k, v] of Object.entries(s.w.ledger)) sums.set(name(k), (sums.get(name(k)) ?? 0) + v);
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

const save = (r: Replay): void => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: 'application/json' })); a.download = `movementum-${typeof r.level === 'string' ? r.level : 'own-level'}-${(r.time ?? 0).toFixed(2)}.json`; a.click(); URL.revokeObjectURL(a.href); };

export function Finish() {
  const f = finished.value, l = level.value;
  if (!f || !l) return null;
  const next = mode.value === 'puzzle' || mode.value === 'speedrun' ? reg.data.levels.filter((x) => x.mode === mode.value) : [], after = next[next.findIndex((x) => x.id === l.id) + 1];
  return (
    <div class="modal"><div role="dialog" aria-label="Run finished">
      <h2>{mode.value === 'puzzle' ? 'Solved' : l.name}</h2><div class="big">{clock(f.time)}</div>
      {mode.value !== 'puzzle' && <p class="dim">{CATEGORIES[f.list]}{f.style && `, ${reg.block(f.style).name}`}. {f.medal ? `${f.medal[0]!.toUpperCase()}${f.medal.slice(1)} medal. ` : ''}{f.list === 'anything goes' ? CATEGORY_HELP['anything goes'] : f.old === null ? 'Your first time in this list.' : f.time < f.old ? `Faster than your best by ${(f.old - f.time).toFixed(2)} s.` : `Your best is ${clock(f.old)}.`}</p>}
      {l.after && !f.list.startsWith('anything') && <p>{String(l.after)}</p>}
      {!f.valid && <p class="problem">The check run did not end in the same place, so this time does not count. Please report it.</p>}
      <div class="row wrap centre"><button class="main" onClick={() => { restart(); game.controls?.lock(); }}>Again</button>
        {after && <button onClick={() => { play(after, (after.stack as typeof chosen.value | undefined) ?? [{ id: 'base', strength: 1 }], (after.body as string | undefined) ?? 'person', mode.value); game.controls?.lock(); }}>Next: {after.name}</button>}
        <button onClick={() => (mode.value = 'home')}>Menu</button></div>
      <div class="row wrap centre"><button class="small quiet" onClick={() => watch(f.replay)}>Watch it</button><button class="small quiet" onClick={() => save(f.replay)}>Save replay file</button>
        <button class="small quiet" onClick={() => void shareLink(f.replay).then((t) => navigator.clipboard.writeText(t)).then(() => say('Link copied. Whoever opens it races your ghost.'), () => say('Copying was blocked by the browser.'))}>Copy a link to race me</button></div>
    </div></div>
  );
}
