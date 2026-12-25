/**
 * Pictures and clips of the game for the README, the paper and the posters, into docs/images/.
 *   npm run build && npx vite preview --port 5179 &   then:  SITE=http://localhost:5179 node tools/pictures.mjs [name ...]
 * The clock of the page is moved by hand (https://playwright.dev/docs/clock), so a clip has even steps however long a picture takes. ffmpeg joins the frames.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const site = process.env.SITE ?? 'http://localhost:5179', only = process.argv.slice(2), out = 'docs/images', RATE = 20;
mkdirSync(out, { recursive: true });
const wanted = (name) => !only.length || only.includes(name);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu'] });

/** A fresh page with the clock in our hands. */
async function open(width, height, scale = 1, path = '/') {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale })).newPage();
  page.on('pageerror', (e) => console.error('error on the page:', e.message));
  await page.clock.install({ time: 0 });
  await page.goto(site + path);
  await page.waitForFunction((home) => !home || window.movementum, path === '/');
  await page.clock.runFor(500);
  return page;
}
/** Clicks the first button whose text begins like this. In the page itself, because a real click would wait for the stopped clock. */
const press = (page, text) => page.evaluate((t) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim().startsWith(t)); if (!b) throw new Error(`no button ${t}`); b.click(); }, text);
/** Plays a stored run, seen from behind. */
const run = (page, level) => page.evaluate((r) => { const m = window.movementum; m.settings.value = { ...m.settings.value, camera: 'third person', sound: 0 }; m.mode.value = 'speedrun'; m.watch(r); }, JSON.parse(readFileSync(`data/solutions/${level}.json`, 'utf8')).replay);
/** Opens the practice room of a block and shows its demonstration. */
const room = async (page, id) => { await page.evaluate(async (i) => { const m = window.movementum; m.settings.value = { ...m.settings.value, camera: 'third person', sound: 0 }; m.lab(i); }, id); };

/** One part of the film: [caption, how to start, seconds to skip, seconds to show] */
const FILM = [
  ['Surf', (p) => run(p, 'course-surf'), 4, 3], ['Rocket jumping', (p) => run(p, 'course-rocket'), 2, 3], ['Cars', (p) => run(p, 'course-car'), 5, 3],
  ['Sticky bombs', (p) => run(p, 'course-sticky'), 2, 3], ['Squeezed out of walls', (p) => run(p, 'course-stuck'), 0.5, 2.9], ['Karts', (p) => run(p, 'course-kart'), 4, 3],
];
if (wanted('film')) {
  const folder = mkdtempSync(join(tmpdir(), 'film-')); let n = 0;
  for (const [caption, start, skip, show] of FILM) {
    const page = await open(640, 360); await start(page); await page.clock.runFor(skip * 1000);
    await page.addStyleTag({ content: '.top, .clock, .toast, .hint, .on-list, .cross { display: none !important }' });
    await page.evaluate((t) => { const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'position:fixed;left:16px;top:12px;font:700 24px system-ui;color:#fff;text-shadow:0 2px 8px #000'; document.body.append(d); }, caption);
    for (let i = 0; i < show * RATE; i++) { await page.clock.runFor(1000 / RATE); await page.screenshot({ path: join(folder, `${String(n++).padStart(4, '0')}.png`) }); }
    await page.context().close();
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(folder, '%04d.png'), '-vf', "select='not(mod(n,30))',scale=400:-1,tile=4x3", '-frames:v', '1', 'build/film.png']); // to look the film over
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(RATE), '-i', join(folder, '%04d.png'), '-c:v', 'libwebp_anim', '-quality', '60', '-loop', '0', `${out}/film.webp`]);
  console.log('film:', n, 'frames');
}

/** Still pictures: name, size, how to get there. */
const STILLS = {
  menu: [1280, 800, async () => {}],
  slider: [1280, 800, async (p) => { await room(p, 'back-hop'); await p.clock.runFor(300); await press(p, 'Watch demo'); await p.clock.runFor(1500); await p.evaluate(() => { window.movementum.open.value = 'back-hop'; }); await p.clock.runFor(200); await p.evaluate(() => [...document.querySelectorAll('.side h3, .side h4, .side b, .side strong')].find((x) => x.textContent.startsWith('Pull toward'))?.scrollIntoView()); }],
  dashboard: [1280, 800, async (p) => { await run(p, 'course-mixed'); await p.clock.runFor(7000); await press(p, 'Graphs'); await p.clock.runFor(1500); }],
  puzzle: [1280, 800, async (p) => { await press(p, 'The wrong way round').catch(() => p.evaluate(() => { const m = window.movementum; m.reg.data.levels.filter((l) => l.mode === 'puzzle').slice(0, 1).forEach((l) => m.play(l, l.stack ?? [], l.body ?? 'person', 'puzzle')); })); await p.clock.runFor(300); await press(p, 'Tricks'); }],
  editor: [1280, 800, async (p) => { await press(p, 'Sandbox'); await p.clock.runFor(500); await press(p, 'Build'); }],
  finder: [1280, 800, async (p) => { await press(p, 'Sandbox'); await p.clock.runFor(500); await press(p, 'Find glitches'); await p.clock.runFor(300); await press(p, 'Search'); for (let i = 0; i < 60; i++) { await new Promise((r) => { setTimeout(r, 400); }); await p.clock.runFor(100); } }],
};
for (const [name, [w, h, go]] of Object.entries(STILLS)) if (wanted(name)) {
  const page = await open(w, h);
  try { await go(page); await page.clock.runFor(400); await page.screenshot({ path: `${out}/${name}.png` }); console.log(name); } catch (e) { console.error(name, e.message.split('\n')[0]); }
  await page.context().close();
}
if (wanted('results')) { const page = await open(1100, 900, 1, '/results.html'); await page.screenshot({ path: `${out}/results.png`, fullPage: true }); console.log('results'); }
// The two pictures of the paper's figure "The game", side by side.
if (wanted('slider') || wanted('dashboard')) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${out}/slider.png`, '-i', `${out}/dashboard.png`, '-filter_complex', '[0]pad=iw+24:ih:0:0:white[a];[a][1]hstack', '-frames:v', '1', 'reports/paper/figures/game.png']);
await browser.close();
