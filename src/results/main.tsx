/**
 * The results page: the four preregistered experiments with every number behind them.
 * Everything shown comes from results/summary.json, results/illustrations.json and results/framework.json, which "npm run analysis" and the experiment program write.
 * An experiment without results shows only its question.
 */
import { useState } from 'preact/hooks';
import { render, type ComponentChildren } from 'preact';
import rawSummary from '@results/summary.json';
import rawExamples from '@results/illustrations.json';
import framework from '@results/framework.json';
import { Curves, Dots, Matrix, Shares, Table, Tip, short, type Point, type Share } from './charts';
import './style.css';

type Decision = 'supported' | 'not supported' | 'inconclusive';
interface Tested { block: string; cause: string; dropped?: string; failed?: string | null; full: number; without: number; unit: string; left: Record<string, number> }
interface Pair { a: string; b: string; S_0: number; S_a: number; S_b: number; S_ab: number; 'gains multiply': number }
interface Scale { gap: number; 'gap as a factor': number; 'interval as factors': [number, number]; 'interval, whole causes': [number, number]; 'shuffle p': number; 'cause-level p': number; 'mean, different causes': number; 'mean, same cause': number; 'mean, trick with itself': number; 'mean, trick with itself, without those at the limit': number }
/** Pairs of one group: speed of both tricks divided by that of the better one alone. */
interface Group { ratios: number[]; 'a quarter faster': { k: number; n: number }; 'a fifth slower': { k: number; n: number } }
interface Compared { compared: number; same: number }
interface Task { task: number; title: string; game: string; source?: string; decoy: boolean; rows: boolean; kick: boolean; 'rows a': boolean; 'rows b': boolean; 'why not'?: string | null }
interface Difference { difference: number; interval: [number, number] }
/** Experiments 2 to 4. So far they ran once, on the frozen version. If the repetition with the corrected tricks is added, the page shows both. */
interface Runs {
  cause?: { decision: Decision; blocks: Tested[]; passed: Share; 'by cause': Record<string, Share>; 'the fix changes how the push works': Share; 'the fix takes the whole push away': Share; 'single rival takes half': Share; 'random slider takes half': Share };
  pairs?: { decision: Decision; blocks: { block: string; cause: string }[]; causes: string[]; pairs: Pair[]; scales: Record<string, Scale>; together: Record<'all pairs' | 'one trick switched off', Group>; 'at the limit at double strength': { tricks: number } };
  maps?: { decision: Decision; seeds: number; curves: Record<string, number[][]>; finals: Record<string, number[]>; 'qd: map-elites minus': Record<string, Difference> };
}
interface Summary extends Runs {
  project: Record<string, number>; names?: Record<string, { name: string; game: string }>;
  'validation frozen'?: Compared; validation?: Compared & { rows: { id: string; ours: number; second: number | null; off: number; same: boolean }[] }; 'validation first'?: Compared; public?: Compared; 'public first'?: Compared; frame?: { entries: number; games: number };
  generality?: { decision: Decision; fits: Share; 'only kicks': Share; 'decoys that fit': Share; 'why not'?: Record<string, number>; tasks: Task[] };
  first: Runs;
}
interface Example { id: string; name: string; game: string; badge: string; cause: string | null; with: number[][]; without: number[][] }
const s = rawSummary as unknown as Summary, examples = rawExamples as unknown as { tricks: Example[]; turns: { degrees: number; 'u/s after each hop': number[] }[] };

const repo = 'https://github.com/BurnyCoder/movementum-game', file = (path: string): string => `${repo}/blob/main/${path}`;
const nameOf = (id: string): string => s.names?.[id]?.name ?? id, percent = (v: number): string => `${Math.round(100 * v)}%`, capital = (t: string): string => t[0]!.toUpperCase() + t.slice(1);
const count = (n: number): string => ['none', 'one', 'two', 'three', 'four', 'five'][n] ?? String(n);
const small = (p: number): string => (p < 0.001 ? 'p < 0.001' : `p = ${p.toFixed(3)}`);
const VERDICT: Record<Decision, string> = { supported: 'Supported by the rule we wrote down in advance.', 'not supported': 'Not supported by the rule we wrote down in advance.', inconclusive: 'Inconclusive by the rule we wrote down in advance.' };

