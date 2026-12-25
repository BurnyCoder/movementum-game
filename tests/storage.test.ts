/** What the game keeps in the browser, also when that is forbidden, broken or full, and home-made blocks that come from an earlier version or with a link. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Chosen } from '../src/rows/registry';
import type { Block, LevelData } from '../src/rows/schema';

const OWN = 'movementum-blocks';
let kept: Map<string, string>, full: boolean;
/** An empty browser with a page that was just opened. */
function open(before: Record<string, unknown> = {}): void {
  kept = new Map(Object.entries(before).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])); full = false;
  reload();
}
/** The same browser after closing the page and opening it again. */
function reload(): void {
  vi.resetModules();
  const mine = kept;
  vi.stubGlobal('localStorage', { getItem: (k: string) => mine.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new DOMException('full', 'QuotaExceededError'); mine.set(k, v); } });
  vi.stubGlobal('window', { setTimeout: () => 0 }); vi.stubGlobal('location', { origin: 'http://x', pathname: '/', hash: '' });
}
/** Even looking at the storage throws, as browsers do when the player blocks site data. */
const forbid = (): void => { Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new DOMException('no', 'SecurityError'); } }); };
const stored = (key: string): unknown => JSON.parse(kept.get(key) ?? 'null');
const ids = (list: { id: string }[]): string[] => list.map((b) => b.id);
const store = (): Promise<typeof import('../src/ui/store')> => import('../src/ui/store'), storage = (): Promise<typeof import('../src/game/storage')> => import('../src/game/storage');

const on = (...list: string[]): Chosen[] => list.map((id) => ({ id, strength: 1 }));
const own = (id: string, name: string, add: number): Block => ({ id, name, game: 'home-made', family: 'My blocks', badge: 'model', plain: `Adds ${add}`, sources: [], rules: [{ form: 'kick', when: 'press:jump', axis: 'up', add }] });
const field = (id: string, ...pieces: LevelData['pieces']): LevelData => ({ id, name: 'Field', mode: 'sandbox', spawn: { at: [0, 0.01, 0] }, floor: -50, pieces: [{ at: [0, -0.5, 0], size: [100, 1, 100] }, ...pieces] });

