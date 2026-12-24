/** The glitch finder: a map of all kinds of movement that the search has found so far, with the fastest find of each kind in its cell. */
import { computed, signal } from '@preact/signals';
import { body, chosen, game, keepBlock, level, panel, play, reg, say, setStack, speedText, settings } from './store';
import type { LevelData } from '../rows/schema';
import type { Chosen } from '../rows/registry';
import { SIZE, START, SECONDS, TURNING, type Elite, type Options } from '../finder/elites';
import { describe } from '../finder/recipe';
import { Player } from '../finder/bot';
import type { FromWorker, ToWorker } from '../finder/worker';
import { FORMS } from '../forms/vocabulary';
import { combine } from '../rows/own';
import { nearest } from '../rows/nearest';
import { Side, copyLink } from './Panels';
import { Drag } from './Card';

const FIELD: LevelData = { id: 'finder-field', name: 'Open field', mode: 'sandbox', spawn: { at: [0, 0.001, 0], speed: START }, floor: -1e4, pieces: [{ at: [0, -5, 0], size: [20000, 10, 20000] }] };
/** The search goes on while you play a find, so its state lives outside the panel. */
const cells = signal<(Elite | null)[]>([]), runs = signal(0), picked = signal<number | null>(null), busy = signal(false);
const begun = signal<{ chosen: Chosen[]; body: string; level: LevelData }>({ chosen: [], body: 'person', level: FIELD });
const options = signal<Options>({ sliders: true, mix: true, ceiling: 100, steerable: true }), here = signal(false);
let workers: Worker[] = [], per: number[] = [], shared = 0;
/** Half the processor, so that the game stays smooth. */
const MANY = Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 2) / 2)));
const top = computed(() => Math.max(1, ...cells.value.map((c) => c?.result.held ?? 0)));

function stop(): void { workers.forEach((w) => w.terminate()); workers = []; busy.value = false; }
function start(): void {
  stop();
  const l = here.value && level.value ? { ...level.value, spawn: { ...level.value.spawn, speed: START } } : FIELD;
  begun.value = { chosen: structuredClone(chosen.value), body: body.value, level: l };
  cells.value = Array.from({ length: SIZE * SIZE }, () => null); runs.value = 0; picked.value = null; busy.value = true; per = [];
  // Levels are left out: a search happens in one place, and they are most of the data.
  const data = { ...reg.data, levels: [] }, seed = Math.floor(Math.random() * 1e6);
  workers = Array.from({ length: MANY }, (_, i) => {
    const w = new Worker(new URL('../finder/worker.ts', import.meta.url), { type: 'module' }), send = (m: ToWorker): void => w.postMessage(m);
    w.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data;
      if (m.type === 'failed') { stop(); say(m.why); return; }
      per[i] = m.runs; runs.value = per.reduce((a, b) => a + (b ?? 0), 0);
      const next = [...cells.value];
      let better = false;
      for (const [k, x] of m.list) if (!next[k] || x.result.held > next[k].result.held || (x.result.held === next[k].result.held && x.loop !== undefined)) { next[k] = x; better = true; }
      if (better) cells.value = next;
      if (workers.length > 1 && performance.now() - shared > 4000) { shared = performance.now(); const all = cells.value.flatMap((c, k): [number, Elite][] => (c ? [[k, c]] : [])); workers.forEach((o) => o.postMessage({ type: 'welcome', list: all } satisfies ToWorker)); }
    };
    w.onerror = () => { stop(); say('The search could not start in this browser'); };
    send({ type: 'start', data, level: l, body: body.value, chosen: begun.value.chosen, options: options.value, seed: seed + i });
    return w;
  });
}
/** Let the bot show a find, then hand over. */
function show(e: Elite): void {
  play(begun.value.level, e.chosen, begun.value.body, 'sandbox');
  game.demo = new Player(e.plan); game.demoEnds = SECONDS * (e.loop ? 2 : 1); panel.value = 'finder';
  say('Watch the keys. You are next.');
}
/** Press all changed tricks of a find into one block of your own. */
function keep(e: Elite): void {
  const parts = e.chosen.filter((c) => !reg.block(c.id).exclusive), name = window.prompt('Name of your glitch', 'My find');
  if (!name || parts.length === 0) { if (name) say('Only the walking rules were changed. Copy a link instead.'); return; }
  try { const b = combine(reg, parts, name.slice(0, 60)); keepBlock(b); play(begun.value.level, [...e.chosen.filter((c) => !parts.includes(c)), { id: b.id, strength: 1 }], begun.value.body, 'sandbox'); say(`"${name}" is under "My blocks" and switched on`); } catch (x) { say((x as Error).message); }
}

