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
  await page.goto('check.html');
  await page.waitForSelector('body[data-done]', { timeout: 110_000 });
  const done = (await page.locator('body').getAttribute('data-done'))!, [same, all] = done.split('/').map(Number);
  expect(all).toBeGreaterThan(30); expect(same).toBe(all); expect(errors).toEqual([]);
});

test('the results page shows its charts, and dragging the slider changes the speeds', async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto('results.html');
  const bars = page.locator('#slider svg'), before = await bars.getAttribute('aria-label');
  await page.locator('#slider input').fill('36');
  await expect(bars).not.toHaveAttribute('aria-label', before!);
  await page.locator('#examples button').nth(3).click();
  await expect(page.locator('#examples svg path')).toHaveCount(4); // a line and a band for each of the two runs
  expect(errors).toEqual([]);
});

test('a portal turns the view, and a shared race starts with the stack the run began with', async ({ page, context }) => {
  type More = Handle & { play: (l: unknown, s: Chosen[], b: string, m: string) => void; controls: { yaw: number; free: boolean }; share: (r: unknown) => Promise<string>; edit: (id: string, part: Partial<Chosen>) => void; ghost: { value: { run: { time: number } } | null } };
  const errors = errorsOf(page);
  await page.goto('./');
  const [yaw, link, time] = await page.evaluate(async () => {
    const m = (window as unknown as { movementum: More }).movementum, wait = (ms: number): Promise<unknown> => new Promise((r) => { setTimeout(r, ms); });
    const ground = { at: [0, -0.5, 0], size: [200, 1, 200] };
    m.play({ id: 'gate', name: 'Gate', spawn: { at: [0, 0.01, 0] }, floor: -50, pieces: [ground, { kind: 'portal', at: [0, 1, 0], size: [2, 2, 2], exit: { at: [50, 0.01, 0], yaw: 90 } }] }, [{ id: 'base', strength: 1 }], 'person', 'sandbox');
    m.controls.free = true;
    for (let i = 0; i < 300 && m.controls.yaw === 0; i++) await wait(100); // slow machines draw a few pictures per second
    const turned = m.controls.yaw;
    m.play({ id: 'short', name: 'Short', spawn: { at: [0, 0.01, 0] }, floor: -50, pieces: [ground, { kind: 'goal', at: [0, 2, -30], size: [20, 4, 2] }] }, [{ id: 'base', strength: 1 }], 'person', 'speedrun');
    m.controls.free = false;
    const s = m.game.session!, tick = (n: number): void => { for (let i = 0; i < n; i++) s.tick({ keys: 1, yaw: 0, pitch: 0 }); };
    tick(60); m.edit('base', { strength: 0.5 }); tick(60);
    return [turned, await m.share(s.replay(1)), s.w.bodies[0]!.p.z] as [number, string, number];
  });
  expect(yaw).toBeCloseTo(Math.PI / 2, 3); expect(errors).toEqual([]); expect(time).toBeLessThan(-3);
  const other = await context.newPage(), more = errorsOf(other);
  await other.goto(link);
  await other.waitForFunction(() => (window as unknown as { movementum: More }).movementum.ghost.value !== null);
  const got = await other.evaluate(() => { const m = (window as unknown as { movementum: More }).movementum, path = (m.ghost.value!.run as unknown as { path: number[] }).path; return { stack: m.chosen.value, last: path.slice(-3) }; });
  expect(got.stack).toEqual([{ id: 'base', strength: 1 }]); expect(Math.abs(got.last[2]! - time)).toBeLessThan(1); expect(more).toEqual([]);
});

test('a link carries the level, the stack and every changed slider', async ({ page, context }) => {
  const errors = errorsOf(page);
  await page.goto('./');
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

test('without 3D graphics the page says so', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = (): null => null; });
  await page.goto('./');
  await expect(page.getByText('cannot show 3D graphics')).toBeVisible();
});
