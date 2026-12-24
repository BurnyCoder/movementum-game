/** What you see while playing: speed, time, keys, hints, and buttons for the panels. */
import type { Key } from '../forms/vocabulary';
import { KEYS } from '../forms/vocabulary';
import { flatLen, len } from '../sim/vec';
import { beat, body, chosen, finished, game, hint, level, message, mode, openCard, panel, play, reg, restart, say, settings, speedText } from './store';
import { labBlock, watchDemo, giveStart } from '../modes/lab';
import { LineChart } from './Chart';
import { Side } from './Panels';
import { loadBest } from '../modes/run';

const clock = (t: number): string => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const SHOWN: [Key, string][] = [['swap', 'Q'], ['forward', 'W'], ['dash', 'E'], ['left', 'A'], ['back', 'S'], ['right', 'D'], ['sprint', '⇧'], ['crouch', 'Ctrl'], ['fire', '●']];

export function Hud() {
  void beat.value;
  const s = game.session;
  if (!s) return null;
  const b = s.w.bodies[0]!, timed = level.value?.pieces.some((p) => p.tags?.includes('goal') || p.kind === 'goal'), run = game.run, unit = settings.value.units, down = (k: Key): boolean => (b.keys & (1 << KEYS.indexOf(k))) !== 0;
  const best = level.value && timed ? loadBest(level.value, 'open') : null, active = game.controls?.active || game.demo || panel.value !== 'none' || openCard.value;
  return (
    <div class="hud">
      <div class="cross" aria-hidden="true" />
      <div class="speed" aria-label="Speed"><b>{speedText(flatLen(b.v))}</b><span>{unit}{Math.abs(b.v.y) > 0.5 && ` · ${b.v.y > 0 ? '↑' : '↓'} ${speedText(Math.abs(b.v.y))}`}{b.stuck && ' · stuck'}{b.action && ` · ${b.action.name}`}</span></div>
      {timed && run && <div class="clock">{clock(run.time)}<div>{run.checkpoints[1] > 0 && `checkpoint ${run.checkpoints[0]} of ${run.checkpoints[1]}`}{best && ` · best ${clock(best.time)}`}</div></div>}
      {hint.value && <div class="hint">{hint.value}</div>}
      {message.value && <div class="toast" role="status">{message.value}</div>}
      {s.w.runaway && <div class="hint">Runaway: speed reached the limit of the number range. Lower a strength or press R.</div>}
      {settings.value.keys && <div class="keys" aria-hidden="true">{SHOWN.map(([k, t]) => <i key={k} class={down(k) ? 'down' : ''}>{t}</i>)}<i class={`wide ${down('jump') ? 'down' : ''}`}>jump</i></div>}
      <div class="on-list">{chosen.value.map((c) => <span class="pill" key={c.id}>{(c.own ?? reg.block(c.id)).name}{c.strength !== 1 && ` ×${c.strength.toFixed(2)}`}</span>)}</div>
      {!active && !finished.value && <div class="start-hint"><b>Click to play</b><br /><span class="dim fine"><kbd>Tab</kbd> stack &nbsp; <kbd>B</kbd> add a glitch &nbsp; <kbd>R</kbd> restart &nbsp; <kbd>Z</kbd> hold to rewind &nbsp; <kbd>Esc</kbd> free the mouse</span></div>}
    </div>
  );
}

export function TopBar() {
  const lab = mode.value === 'lab' && labBlock.value ? reg.block(labBlock.value) : null, toggle = (p: typeof panel.value): void => { game.controls?.release(); openCard.value = null; panel.value = panel.value === p ? 'none' : p; };
  return (
    <nav class="top" aria-label="Game">
      <button onClick={() => { game.controls?.release(); mode.value = 'home'; }}>Menu</button>
      <button onClick={() => toggle('stack')}>Stack</button>
      <button onClick={() => toggle('catalogue')}>Add</button>
      <button onClick={() => toggle('live')}>Graphs</button>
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

export function Finish() {
  const f = finished.value;
  if (!f || !level.value) return null;
  return (
    <div class="modal"><div role="dialog" aria-label="Run finished">
      <h2>{level.value.name}</h2><div class="big">{clock(f.time)}</div>
      <p class="dim">{f.medal ? `${f.medal[0]!.toUpperCase()}${f.medal.slice(1)} medal. ` : ''}{f.best === null ? 'First time here, so this is your best.' : f.time < f.best ? `Faster than your old best by ${(f.best - f.time).toFixed(2)} s.` : `Your best is ${clock(f.best)}.`}</p>
      <div class="row" style={{ justifyContent: 'center' }}><button class="main" onClick={() => { restart(); game.controls?.lock(); }}>Again</button><button onClick={() => play(level.value!, chosen.value, body.value)}>Look around</button><button onClick={() => (mode.value = 'home')}>Menu</button></div>
    </div></div>
  );
}
