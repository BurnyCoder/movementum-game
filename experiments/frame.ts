/**
 * Experiment 1, before the draw: the list of all entries that can be drawn. It stores page and section titles only, never their text.
 * Rules: reports/preregistration.md, "Experiment 1". Pages are fetched slowly, once, and only where the robots.txt of the site allows it.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from '../tools/data';
import { log, writeJson } from './pool';

const CACHE = join(root, 'research', 'raw', 'frame'), AGENT = 'movementum-research-agent/0.1';
export interface Entry { id: string; /** Remakes count as the game they remake, because at most two entries per game are drawn. */ game: string; title: string; kind: 'section' | 'page' }
interface Game { game: string; pages: string[]; site: string }

/** Remakes, ports and re-releases of a game that our research names go out with it. */
const SAME_GAME: Record<string, string> = {
  'Super Mario 64 DS': 'Super Mario 64', 'Super Mario Advance 4: Super Mario Bros. 3': 'Super Mario Bros. 3', 'Super Mario Bros. Special': 'Super Mario Bros.',
  "Majora's Mask 3D": "Majora's Mask", 'Ocarina of Time 3D': 'Ocarina of Time', 'The Wind Waker HD': 'Wind Waker', 'Twilight Princess HD': 'Twilight Princess',
  'Super Mario Advance': 'Super Mario Bros. 2', "Super Mario 3D World + Bowser's Fury": 'Super Mario 3D World', "Mario & Luigi: Superstar Saga + Bowser's Minions": 'Mario & Luigi: Superstar Saga',
  "Mario & Luigi: Bowser's Inside Story + Bowser Jr.'s Journey": "Mario & Luigi: Bowser's Inside Story", 'Skyward Sword HD': 'Skyward Sword', "Link's Awakening (Switch), old pages": "Link's Awakening (Switch)",
};
/** The first folder of a ZeldaSpeedruns address stands for a game. */
const ZELDA: Record<string, string> = { albw: 'A Link Between Worlds', aol: 'Zelda II', botw: 'Breath of the Wild', eow: 'Echoes of Wisdom', fsa: 'Four Swords Adventures', hw: 'Hyrule Warriors', la: "Link's Awakening (Switch)", ladx: "Link's Awakening DX", las: "Link's Awakening (Switch), old pages", loz: 'The Legend of Zelda', mm: "Majora's Mask", mm3d: "Majora's Mask 3D", oot: 'Ocarina of Time', oot3d: 'Ocarina of Time 3D', ss: 'Skyward Sword', sshd: 'Skyward Sword HD', st: 'Spirit Tracks', tfh: 'Tri Force Heroes', tmc: 'The Minish Cap', totk: 'Tears of the Kingdom', tp: 'Twilight Princess', tphd: 'Twilight Princess HD', tww: 'Wind Waker', twwhd: 'The Wind Waker HD' };
const FOLDERS = ['tech', 'techniques', 'glitches'];
/**
 * SourceRuns pages about one technique carry a glitch or trick category; these games have categories of their own. Most of their pages describe a trick
 * of the engine they share with Half-Life or Portal, so a page that also carries the category of a named game goes out.
 */
const NAMED_THERE = /href="\.\/Category(Half-?[Ll]ife|Portal|Black-Mesa|Blue-Shift|Opposing-Force|Decay)/;
const SOURCERUNS = { 'Left 4 Dead': 'CategoryLeft-4-Dead', 'SiN Episodes': 'CategorySiN-Emergence', 'Gunman Chronicles': 'CategoryGunman-Chronicles', 'Dear Esther': 'CategoryDear-Esther' };
/** Headings that belong to the page, not to a glitch. */
const FURNITURE = /^(contents|navigation( menu)?|references?|see also|notes?|external links?|gallery|trivia|sources?|videos?|media|names? in other languages|further reading)$/i;

