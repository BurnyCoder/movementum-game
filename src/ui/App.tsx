/** The interface: the menu when nothing runs, otherwise the HUD with one side panel or card. */
import { finished, levels, mode, openCard, panel, play, reg, game } from './store';
import { Card } from './Card';
import { Finish, Hud, LivePanel, TopBar } from './Hud';
import { Catalogue, SettingsPanel, StackPanel } from './Panels';
import { FamilyPanel } from './Family';
import { PuzzlePanel } from './Puzzle';
import { BuildPanel } from './Build';
import { FinderPanel } from './Finder';
import { ownMaps } from '../modes/editor';
import { best } from '../modes/records';
import { solved } from '../modes/puzzle';
import type { LevelData } from '../rows/schema';
import type { Chosen } from '../rows/registry';

const start = (l: LevelData | undefined, m: typeof mode.value): void => {
  if (!l) return;
  play(l, (l.stack as Chosen[] | undefined) ?? [{ id: 'base', strength: 1 }], (l.body as string | undefined) ?? 'person', m);
  game.controls?.lock();
};

const bestOf = (l: LevelData): number | null => best(l.id, 'fixed stack')?.time ?? null;

function Home() {
  const done = solved(), mine = ownMaps();
  const by = (m: string): LevelData[] => levels.value.filter((l) => l.mode === m), first = by('first run')[0], sandbox = by('sandbox'), courses = by('speedrun'), puzzles = by('puzzle');
  const forms = new Set(reg.data.blocks.flatMap((b) => [...b.rules, ...Object.values(b.things ?? {}).flatMap((t) => t.rules ?? [])].map((r) => r.form))).size;
  return (
    <main class="home"><div class="home-in">
      <h1>Movementum</h1>
      <p class="lead">Movement techniques and speed glitches from many games, all made of the same few rules. Turn them on, stack them, and drag their sliders until something ridiculous happens.</p>
      <div class="tiles">
        {first && <button class="tile main" onClick={() => start(first, 'first run')}><strong>Start here</strong><span>One downhill run that adds a trick at a time.</span></button>}
        {sandbox.map((l, i) => <button key={l.id} class={`tile ${!first && i === 0 ? 'main' : ''}`} onClick={() => start(l, 'sandbox')}><strong>{l.name}</strong><span>{String(l.about ?? '')}</span></button>)}
        <button class="tile" onClick={() => { start(sandbox[0], 'sandbox'); game.controls?.release(); panel.value = 'catalogue'; }}><strong>Practice rooms</strong><span>{reg.data.blocks.length} blocks built from {forms} rule types. Pick one and watch its demo.</span></button>
      </div>
      {mine.length > 0 && <section class="list"><h2>Your maps</h2><div class="tiles">{mine.map((l) => <button key={l.id} class="tile" onClick={() => start(l, 'sandbox')}><strong>{l.name}</strong><span>{l.pieces.length} pieces</span></button>)}</div></section>}
      {courses.length > 0 && <section class="list"><h2>Speedrun</h2><div class="tiles">{courses.map((l) => <button key={l.id} class="tile" onClick={() => start(l, 'speedrun')}><strong>{l.name}</strong><span>{String(l.about ?? '')}</span>{bestOf(l) !== null && <span class="done">Your best: {bestOf(l)!.toFixed(2)} s</span>}</button>)}</div></section>}
      {puzzles.length > 0 && <section class="list"><h2>Puzzle</h2><div class="tiles">{puzzles.map((l) => <button key={l.id} class="tile" onClick={() => start(l, 'puzzle')}><strong>{l.name}{done.has(l.id) && ' ✓'}</strong><span>{String(l.about ?? '')}</span></button>)}</div></section>}
      <p class="dim fine"><a href="https://github.com/BurnyCoder/movementum-game">Source, research and sources of every number</a></p>
    </div></main>
  );
}

export function App() {
  if (mode.value === 'home') return <Home />;
  return (
    <>
      <Hud /><TopBar />
      {openCard.value ? <Card key={openCard.value} id={openCard.value} /> : panel.value === 'stack' ? (mode.value === 'puzzle' ? <PuzzlePanel /> : <StackPanel />) : panel.value === 'catalogue' ? <Catalogue /> : panel.value === 'settings' ? <SettingsPanel /> : panel.value === 'live' ? <LivePanel /> : panel.value === 'family' ? <FamilyPanel /> : panel.value === 'build' ? <BuildPanel /> : panel.value === 'finder' ? <FinderPanel /> : null}
      {finished.value && <Finish />}
    </>
  );
}
