/** Counts what the project contains, for the texts: results/counts.json, and how widely each form and slider is used: results/framework.json. Run by "npm run analysis". */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CARD, EVENTS, FACTS, FORMS, READINGS, VOCABULARY_VERSION } from '../src/forms/vocabulary';
import { CAUSES } from '../src/rows/schema';
import { loadAll, root } from './data';

/** Labels that are no single game: rule families, server types, engines, real life, our own rows. */
const NOT_A_GAME = /^(general|movementum|momentum|surf servers|many |any car|unity games|games with|real life|new|climb$|source$|source games|half-life 2 and others|source engine servers|before |bhop and surf servers|quakeworld mods|burnout-style)/i;
const SAME: Record<string, string> = {
  'GTA V': 'Grand Theft Auto V', 'Grand Theft Auto Online': 'Grand Theft Auto V', 'GTA IV': 'Grand Theft Auto IV', 'GTA 6': 'Grand Theft Auto VI', 'Zelda: Breath of the Wild': 'The Legend of Zelda: Breath of the Wild', 'The Legend of Zelda: The Wind Waker HD': 'The Legend of Zelda: The Wind Waker',
  'Minecraft: Java Edition': 'Minecraft', OpenMW: 'Morrowind', 'Morrowind 1.0': 'Morrowind', CPM: 'Quake III: Challenge ProMode', Defrag: 'Quake III Arena', 'Defrag Vintage': 'Quake III Arena', 'Half-Life: Source games': 'Half-Life', KZTimer: 'Counter-Strike: Global Offensive', SimpleKZ: 'Counter-Strike: Global Offensive',
  'RollerCoaster Tycoon 2 / OpenRCT2': 'RollerCoaster Tycoon 2', 'TrackMania Nations / United Forever': 'TrackMania Forever', 'TrackMania United Forever': 'TrackMania Forever', 'TrackMania Nations Forever': 'TrackMania Forever', 'Quake II CTF': 'Quake II', 'Portal 2 co-op': 'Portal 2', Warfork: 'Warsow', DDNet: 'Teeworlds',
  'QuakeWorld Team Fortress': 'QuakeWorld', 'Oblivion Remastered': 'Oblivion', Episodes: 'Half-Life 2', 'Episode Two': 'Half-Life 2',
};
/** "Half-Life 2 (2004 engine), Portal 2" names two games: versions in brackets are dropped, then the list is split. */
const gamesOf = (label: string): string[] => label.replace(/ \([^)]*\)/g, '').split(/, /).map((g) => SAME[g.trim()] ?? g.trim()).filter((g) => g && !NOT_A_GAME.test(g));

