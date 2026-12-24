/** What only a real browser can show: the same numbers in every engine, the menu, and links that carry a changed trick. */
import { expect, test, type Page } from '@playwright/test';
import type { Session } from '../../src/game/session';
import type { Chosen } from '../../src/rows/registry';

interface Handle { game: { session: Session | null }; chosen: { value: Chosen[] }; reg: { data: { levels: { id: string }[] } } }
const errorsOf = (page: Page): string[] => { const list: string[] = []; page.on('pageerror', (e) => list.push(e.message)); return list; };
/** Plays two seconds by hand, always with the same keys, and returns the exact place. */
const place = (page: Page): Promise<number[]> => page.evaluate(() => {
  const m = (window as unknown as { movementum: Handle }).movementum, s = m.game.session!;
  for (let i = 0; i < 240; i++) s.tick({ keys: 1 | (i % 40 < 3 ? 16 : 0), yaw: i / 200, pitch: 0 });
  const p = s.w.bodies[0]!.p; return [p.x, p.y, p.z];
});

test('every stored run ends in the same state, bit by bit', async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto('/check.html');
  await page.waitForSelector('body[data-done]', { timeout: 110_000 });
  const done = (await page.locator('body').getAttribute('data-done'))!, [same, all] = done.split('/').map(Number);
  expect(all).toBeGreaterThan(30); expect(same).toBe(all); expect(errors).toEqual([]);
});

test('a link carries the level, the stack and every changed slider', async ({ page, context }) => {
  const errors = errorsOf(page);
  await page.goto('/');
  await page.getByRole('button', { name: /back hop/i }).first().click();
  await page.waitForFunction(() => (window as unknown as { movementum: Handle }).movementum.game.session !== null);
  const link = await page.evaluate(async () => {
    const m = (window as unknown as { movementum: Handle & { share: () => Promise<string>; edit: (id: string, part: Partial<Chosen>) => void } }).movementum, id = m.chosen.value.find((c) => c.id.includes('hop'))!.id;
    m.edit(id, { strength: 0.7, edits: { '0.push.rotate': '120 deg' } });
    return m.share();
  });
  const here = await page.evaluate(() => (window as unknown as { movementum: Handle }).movementum.chosen.value);
  const other = await context.newPage(), more = errorsOf(other);
  await other.goto(link);
  await other.waitForFunction(() => (window as unknown as { movementum: Handle }).movementum.game.session !== null);
  expect(await other.evaluate(() => (window as unknown as { movementum: Handle }).movementum.chosen.value)).toEqual(here);
  expect(errors).toEqual([]); expect(more).toEqual([]);
  const again = await context.newPage();
  await again.goto(link);
  await again.waitForFunction(() => (window as unknown as { movementum: Handle }).movementum.game.session !== null);
  for (const p of [other, again]) await p.evaluate(() => { const g = (window as unknown as { movementum: Handle }).movementum.game; g.session = new (g.session!.constructor as new (r: unknown, s: unknown) => Session)((window as unknown as { movementum: Handle }).movementum.reg, g.session!.setup); });
  expect(await place(other)).toEqual(await place(again));
});