export async function page(url: string): Promise<string> {
  const file = join(CACHE, `${url.replace(/^https:\/\//, '').replace(/[^\w.-]+/g, '_')}.html`);
  if (existsSync(file)) return readFileSync(file, 'utf8');
  mkdirSync(CACHE, { recursive: true });
  await new Promise((r) => setTimeout(r, 1500));
  const r = await fetch(url, { headers: { 'user-agent': AGENT } });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const text = await r.text(); writeFileSync(file, text); return text;
}
export const plain = (s: string): string => s.replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n))).replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** The part of a page that somebody wrote about the subject, without menus. */
export function article(html: string): string {
  if (html.includes('mw-parser-output')) return html.slice(html.indexOf('mw-parser-output'), html.lastIndexOf('printfooter'));
  return (/<main[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1] ?? html).replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
}
/** Headings of the article that have no smaller heading below them. A heading that only groups others is not an entry. */
function sections(html: string): { anchor: string; title: string }[] {
  const all = [...article(html).matchAll(/<h([2-6])[^>]*>(.*?)<\/h\1>/gs)].map((m) => ({ level: Number(m[1]), anchor: /id="([^"]+)"/.exec(m[0])?.[1] ?? '', title: plain(m[2]!.replace(/<span class="mw-editsection".*$/s, '')) }));
  return all.filter((h, i) => h.anchor && h.title && !FURNITURE.test(h.title) && !(all[i + 1] && all[i + 1]!.level > h.level));
}
const locs = (xml: string): string[] => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);

export async function frame(): Promise<void> {
  const files = execFileSync('git', ['ls-files', 'research', 'data/tricks'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => /\.(json|md)$/.test(f)), known = files.map((f) => readFileSync(join(root, f), 'utf8')).join('\n').toLowerCase();
  // A name counts only if it is not the beginning of a longer one, such as "Super Mario Bros. 3" or "Super Smash Bros. Melee".
  const named = (g: string, longer: string[]): boolean => longer.filter((l) => l !== g && l.startsWith(g)).reduce((s, l) => s.replaceAll(l.toLowerCase(), ''), known).includes(g.toLowerCase());

  const category = await page('https://www.mariowiki.com/Category:Glitches'), wiki = [...category.slice(category.indexOf('mw-pages')).matchAll(/<li><a href="(\/List_of_[^"]+)"[^>]*>List of ([^<]+) glitches<\/a>/g)].map((m): Game => ({ game: plain(m[2]!).replace(/&#0?39;/g, "'"), pages: [`https://www.mariowiki.com${m[1]!}`], site: 'Super Mario Wiki' }));
  const map = locs(await page('https://www.zeldaspeedruns.com/sitemap.xml')), zelda = Object.entries(ZELDA).map(([code, game]): Game => ({ game, site: 'ZeldaSpeedruns', pages: map.filter((u) => { const p = new URL(u).pathname.split('/').filter(Boolean); return p[0] === code && FOLDERS.includes(p[1] ?? '') && p.length > 2; }) })).filter((g) => g.pages.length);
  const source: Game[] = [];
  for (const [game, name] of Object.entries(SOURCERUNS)) {
    const linked = [...(await page(`https://wiki.sourceruns.org/${name}.html`)).matchAll(/href="\.\/((?!Category)[^"#]+\.html)"/g)].map((m) => `https://wiki.sourceruns.org/${m[1]!}`), pages: string[] = [];
    for (const u of new Set(linked)) { const text = await page(u); if (/href="\.\/Category[^"]*(Glitch|Trick)[^"]*"/.test(text) && !NAMED_THERE.test(text)) pages.push(u); }
    source.push({ game, pages, site: 'SourceRuns' });
  }
  const games = [...wiki, ...zelda, ...source], names = games.map((g) => g.game), out = games.map((g) => ({ ...g, removed: named(SAME_GAME[g.game] ?? g.game, names) }));
  const entries: Entry[] = [];
  for (const g of out) if (!g.removed) for (const u of g.pages) {
    if (g.site !== 'Super Mario Wiki') { entries.push({ id: u, game: SAME_GAME[g.game] ?? g.game, title: decodeURIComponent(u.split('/').pop()!.replace('.html', '')).replaceAll('-', ' '), kind: 'page' }); continue; }
    for (const s of sections(await page(u))) entries.push({ id: `${u}#${s.anchor}`, game: SAME_GAME[g.game] ?? g.game, title: s.title, kind: 'section' });
  }
  writeJson('results/generality/frame.json', { sites: ['https://www.mariowiki.com/Category:Glitches', 'https://www.zeldaspeedruns.com/sitemap.xml', 'https://wiki.sourceruns.org/'], folders: FOLDERS, removed: out.filter((g) => g.removed).map((g) => ({ game: g.game, site: g.site, because: SAME_GAME[g.game] ?? g.game })), kept: out.filter((g) => !g.removed).map((g) => ({ game: g.game, site: g.site, pages: g.pages.length, entries: entries.filter((e) => g.pages.some((u) => e.id === u || e.id.startsWith(`${u}#`))).length })), entries });
  log(`experiment 1: ${entries.length} entries of ${new Set(entries.map((e) => e.game)).size} games; ${out.filter((g) => g.removed).length} games removed`);
}