/** The latest run of an experiment, and the first one if there are two. */
const runs = <K extends keyof Runs>(k: K): [now: Runs[K], first: Runs[K]] => (s[k] ? [s[k], s.first[k]] : [s.first[k], undefined]);
/** Which version was tested: beside a second run what the first one gave, otherwise that the second one is still missing. */
const Before = ({ was, children }: { was: { decision: Decision } | undefined; children: ComponentChildren }) => (was ? <p class="before"><b>The first run: {was.decision}.</b> {children} Afterwards we compared all tricks with their sources again, corrected the errors we found and ran the whole experiment a second time. This page shows the second run.</p>
  : <p class="before"><b>This run tested a version with errors.</b> Afterwards we found mistakes in the rules of many tricks and in the simulation, and corrected them in the game. The experiment should be repeated with the corrected version. That is postponed, so what it would give is open.</p>);

/** One experiment: its question, the verdict and the charts, or a note that it has not been run. */
function Experiment({ id, title, why, decision, children }: { id: string; title: string; why: string; decision?: Decision | undefined; children?: ComponentChildren }) {
  return <section id={id}><h2>{title}</h2><p class="dim">{why}</p>{decision ? <><p class="verdict" data-is={decision}>{decision === 'supported' ? '✓' : decision === 'not supported' ? '✗' : '?'} {VERDICT[decision]}</p>{children}</> : <p class="verdict">Not run yet.</p>}</section>;
}

/** Drag one slider of one rule and see four jumps. The speeds were calculated by the simulation, one run per 5 degrees. */
function Turn() {
  const [i, setI] = useState(0), row = examples.turns[i]!, hops = row['u/s after each hop'], top = Math.max(...examples.turns.flatMap((r) => r['u/s after each hop'])), W = 480;
  return <section id="slider"><h2>One slider turns a speed limit into a glitch</h2>
    <p>A real game limits how fast you may jump: whatever is too much is pushed away again. It pushes against the way you look, not against the way you fly. The only thing that changes here is that direction.</p>
    <label>Direction that the push works against, measured from your travel: <b>{row.degrees}°</b> {row.degrees === 0 ? '(a speed limit)' : row.degrees === 180 ? '(the glitch: you fly backwards)' : ''}
      <input type="range" min={0} max={examples.turns.length - 1} value={i} onInput={(e) => setI(Number(e.currentTarget.value))} /></label>
    <svg viewBox={`0 0 ${W} 150`} role="img" aria-label={`Speed after each of four jumps: ${hops.map((h) => Math.round(h)).join(', ')} units per second. Start: 400.`}>
      {[400, ...hops].map((v, k) => <g key={k}><text class="strong" x={62} y={22 + 28 * k} text-anchor="end">{k ? `Jump ${k}` : 'Start'}</text><path d={`M72 ${8 + 28 * k}h${Math.max(0, ((W - 150) * v) / top - 4)}q4 0 4 4v12q0 4 -4 4h-${Math.max(0, ((W - 150) * v) / top - 4)}z`} fill="var(--series-1)" opacity={k ? 1 : 0.45} /><text class="strong" x={80 + ((W - 150) * v) / top} y={22 + 28 * k}>{Math.round(v)}</text></g>)}
    </svg><p class="fine dim">Speed in units per second; one unit is 2.5 cm.</p></section>;
}

/** A trick next to the same run with only its cause set to an ordinary value. */
function Examples() {
  const [i, setI] = useState(0), t = examples.tricks[i]!, points = (l: number[][]): number[][] => l.map(([x, v]) => [x!, Math.abs(v!), Math.abs(v!), Math.abs(v!)]); // some runs store backward speed as a negative number
  return <section id="examples"><h2>With and without the cause</h2><p>For each trick we named one setting that makes it work. The second line is the same run with only that setting changed to an ordinary value.</p>
    <div class="choices" role="group" aria-label="Trick">{examples.tricks.map((e, k) => <button key={e.id} aria-pressed={k === i} onClick={() => setI(k)}>{e.name}</button>)}</div>
    <Curves key={t.id} title={t.cause ? `${t.name}: ${t.cause}` : t.name} across="Seconds" up="m/s" series={[{ name: 'With the trick', color: 'var(--series-1)', points: points(t.with) }, { name: 'Cause set to an ordinary value', color: 'var(--series-2)', points: points(t.without) }]} />
    <p class="fine dim">{t.game}. Where the rule comes from: {t.badge}.</p></section>;
}