/** One hue from dark to light: the lighter, the faster. */
const shade = (v: number): string => { const t = Math.sqrt(v / top.value), mix = (a: number, b: number): number => Math.round(a + (b - a) * t); return `rgb(${mix(24, 158)}, ${mix(44, 208)}, ${mix(74, 255)})`; };
function Map() {
  return (
    <figure class="finder-map">
      <span class="fine dim up">turning, 0 to {TURNING}°/s</span>
      <div class="cells" role="grid" aria-label="Fastest find per kind of movement">{Array.from({ length: SIZE * SIZE }, (_, n) => {
        const i = (SIZE - 1 - Math.floor(n / SIZE)) * SIZE + (n % SIZE), c = cells.value[i], where = `${Math.round((100 * (i % SIZE)) / SIZE)}–${Math.round((100 * ((i % SIZE) + 1)) / SIZE)}% in the air, turning ${Math.round((TURNING * Math.floor(i / SIZE)) / SIZE)}°/s or more`;
        return <button key={i} disabled={!c} class={`${i === picked.value ? 'on' : ''}${c?.loop ? ' loop' : ''}`} style={c ? { background: shade(c.result.held) } : {}} title={c ? `${speedText(c.result.held)} ${settings.value.units}, ${where}${c.loop ? ', a loop' : ''}` : where} aria-label={c ? `${speedText(c.result.held)} ${settings.value.units}, ${where}` : `Empty: ${where}`} onClick={() => (picked.value = i)} />;
      })}</div>
      <span class="fine dim across">share of time in the air, 0 to 100%</span>
      <figcaption class="fine row"><span>1</span><i class="ramp" /><span class="grow">{speedText(top.value)} {settings.value.units}</span><i class="ring" /> loop</figcaption>
    </figure>
  );
}
function Find({ e }: { e: Elite }) {
  const what = describe(reg, e.chosen, begun.value.chosen), odd = e.chosen.filter((c) => c.morph?.t || Object.keys(c.edits ?? {}).length).map((c) => nearest(reg.data.blocks, reg.resolve(c))?.text).filter(Boolean);
  const ruleName = (n: { id: string; rule: number }): string => { const b = reg.block(n.id), r = b.rules[n.rule]!; return `${FORMS[r.form].title.toLowerCase()}${r.tag ? ` "${String(r.tag)}"` : ''} of ${b.name}`; };
  return (
    <div class="block">
      <b>{speedText(e.result.held)} {settings.value.units} for a second or more</b>
      <span class="fine dim">{Math.round(e.result.air * 100)}% in the air, turning {Math.round(e.result.turning)}° per second. Left and right take you {Math.round(e.steer)}° apart.</span>
      {what.length > 0 ? <ul class="fine">{what.slice(0, 8).map((t) => <li key={t}>{t}</li>)}</ul> : <span class="fine">Your own stack, only with other hands.</span>}
      {odd.slice(0, 2).map((t) => <p class="near fine" key={t}>{t}</p>)}
      {e.loop && <p class="fine"><b>A loop:</b> around the ninth second it is {e.loop.growth.toFixed(1)} times as fast as around the fourth. It needs {e.loop.needs.slice(0, 5).map(ruleName).join(', ')}. Take one away and it no longer grows.</p>}
      <div class="row wrap"><button class="main" onClick={() => show(e)}>Watch, then try</button><button onClick={() => { setStack(structuredClone(e.chosen)); say('Switched on here'); }}>Switch on here</button><button onClick={() => keep(e)}>Name it</button><button onClick={() => { play(begun.value.level, e.chosen, begun.value.body, 'sandbox'); panel.value = 'finder'; void copyLink(); }}>Copy a link</button></div>
    </div>
  );
}
export function FinderPanel() {
  const o = options.value, set = (p: Partial<Options>): void => { options.value = { ...o, ...p }; }, e = picked.value === null ? null : cells.value[picked.value], count = cells.value.filter(Boolean).length;
  return (
    <Side title="Find glitches">
      <p class="fine dim">A bot starts from your stack, changes sliders, adds or crosses tricks and presses keys at random. It keeps the fastest find for every kind of movement.</p>
      <label class="row fine"><input type="checkbox" checked={o.sliders} onChange={(x) => set({ sliders: x.currentTarget.checked })} /> May change sliders</label>
      <label class="row fine"><input type="checkbox" checked={o.mix} onChange={(x) => set({ mix: x.currentTarget.checked })} /> May add, drop and cross tricks</label>
      <label class="row fine"><input type="checkbox" checked={o.steerable} onChange={(x) => set({ steerable: x.currentTarget.checked })} /> Only finds you can steer</label>
      <label class="row fine"><input type="checkbox" checked={here.value} onChange={(x) => { here.value = x.currentTarget.checked; }} /> Search on this map instead of an open field</label>
      <Drag label="Drop anything faster than" x={o.ceiling} lo={10} hi={500} text={`${speedText(o.ceiling)} ${settings.value.units}`} onDrag={(x) => set({ ceiling: Math.round(x / 5) * 5 })} />
      <div class="row"><button class="main grow" onClick={busy.value ? stop : start}>{busy.value ? 'Stop' : count ? 'Search again from my stack' : 'Search'}</button><span class="fine dim" role="status">{runs.value > 0 && `${runs.value.toLocaleString('en')} tries, ${count} of ${SIZE * SIZE} kinds`}</span></div>
      {cells.value.length > 0 && <Map />}
      {e && <Find e={e} />}
    </Side>
  );
}
