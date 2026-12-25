/** Counts what the project contains, for the texts: results/counts.json. Run by "npm run analysis". */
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
const lines = (folder: string): number => readdirSync(join(root, folder), { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).reduce((n, f) => n + readFileSync(join(root, folder, f), 'utf8').split('\n').length, 0);
const games = [...new Set(blocks.filter((b) => !b.idea).flatMap((b) => gamesOf(b.game)))].sort();
if (process.argv.includes('--games')) console.log(games.join('\n'));
writeFileSync(join(root, 'results', 'counts.json'), `${JSON.stringify({
  blocks: blocks.length, games: games.length, families: new Set(blocks.map((b) => b.family)).size,
  'source code': by((b) => b.badge === 'source code'), documented: by((b) => b.badge === 'documented'), model: by((b) => b.badge === 'model'), ideas: by((b) => b.idea), 'typed in': by((b) => b.typedIn), rulesets: by((b) => b.exclusive === 'base'),
  'with a cause': by((b) => b.cause), 'with rivals': by((b) => b.rivals?.length), causes: CAUSES.length, rules: blocks.reduce((n, b) => n + b.rules.length, 0),
  forms: Object.keys(FORMS).length, sliders: Object.values(FORMS).reduce((n, f) => n + Object.keys(f.sliders).length, 0), 'shared settings': Object.keys(CARD).length, readings: Object.keys(READINGS).length, events: Object.keys(EVENTS).length, facts: Object.keys(FACTS).length, vocabulary: VOCABULARY_VERSION,
  pieces: kinds.length, courses: starting('course-'), puzzles: starting('puzzle-'), 'lines in the core': lines('src/forms') + lines('src/sim'), 'lines in all': lines('src'),
}, null, 1)}\n`);