function Generality() {
  const g = s.generality;
  return <Experiment id="fit" title="1. Do the rules fit tricks they were not made for?" decision={g?.decision} why={`The rules were frozen first. Then 30 glitches were drawn at random from the glitch lists of two public sites${s.frame ? ` (${s.frame.entries.toLocaleString('en')} entries, ${s.frame.games} games, almost only Nintendo ones)` : ''}, leaving out the games we had looked at. Two AI raters tried to write each one with the existing sliders. At least 24 of 30 had to fit. Ten decoys with a wrong cause were mixed in.`}>
    {g && <><p>{g.fits.k} of {g.fits.n} drawn glitches fit. With only the simplest rule, one that sets a speed at one moment, {g['only kicks'].k} fit. Of the {g['decoys that fit'].n} decoys, {g['decoys that fit'].k} fit.</p>
      <Shares title="Glitches that could be written with the existing sliders" needed={0.8} rows={[['All twelve rules', g.fits], ['Only the simplest rule', g['only kicks']], ['Decoys (wrong cause)', g['decoys that fit']]]} />
      {g['why not'] && <p>Why the others did not, as we sorted the raters' reasons afterwards: {Object.entries(g['why not']).map(([k, n]) => `${k} (${n})`).join('; ')}.</p>}
      <Table label="All 40 tasks" head={['Glitch', 'Game', 'Fits', 'With the simplest rule', 'Decoy', 'Why it does not count as fitting']} rows={g.tasks.map((t) => [t.title, t.game, t.rows ? (t['rows a'] && t['rows b'] ? 'yes, both raters' : 'yes, one rater') : 'no', t.kick ? 'yes' : 'no', t.decoy ? 'yes' : '', t['why not'] ?? ''])} /></>}
  </Experiment>;
}

function Cause() {
  const [c, was] = runs('cause'), tested = c?.blocks.filter((b) => !b.dropped) ?? [];
  const dots = (is: (key: string) => boolean): Point[] => tested.flatMap((b) => Object.entries(b.left).filter(([k]) => is(k)).map(([, v]) => ({ x: 100 * v, tip: [nameOf(b.block), `${percent(v)} of the gain is left`, `Named cause: ${b.cause}`, b.failed ? `Failed: ${b.failed}` : 'Prediction held'] })));
  return <Experiment id="cause" title="2. Is the cause we name the real one?" decision={c?.decision} why="For each trick with published source code we named one cause and at least two rival explanations before the test. Each was set to an ordinary value, and a search program tried again to gain speed. The cause should take over 90% of the gain away, no rival explanation more than half.">
    {c && <><p>The prediction held for {c.passed.k} of {c.passed.n} tricks ({percent(c.passed.share)}; 95% interval {percent(c.passed.low)} to {percent(c.passed.high)}). At least 80% were needed. The rival explanations took half of a gain no more often ({percent(c['single rival takes half'].share)}) than random sliders ({percent(c['random slider takes half'].share)}), so they were a weak test, and even the predictions that held say less than we had hoped.</p>
      <Before was={was}>The prediction held for {was?.passed.k} of {was?.passed.n} tricks.</Before>
      <div class="two"><Dots title="How much of a trick is left" unit="%" low={-20} high={140} marks={[10, 50]} rows={[['Cause fixed', dots((k) => k === 'cause')], ['One rival fixed', dots((k) => k.startsWith('rival'))], ['Random slider', dots((k) => k === 'random')], ['All rivals fixed', dots((k) => k === 'all rivals')]]} note="One dot per trick and change. White line: median. Values beyond the axis sit at its ends. Dashed lines: 10% and 50%." />
        <Shares title="Predictions that held, by cause" needed={0.8} rows={[['All tested tricks', c.passed], ['Fix changes the push', c['the fix changes how the push works']], ['Fix removes the push', c['the fix takes the whole push away']], ...Object.entries(c['by cause']).map(([k, v]): [string, Share] => [capital(k), v])]} /></div>
      <Table label={`All ${tested.length} tested tricks`} head={['Trick', 'Cause', 'Held', 'Without the trick', 'With it', 'Unit', 'Left with the cause fixed, %']} rows={tested.map((b) => [nameOf(b.block), b.cause, b.failed ? `no: ${b.failed}` : 'yes', b.without, b.full, b.unit, 100 * b.left.cause!])} /></>}
  </Experiment>;
}

function Pairs() {
  const [p, was] = runs('pairs');
  if (!p) return <Experiment id="pairs" title={PAIRS} why={PAIRS_WHY} />;
  const sorted = p.causes.flatMap((c) => p.blocks.filter((b) => b.cause === c)); // the file has them in the order of the draw; the chart needs each cause in one piece
  const names = sorted.map((b) => b.block), groups = sorted.map((b) => b.cause), key = (a: string, b: string): string => [a, b].sort().join('|'), by = new Map(p.pairs.map((q) => [key(q.a, q.b), q])), of = (a: number, b: number): Pair | undefined => by.get(key(names[a]!, names[b]!));
  const t = p.together, off = t['one trick switched off'].ratios.map((v) => ({ x: 100 * v, tip: [`${short(100 * v)}% of the speed of the other trick alone`] }));
  const cause = new Map(p.blocks.map((b) => [b.block, b.cause])), pairs = (same: boolean): Point[] => p.pairs.filter((q) => (cause.get(q.a) === cause.get(q.b)) === same).map((q) => ({ x: (100 * q.S_ab) / Math.max(q.S_a, q.S_b), tip: [`${nameOf(q.a)} + ${nameOf(q.b)}`, `Alone: ${short(q.S_a)} and ${short(q.S_b)} m/s`, `Together: ${short(q.S_ab)} m/s`] }));
  const plain = p.scales['gains multiply']!, much = t['all pairs']['a quarter faster'], less = t['all pairs']['a fifth slower'];
  return <Experiment id="pairs" title={PAIRS} why={PAIRS_WHY} decision={p.decision}>
    <p>We found no sign of it. Measured against each trick alone, pairs with different causes were {short(plain['gap as a factor'])} times as fast as pairs with the same cause. Anything from {plain['interval as factors'].map(short).join(' to ')} times fits the data, so only a large difference could have been found. No test passed.</p>
    <Matrix title="Every pair of tricks" names={names} groups={groups} top={2} value={(a, b) => of(a, b)?.['gains multiply'] ?? null} tips={(a, b) => { const q = of(a, b)!; return [`${nameOf(q.a)} + ${nameOf(q.b)}`, `Alone: ${short(q.S_a)} and ${short(q.S_b)} m/s`, `Together: ${short(q.S_ab)} m/s`, `Neither: ${short(q.S_0)} m/s`, `Score: ${short(q['gains multiply'])}`]; }} />
    <Before was={was}>Differences on the three scales: {was && Object.values(was.scales).map((v) => short(v.gap)).join(', ')}.</Before>
    <p>The same test was done on three scales, because “better than expected” depends on what you expect.</p>
    <p>What we noticed afterwards: a second trick seldom helps much. {much.k} of {much.n} pairs were at least a quarter faster than the better trick alone, {less.k} at least a fifth slower.</p>
    <Dots title="Speed of both tricks, compared with the better one alone" unit="%" low={0} high={250} marks={[100]} rows={[['Different causes', pairs(false)], ['Same cause', pairs(true)], ['One switched off', off]]} note="One dot per pair. White line: median. Values beyond the axis sit at its end. Dashed line: as fast as the better trick alone. In the last row one of the two tricks does nothing; it shows how much the search itself scatters." />
    <Table label="The three scales" head={['A score of 0 means', 'Different causes', 'Same cause', 'Trick with itself', 'Difference', '95% interval', 'Two tests']} rows={Object.entries(p.scales).map(([k, v]) => [k, v['mean, different causes'], v['mean, same cause'], v['mean, trick with itself'], v.gap, v['interval, whole causes'].map(short).join(' to '), `${small(v['shuffle p'])}, ${small(v['cause-level p'])}`])} />
    <p class="fine dim">Trick with itself: each trick alone at double strength. {capital(count(p['at the limit at double strength'].tricks))} of these tricks then reached the safety limit of the simulation in some or all runs, which pulls the mean up. Without them it is, in the order of the table, {Object.values(p.scales).map((v) => short(v['mean, trick with itself, without those at the limit'])).join(', ')}.</p>
    <Table label={`All ${p.pairs.length} pairs`} head={['First', 'Second', 'First alone, m/s', 'Second alone, m/s', 'Both, m/s', 'Score']} rows={[...p.pairs].sort((a, b) => b['gains multiply'] - a['gains multiply']).map((q) => [nameOf(q.a), nameOf(q.b), q.S_a, q.S_b, q.S_ab, q['gains multiply']])} />
  </Experiment>;
}
const PAIRS = '3. Do tricks with different causes combine better?', PAIRS_WHY = 'We put every pair of the chosen tricks together and let the search program run. If two tricks break different rules, their gains should add up better than those of two tricks that break the same rule.';

const against = (m: NonNullable<Runs['maps']>): string => `${Object.entries(m['qd: map-elites minus']).map(([k, d]) => `Against ${k === 'random' ? 'random search' : 'hill climbing'}: ${d.difference > 0 ? '+' : ''}${short(d.difference)} points (95% interval ${d.interval.map(short).join(' to ')})`).join('. ')}.`;
function Maps() {
  const [m, was] = runs('maps'), kinds: [string, string, string][] = [['map-elites', 'Map search', 'var(--series-1)'], ['random', 'Random search', 'var(--series-2)'], ['hill climbing', 'Hill climbing', 'var(--series-3)']];
  return <Experiment id="finder" title="4. Which search finds the most ways to move fast?" decision={m?.decision} why="The glitch finder in the game keeps the best mix for each kind of movement (a method called MAP-Elites). We compared this way of searching with plain random search and with improving one solution step by step. For the test three tricks were given each time, and only their sliders and the key presses changed.">
    {m && <><p>{against(m)}</p>
      <Before was={was}>{was && against(was)}</Before>
      <div class="two"><Curves title="Points so far" across="Runs" up="" series={kinds.map(([k, name, color]) => ({ name, color, points: m.curves[k]! }))} />
        <Dots title="Points at the end" unit="" low={0} high={Math.max(...Object.values(m.finals).flat())} colors={kinds.map((k) => k[2])} rows={kinds.map(([k, name]): [string, Point[]] => [name, m.finals[k]!.map((v, i) => ({ x: v, tip: [name, `Seed ${i + 1}`, `${short(v)} points`] }))])} note={`One dot per repetition, ${m.seeds} each. White line: median.`} /></div>
      <p class="fine dim">Points (QD-score): the scores of the best mix of every kind, added up. Line: median, band: middle half.</p></>}
  </Experiment>;
}

function Page() {
  const p = s.project, v = s.validation, first = s['validation first'], frozen = s['validation frozen'];
  return <>
    <header style={{ display: 'grid', gap: '16px' }}><h1>Are speed glitches all the same few rules?</h1>
      <p class="lead">Players of many games have found ways to go much faster than intended. We described {p['blocks']} tricks and rule sets from {p['games']} games with only {p['forms']} general rules and their sliders. Then we tried to prove ourselves wrong.</p>
      <nav><a href="./">Play the game</a><a href={file('reports/paper.pdf')}>Read the paper</a><a href={repo}>Code and data</a><a href={file('reports/preregistration.md')}>What we wrote down in advance</a></nav></header>
    <Turn /><Examples /><Generality /><Cause /><Pairs /><Maps />
    {v && <section id="compare"><h2>How close is it to the original games?</h2>
      <p>AI agents who had not seen our rules wrote {first?.compared} tricks, drawn at random, a second time from the published source code. {first && `At first ${first.same} of ${first.compared} gave the same result within 1%. `}{frozen && `After we had looked for the reason of each difference, ${frozen.same} did. `}With the present rules it is {v.same} of the {v.compared} that can still be compared: one agreement had been an error on both sides.{s.public && s['public first'] && ` Public packages by other people: ${s['public first'].same} of ${s['public first'].compared} runs at first, then ${s.public.same} of ${s.public.compared}.`}</p>
      <p class="dim">Agreement after a correction is weaker evidence than agreement at the first try.</p>
      <Table label="All comparisons" head={['Trick', 'Ours', 'Second version', 'Difference, %', 'Within 1%']} rows={v.rows.map((r) => [nameOf(r.id), r.ours, r.second, r.second === null ? null : 100 * r.off, r.second === null ? 'not comparable' : r.same ? 'yes' : 'no'])} /></section>}
    <section id="rules"><h2>The {framework.forms.length} rules</h2><Table label="Show them" head={['Rule', 'In plain words', 'Tricks and rule sets', 'Games']} rows={framework.forms.map((f) => [f.title, f.plain, f.blocks, f.games])} /></section>
    <section id="limits"><h2>What this does not show</h2>
      <p>One kind of AI wrote the rules, the experiments and these texts, and other AI agents did the ratings. The causes are shown in our simulation, not in the original games. The lists of the first experiment contain almost only games by one company. The search program is not a skilled player. We did not measure whether the game is fun.</p></section>
    <Tip />
  </>;
}
render(<Page />, document.querySelector('#page')!);
