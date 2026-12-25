/**
 * Draws the poster and the image for X from their pages in reports/images/ (npm run posters). Run npm run analysis before, it fills in the numbers.
 * Stops if a text is cut off or runs over the edge of the picture.
 */
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const browser = await chromium.launch();
for (const [name, width, height, scale] of [['x', 1600, 900, 1.5], ['poster', 1684, 1191, 3]]) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale }), file = `reports/images/${name}.png`;
  await page.goto(pathToFileURL(resolve(`reports/images/${name}.html`)).href);
  const over = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().bottom > innerHeight + 1 || e.getBoundingClientRect().right > innerWidth + 1).map((e) => `${e.tagName} ${e.textContent.trim().slice(0, 40)}`));
  await page.screenshot({ path: file });
  console.log(`${file}: ${width * scale} x ${height * scale}`);
  if (over.length) { console.error('over the edge:', over.slice(0, 5)); process.exitCode = 1; }
}
await browser.close();