const reg = loadAll(), { blocks, levels, kinds } = reg.data, by = (f: (x: (typeof blocks)[number]) => unknown): number => blocks.filter(f).length, starting = (s: string): number => levels.filter((l) => l.id.startsWith(s)).length;
/** All rules of a block, those of the things it throws included. */
const rulesOf = (b: (typeof blocks)[number]): Record<string, unknown>[] => [...b.rules, ...Object.values(b.things ?? {}).flatMap((x) => x.rules ?? [])];
/** Do two ranges of results have a value in common? null is an open end. */
const meet = (a: (number | null)[] | undefined, b: (number | null)[] | undefined): boolean => !!a && !!b && (a[0] ?? -Infinity) <= (b[1] ?? Infinity) && (b[0] ?? -Infinity) <= (a[1] ?? Infinity);
const lines = (folder: string): number => readdirSync(join(root, folder), { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).reduce((n, f) => n + readFileSync(join(root, folder, f), 'utf8').split('\n').length, 0);
const games = [...new Set(blocks.filter((b) => !b.idea).flatMap((b) => gamesOf(b.game)))].sort();

const json = <T>(...path: string[]): T => JSON.parse(readFileSync(join(root, ...path), 'utf8')) as T;
/** The map of the research: which block or world piece shows each researched trick, and where there is none, why. "catalogue" is the list of the plan, "finds" are the later web searches. */
const research = json<Record<'catalogue' | 'finds', Record<string, { blocks: string[]; pieces?: string[]; note?: string }>>>('research', 'coverage.json');
/** Entries that nothing in the game shows, because they were not built or because no source explains them. The rest without a block needs none (a plain box in the map editor, a tool, a note about sources), and its note says so. */
const notBuilt = (part: keyof typeof research): number => Object.values(research[part]).filter((e) => !e.blocks.length && !e.pieces?.length && /not built|no known cause|only a lead/.test(e.note ?? '')).length;
if (process.argv.includes('--games')) console.log(games.join('\n'));
writeFileSync(join(root, 'results', 'counts.json'), `${JSON.stringify({
  blocks: blocks.length, games: games.length, families: new Set(blocks.map((b) => b.family)).size,
  'source code': by((b) => b.badge === 'source code'), documented: by((b) => b.badge === 'documented'), model: by((b) => b.badge === 'model'), ideas: by((b) => b.idea), 'typed in': by((b) => b.typedIn), rulesets: by((b) => b.exclusive === 'base'),
  'with sources': by((b) => b.sources.length), 'with a demo': by((b) => b.demo), 'with a control': by((b) => b.demo?.control),
  // What the control changes: one setting, several at once, or the whole block is switched off.
  'control changes one setting': by((b) => Object.keys(b.demo?.control?.set ?? {}).length === 1), 'control changes several settings': by((b) => Object.keys(b.demo?.control?.set ?? {}).length > 1), 'control switches the block off': by((b) => b.demo?.control?.off), 'with a cause': by((b) => b.cause), 'with rivals': by((b) => b.rivals?.length), causes: CAUSES.length, rules: blocks.reduce((n, b) => n + rulesOf(b).length, 0),
  // A control whose result may lie where the demo's result lies shows nothing.
  'control without effect': by((b) => b.demo?.control && meet(b.demo.expect, b.demo.control.expect)),
  forms: Object.keys(FORMS).length, sliders: Object.values(FORMS).reduce((n, f) => n + Object.keys(f.sliders).length, 0), 'shared settings': Object.keys(CARD).length, readings: Object.keys(READINGS).length, events: Object.keys(EVENTS).length, facts: Object.keys(FACTS).length, vocabulary: VOCABULARY_VERSION,
  'catalogue entries': Object.keys(research.catalogue).length, 'catalogue entries not built': notBuilt('catalogue'), 'web finds': Object.keys(research.finds).length, 'web finds not built': notBuilt('finds'),
  'games on the menu': json<unknown[]>('data', 'presets.json').length,
  pieces: kinds.length, courses: starting('course-'), puzzles: starting('puzzle-'), 'lines in the core': lines('src/forms') + lines('src/sim'), 'lines in all': lines('src'),
}, null, 1)}\n`);

/** How widely each form, slider and cause is used. A slider that only one game needs would be a special case in disguise. */
const gamesUsing = (list: typeof blocks): number => new Set(list.flatMap((b) => (b.idea ? ['our own ideas'] : gamesOf(b.game)))).size;
const forms = Object.entries(FORMS).map(([id, f]) => {
  const users = blocks.filter((b) => rulesOf(b).some((r) => r.form === id));
  const sliders = Object.keys(f.sliders).map((s) => { const own = blocks.filter((b) => rulesOf(b).some((r) => r.form === id && r[s] !== undefined)); return { slider: s, blocks: own.length, games: gamesUsing(own) }; });
  return { form: id, title: f.title, plain: f.plain, formula: f.formula, blocks: users.length, games: gamesUsing(users), sliders };
});
/** What the list has more than the one of the first commit (3eed87b), whose names are kept in results/vocabulary-1.json. */
const first = json<{ forms: Record<string, string[]>; shared: string[]; readings: string[]; events: string[] }>('results', 'vocabulary-1.json');
const more = (now: string[], then: string[]): string[] => now.filter((x) => !then.includes(x));
const added = Object.entries(FORMS).flatMap(([id, f]) => more(Object.keys(f.sliders), first.forms[id] ?? []).map((s) => `${id}.${s}`)), wide = new Set(forms.flatMap((f) => f.sliders.filter((s) => s.games > 1).map((s) => `${f.form}.${s.slider}`)));
const since = {
  'sliders in version 1': Object.values(first.forms).flat().length, 'sliders added': added, 'sliders added that two games use': added.filter((s) => wide.has(s)), 
  'sliders gone': Object.entries(first.forms).flatMap(([id, list]) => more(list, Object.keys(FORMS[id as keyof typeof FORMS]?.sliders ?? {})).map((s) => `${id}.${s}`)),
  'shared settings added': more(Object.keys(CARD), first.shared), 'readings added': more(Object.keys(READINGS), first.readings), 'events added': more(Object.keys(EVENTS), first.events),
};
const causes = CAUSES.map((c) => { const own = blocks.filter((b) => b.cause === c); return { cause: c, blocks: own.length, games: gamesUsing(own), 'source code': own.filter((b) => b.badge === 'source code').length }; });
writeFileSync(join(root, 'results', 'framework.json'), `${JSON.stringify({ forms, causes, since }, null, 1)}\n`);