beforeEach(() => { open(); vi.spyOn(console, 'error').mockImplementation(() => undefined); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('storage', () => {
  it('gives back what was stored, and the fallback for everything that is no use', async () => {
    const { read, write } = await storage();
    expect(write('a', { x: 1 })).toBe(true); expect(read('a', {})).toEqual({ x: 1 });
    kept.set('broken', '{"x":'); kept.set('null', 'null'); kept.set('other', '{"x":1}');
    expect([read('none', 7), read('broken', 7), read('null', 7), read('other', [])]).toEqual([7, 7, 7, []]);
  });
  it('remembers until the page is closed what the browser refuses to store', async () => {
    const { allowed, read, write } = await storage();
    write('a', 'old'); full = true;
    expect(write('a', 'new')).toBe(false); expect([allowed(), read('a', ''), stored('a')]).toEqual([true, 'new', 'old']);
    full = false; expect(write('a', 'newer')).toBe(true); expect([read('a', ''), stored('a')]).toEqual(['newer', 'newer']);
    forbid(); expect(allowed()).toBe(false); expect(write('b', [1])).toBe(false); expect([read('b', [0]), read('c', [0])]).toEqual([[1], [0]]);
  });
});

describe('the game', () => {
  it('starts and works without any storage, and says so', async () => {
    forbid();
    const st = await store(), { ownMaps } = await import('../src/modes/editor'), { solved, markSolved } = await import('../src/modes/puzzle');
    expect(st.message.value).toMatch(/does not let the game store/);
    st.setSetting('fov', 110); expect(st.settings.value.fov).toBe(110);
    expect(st.keepBlock(own('my-kick', 'My kick', 1))).toBe(false); expect(st.reg.has('my-kick')).toBe(true);
    expect(st.play(field('own-map-a'), on('base'), 'person', 'sandbox')).toBe(true);
    expect(st.editLevel(field('own-map-a', { at: [0, 1, 0] }))).toBe(true); expect(ownMaps()).toHaveLength(1);
    expect(markSolved('puzzle-gap')).toBe(false); expect(solved().has('puzzle-gap')).toBe(true);
  });
  it('starts when stored entries are broken', async () => {
    open({ 'movementum-settings': '{"fov":', [OWN]: [null, { id: 'my-bad', name: 'Bad' }, own('my-good', 'My good', 1)], 'movementum-maps': [null, { id: 'own-map-a' }, field('own-map-b')], 'movementum-solved': '{}', 'movementum-record-course-hop-fixed stack': { path: [] } });
    const st = await store(), { ownMaps } = await import('../src/modes/editor'), { solved } = await import('../src/modes/puzzle'), { best } = await import('../src/modes/records');
    expect(st.settings.value.fov).toBe(95); expect(st.reg.has('my-good')).toBe(true); expect(ids(ownMaps())).toEqual(['own-map-b']); expect(solved().size).toBe(0); expect(best('course-hop', 'fixed stack')).toBeNull();
  });
  it('changes the map and keeps blocks when the storage is full, and says what will be lost', async () => {
    const st = await store();
    st.play(field('own-map-a'), on('base'), 'person', 'sandbox'); full = true;
    expect(st.editLevel(field('own-map-a', { at: [0, 1, 0] }))).toBe(true);
    expect(st.level.value!.pieces).toHaveLength(2); expect(st.message.value).toMatch(/full.*map/);
    expect(st.keepBlock(own('my-kick', 'My kick', 1))).toBe(false); expect(st.reg.has('my-kick')).toBe(true); expect(st.message.value).toMatch(/full.*blocks/);
  });
});

describe('own blocks of an earlier version', () => {
  const old = { ...own('my-old', 'My old', 1), rules: [{ form: 'kick', when: 'press:jump', gone: 3 }] }, good = own('my-good', 'My good', 2), later = own('my-new', 'My new', 3);
  it('stay stored until the player deletes them', async () => {
    open({ [OWN]: [old, good] });
    const st = await store();
    expect(st.reg.has('my-old')).toBe(false); expect(st.unread.value).toMatchObject([{ block: old, why: expect.stringMatching(/"gone" is not a slider/) as string }]); expect(st.message.value).toMatch(/another version/);
    st.keepBlock(later); expect(stored(OWN)).toEqual([good, later, old]);
    st.forgetBlock('my-new'); expect(stored(OWN)).toEqual([good, old]);
    st.dropUnread(st.unread.value[0]!); expect(stored(OWN)).toEqual([good]); expect(st.unread.value).toEqual([]);
  });
  it('do not replace each other when two have the same id', async () => {
    open({ [OWN]: [good, own('my-good', 'My good', 9)] });
    expect(ids((await store()).reg.data.blocks.filter((b) => b.id.startsWith('my-')))).toEqual(['my-good', 'my-my-good']);
  });
});

describe('a link', () => {
  const mix = (add: number): Block => own('my-my-mix', 'My mix', add), hash = (link: string): string => link.slice(link.indexOf('#'));
  /** What a friend with these own blocks sends. */
  async function sent(blocks: Block[], stack: Chosen[], level: LevelData | string = 'playground'): Promise<string> {
    open({ [OWN]: blocks });
    const st = await store();
    expect(st.play(typeof level === 'string' ? st.reg.level(level)! : level, stack, 'person', 'sandbox')).toBe(true);
    return hash(await st.shareLink());
  }
  const ownOf = (st: Awaited<ReturnType<typeof store>>): Block[] => st.reg.data.blocks.filter((b) => b.id.startsWith('my-'));

  it('leaves a block of yours with the same name alone', async () => {
    const link = await sent([mix(1)], on('base', 'my-my-mix'));
    open({ [OWN]: [mix(2)] });
    let st = await store(), s = await st.readLink(link);
    expect(ownOf(st)).toEqual([mix(2), { ...mix(1), id: 'my-my-mix-2' }]); expect(stored(OWN)).toEqual(ownOf(st));
    expect(s!.stack).toEqual(on('base', 'my-my-mix-2')); expect(st.message.value).toMatch(/My mix/);
    // The address stays in the browser, so the same link is opened again whenever the page is loaded.
    reload(); st = await store(); s = await st.readLink(link);
    expect(ownOf(st)).toHaveLength(2); expect(s!.stack).toEqual(on('base', 'my-my-mix-2')); expect(st.message.value).toBeNull();
  });
  it('takes your own block when it is the same', async () => {
    const link = await sent([mix(1)], on('base', 'my-my-mix'));
    reload(); const st = await store(), s = await st.readLink(link);
    expect(ownOf(st)).toEqual([mix(1)]); expect(s!.stack).toEqual(on('base', 'my-my-mix'));
  });
  it('brings the block that a trick is morphed into, under the name it has here', async () => {
    const link = await sent([mix(1)], [...on('base'), { id: 'dash', strength: 1, morph: { to: 'my-my-mix', t: 0.5 } }]);
    open({ [OWN]: [mix(2)] });
    const st = await store(), s = await st.readLink(link);
    expect(s!.stack[1]).toEqual({ id: 'dash', strength: 1, morph: { to: 'my-my-mix-2', t: 0.5 } }); expect(st.reg.block('my-my-mix-2').rules).toEqual(mix(1).rules);
  });
  it('drops a morph into something that did not come with it, and says so', async () => {
    const st = await store(), { pack } = await import('../src/rows/share');
    const link = async (stack: Chosen[]): Promise<string> => `#s=${await pack({ v: 1, level: 'playground', body: 'person', stack })}`;
    st.keepBlock(mix(2)); // not the one that the sender meant
    for (const to of ['my-my-mix', 'gone-since']) {
      const s = await st.readLink(await link([{ id: 'dash', strength: 1, morph: { to, t: 0.5 } }]));
      expect(s!.stack[0]!.morph).toBeUndefined(); expect(st.message.value).toMatch(/"Dash" was mixed/);
    }
    await expect(st.readLink(await link(on('gone-since')))).rejects.toThrow(/no block "gone-since"/); expect(ownOf(st)).toHaveLength(1);
  });
  it('from before, with its blocks inside the stack, still opens', async () => {
    open({ [OWN]: [mix(2)] });
    const st = await store(), { pack } = await import('../src/rows/share');
    const s = await st.readLink(`#s=${await pack({ v: 1, level: 'playground', body: 'person', stack: [...on('base'), { id: 'my-my-mix', strength: 1, own: mix(1) }] })}`);
    expect(s!.stack).toEqual(on('base', 'my-my-mix-2')); expect(ownOf(st)).toHaveLength(2);
  });
  it('to a run plays the same for somebody whose own blocks have the same names', async () => {
    const start = field('own-map-a', { at: [0, 20, -12], size: [10, 42, 2], zone: true, tags: ['goal'] }); start.stack = on('base', 'my-kick');
    open({ [OWN]: [mix(6), own('my-kick', 'My kick', 4)] });
    let st = await store();
    st.play(start, on('base', 'my-kick'), 'person', 'sandbox');
    const { keyBit } = await import('../src/forms/readings'), session = st.game.session!, run = st.game.run!;
    for (let i = 0; run.ended === null && i < 2000; i++) {
      if (i === 60) st.setStack([...on('base'), { id: 'dash', strength: 1, morph: { to: 'my-my-mix', t: 1 } }]);
      session.tick({ keys: keyBit('forward') | (i % 40 === 20 ? keyBit('jump') : 0), yaw: 0, pitch: 0 }); run.tick();
    }
    const time = run.time, link = hash(await st.shareLink(session.replay(time)));
    expect(run.ended).not.toBeNull();
    open({ [OWN]: [mix(1), own('my-kick', 'My kick', 1)] });
    st = await store(); const s = (await st.readLink(link))!, { ghostOf } = await import('../src/modes/finish');
    expect(s.stack).toEqual(on('base', 'my-my-kick')); expect((s.level as LevelData).stack).toEqual(s.stack);
    expect(ghostOf(st.reg, s.level as LevelData, s)).toMatchObject({ same: true, time });
  });
  it('to a run is refused when a block that was on at any time of it, or a target of a morph, was deleted', async () => {
    const st = await store(), walk = on('base'), kick = own('my-kick', 'My kick', 4);
    for (const way of [on('base', 'my-kick'), [...walk, { id: 'dash', strength: 1, morph: { to: 'my-kick', t: 0.5 } }]]) for (const [first, then] of [[way, walk], [walk, way]] as const) {
      st.keepBlock(kick); st.play(field('own-map-a'), first, 'person', 'sandbox');
      const s = st.game.session!, tick = (): void => { for (let i = 0; i < 30; i++) s.tick({ keys: 1, yaw: 0, pitch: 0 }); };
      tick(); expect(st.setStack(then)).toBe(true); tick(); st.setStack(walk); tick(); const run = s.replay(1);
      expect(await st.shareLink(run)).toMatch(/#s=/); st.forgetBlock('my-kick');
      await expect(st.shareLink(run)).rejects.toThrow(/A block of this run was deleted/); expect(await st.shareLink()).toMatch(/#s=/); // the situation without it can still be shared
    }
  });
});

describe('deleting an own block', () => {
  it('also takes it out of tricks that are morphed into it', async () => {
    const st = await store();
    st.keepBlock(own('my-kick', 'My kick', 1)); st.keepBlock(own('my-other', 'My other', 1));
    st.play(field('own-map-a'), [...on('base'), { id: 'dash', strength: 1, morph: { to: 'my-kick', t: 0.5 } }], 'person', 'sandbox');
    expect(st.forgetBlock('my-other')).toBe(true); expect(st.game.session!.touched).toBe(false); // it was not in use, so the run goes on
    expect(st.forgetBlock('my-kick')).toBe(true); expect(st.chosen.value).toEqual(on('base', 'dash')); expect(stored(OWN)).toEqual([]);
  });
});

describe('what cannot be opened', () => {
  it('leaves you where you are, with the reason', async () => {
    const st = await store();
    expect(st.play(field('own-map-a', { kind: 'gone', at: [0, 0, 0] }), on('base'), 'person', 'sandbox')).toBe(false);
    expect([st.mode.value, st.level.value, st.game.session]).toEqual(['home', null, null]); expect(st.message.value).toMatch(/"Field" cannot be opened.*"gone"/);
    st.play(field('own-map-b'), on('base'), 'person', 'sandbox');
    const session = st.game.session!, replay = session.replay(), still = (): void => { expect([st.mode.value, st.level.value!.id, st.game.rerun]).toEqual(['sandbox', 'own-map-b', null]); expect(st.game.session).toBe(session); };
    expect(st.start(field('own-map-a', { kind: 'gone', at: [0, 0, 0] }), 'speedrun')).toBe(false); still();
    expect(st.watch({ ...replay, level: 'gone' })).toBe(false); expect(st.message.value).toMatch(/does not have that level/); still();
    expect(st.watch({ ...replay, stack: on('gone') })).toBe(false); expect(st.message.value).toMatch(/"gone"/); still();
    st.mode.value = 'home'; expect(st.watch(replay)).toBe(true); expect(st.mode.value).toBe('sandbox');
    expect(st.editLevel(field('own-map-b', { kind: 'gone', at: [0, 0, 0] }))).toBe(false); expect(st.level.value!.pieces).toHaveLength(1);
  });
});
