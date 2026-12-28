/**
 * The whole program (src/main.tsx) as a player meets it: keys, mouse, focus, panels, messages and the names of all controls. There is no
 * browser here, only a small stand-in for the page, and nothing is drawn or heard. How it looks can only be seen in a real one.
 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Chosen } from '../src/rows/registry';
import type { Block, LevelData, RuleData } from '../src/rows/schema';
import type { Input } from '../src/sim/types';
import type { Replay } from '../src/game/session';

/** What the picture and the sound were last told. */
const told = vi.hoisted(() => ({ yaw: 0, hushed: false }));
vi.mock('../src/render/scene', () => {
  const nothing = (): void => undefined;
  return { Scene: class { camera = { fov: 0, updateProjectionMatrix: nothing }; resize = nothing; load = nothing; outline = nothing; setGhost = nothing; setPath = nothing; burst = nothing; pick = (): null => null; draw(...all: unknown[]): void { told.yaw = (all[4] as { yaw: number }).yaw; } } };
});
vi.mock('../src/render/sound', () => ({ Sound: class { wake(): void { /* silent */ } set(): void { /* silent */ } play(): void { /* silent */ } hush(on: boolean): void { told.hushed = on; } } }));

/** One element or text of the page: just enough for Preact, for focus and for events that rise to the window. */
class Item extends EventTarget {
  childNodes: Item[] = []; parentNode: Item | null = null; attrs: Record<string, string> = {}; style: Record<string, unknown> = {}; value = ''; checked = false; files: unknown[] = [];
  constructor(public localName: string, public data = '') { super(); }
  get nodeType(): number { return this.localName ? 1 : 3; }
  get type(): string { return this.attrs.type ?? (this.localName === 'input' ? 'text' : ''); }
  set type(v: string) { this.attrs.type = v; }
  get nextSibling(): Item | null { const l = this.parentNode?.childNodes; return l?.[l.indexOf(this) + 1] ?? null; }
  get textContent(): string { return this.data + this.childNodes.map((n) => n.textContent).join(''); }
  setAttribute(k: string, v: unknown): void { this.attrs[k] = String(v); }
  removeAttribute(k: string): void { delete this.attrs[k]; }
  insertBefore(n: Item, next: Item | null): Item { n.remove(); this.childNodes.splice(next ? this.childNodes.indexOf(next) : this.childNodes.length, 0, n); n.parentNode = this; return n; }
  remove(): void { if (!this.parentNode) return; if (this.contains(page.activeElement)) page.activeElement = body; this.parentNode.childNodes.splice(this.parentNode.childNodes.indexOf(this), 1); this.parentNode = null; }
  contains(n: Item | null): boolean { return n !== null && (n === this || this.contains(n.parentNode)); }
  closest(names: string): Item | null { return names.split(', ').some((n) => n === this.localName || n === `.${this.attrs.class}`) ? this : (this.parentNode?.closest(names) ?? null); }
  all(test: (n: Item) => boolean): Item[] { return [...(test(this) ? [this] : []), ...this.childNodes.flatMap((n) => n.all(test))]; }
  get control(): boolean { return ['button', 'input', 'select', 'summary', 'a'].includes(this.localName) && !('disabled' in this.attrs); }
  focus(): void { if (body.contains(this) && (this.control || 'tabIndex' in this.attrs)) page.activeElement = this; }
  blur(): void { if (page.activeElement === this) page.activeElement = body; }
  /** A dialog takes the focus: https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal */
  showModal(): void { open(this); this.all((n) => n.control)[0]?.focus(); }
  requestPointerLock?: () => Promise<void> = () => { catchMouse(this); return Promise.resolve(); };
}
const body = new Item('body'), view = new Item('canvas'), ui = new Item('div');
const page = Object.assign(new EventTarget(), {
  body, activeElement: body, pointerLockElement: null as Item | null, hidden: false, exitPointerLock: (): void => { catchMouse(null); },
  createElementNS: (_: string, name: string) => new Item(name), createTextNode: (text: string) => new Item('', text), querySelector: (q: string) => (q === '#view' ? view : ui),
});
const win = Object.assign(new EventTarget(), { innerWidth: 1000, setTimeout: () => 0 });
let modal: Item | null = null;
function open(dialog: Item): void { modal = dialog; }
/** Hand the mouse to the game, or take it away. */
function catchMouse(by: Item | null): void { page.pointerLockElement = by; page.dispatchEvent(new Event('pointerlockchange')); }
const caught = (): boolean => page.pointerLockElement !== null;

/** An event that rises from an element to the window. */
function send(at: Item, type: string, more: object = {}): Event {
  const e = new Event(type, { cancelable: true });
  Object.defineProperties(e, Object.fromEntries(Object.entries({ target: at, repeat: false, button: 0, ...more }).map(([k, value]) => [k, { value }])));
  for (let n: Item | null = at; n; n = n.parentNode) n.dispatchEvent(e);
  page.dispatchEvent(e); win.dispatchEvent(e);
  return e;
}
const down = (code: string): Event => send(page.activeElement, 'keydown', { code }), up = (code: string): Event => send(page.activeElement, 'keyup', { code });
/** Press a key and let it go. If the page does not forbid it, the browser does what it always does with this key. */
async function tap(code: string): Promise<void> {
  const at = page.activeElement;
  if (!down(code).defaultPrevented) {
    if (modal && !body.contains(modal)) modal = null;
    if (code === 'Tab') { const list = (modal ?? body).all((n) => n === page.activeElement || n.control); list[(list.indexOf(page.activeElement) + 1) % list.length]?.focus(); }
    if ((code === 'Space' || code === 'Enter') && at.localName === 'button') send(at, 'click');
    if (code === 'Escape' && modal) { const m = modal; modal = null; m.dispatchEvent(new Event('close')); }
  }
  up(code); await drawn();
}
/** Click like a mouse does: the focus goes to a control, or away. */
async function click(at: Item): Promise<void> { send(at, 'mousedown'); if (at.control) at.focus(); else page.activeElement.blur(); send(at, 'mouseup'); send(at, 'click'); await drawn(); }

let pictures: FrameRequestCallback[] = [], now = 0;
/** Until Preact has changed the page. */
const drawn = (): Promise<void> => new Promise((r) => { setTimeout(r, 0); });
/** Let the game draw some pictures, 60 for a second unless another rate is given. */
async function frames(n: number, until: () => boolean = () => false, rate = 60): Promise<void> {
  for (let i = 0; i < n && !until(); i++) { now += 1000 / rate; const list = pictures; pictures = []; for (const f of list) f(now); }
  await drawn();
}

/** The name that a screen reader says: https://www.w3.org/TR/accname-1.2/ */
const nameOf = (n: Item): string => (n.attrs['aria-label'] ?? (n.closest('label')?.textContent || n.textContent || n.attrs.title || n.attrs.placeholder || '')).trim();
const controls = (at: Item = ui): Item[] => at.all((n) => ['button', 'input', 'select'].includes(n.localName));
const find = (name: string | RegExp, at: Item = ui): Item | undefined => controls(at).find((n) => (typeof name === 'string' ? nameOf(n) === name : name.test(nameOf(n))));
const get = (name: string | RegExp): Item => { const n = find(name); if (!n) throw new Error(`No control "${String(name)}" among: ${controls().map(nameOf).join(' | ')}`); return n; };
const side = (): Item => ui.all((n) => n.localName === 'aside')[0]!;

let kept: Map<string, string>, full = false, st: typeof import('../src/ui/store'), lab: typeof import('../src/modes/lab'), keys: typeof import('../src/game/input');
const address = { origin: 'http://x', pathname: '/', hash: '' }, history = { replaceState: vi.fn() };
class Search { static all: Search[] = []; sent: { type: string; list?: unknown[] }[] = []; ended = false; onmessage: ((e: { data: unknown }) => void) | null = null; constructor() { Search.all.push(this); } postMessage(m: { type: string }): void { this.sent.push(m); } terminate(): void { this.ended = true; } }
const working = (): Search[] => Search.all.filter((w) => !w.ended);

const on = (...ids: string[]): Chosen[] => ids.map((id) => ({ id, strength: 1 }));
const lane: LevelData = { id: 'lane', name: 'Lane', mode: 'speedrun', spawn: { at: [0, 0.01, 0] }, floor: -50, stack: on('base'), pieces: [{ at: [0, -0.5, -40], size: [10, 1, 100] }, { at: [0, 1, -8], size: [10, 4, 2], zone: true, tags: ['goal'] }] };
/** In the middle of a game, with the mouse caught. */
async function enter(l: LevelData = st.reg.level('playground')!, stack = on('base'), mode: 'sandbox' | 'speedrun' | 'puzzle' = 'sandbox'): Promise<void> { expect(st.play(l, stack, 'person', mode)).toBe(true); catchMouse(view); await drawn(); }
/** Run to the goal. */
async function finish(l = lane): Promise<void> { await enter(l, on('base'), 'speedrun'); down('KeyW'); await frames(600, () => st.finished.value !== null); up('KeyW'); expect(st.finished.value).not.toBeNull(); }
/** Watch a recording to its end, and do something after a second and a half of it. Does the world end as it was recorded? */
async function same(replay: Replay, rate = 60, meddle: () => unknown = () => undefined): Promise<boolean | null> {
  expect(st.watch(replay)).toBe(true);
  const r = st.game.rerun!, read = r.read.bind(r); let end: boolean | null = null;
  r.read = () => { const i = read(); if (!i) end = r.same(); return i; };
  await frames(1.5 * rate, undefined, rate); await meddle(); await frames(60 * rate, () => st.game.rerun === null, rate);
  return end;
}

beforeAll(async () => {
  body.insertBefore(view, null); body.insertBefore(ui, null); kept = new Map();
  vi.stubGlobal('window', win); vi.stubGlobal('document', page); vi.stubGlobal('location', address); vi.stubGlobal('history', history); vi.stubGlobal('Worker', Search);
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new DOMException('full', 'QuotaExceededError'); kept.set(k, v); } });
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => pictures.push(f)); vi.stubGlobal('cancelAnimationFrame', () => undefined);
  await import('../src/main'); st = await import('../src/ui/store'); lab = await import('../src/modes/lab'); keys = await import('../src/game/input'); now = performance.now();
}, 120_000);
beforeEach(async () => {
  full = false; kept.clear(); win.dispatchEvent(new Event('blur')); if (caught()) catchMouse(null);
  st.game.controls!.bindings = keys.DEFAULT_KEYS; st.game.controls!.free = false;
  st.mode.value = 'home'; st.panel.value = 'none'; st.openCard.value = null; st.finished.value = null; st.message.value = null; st.ghost.value = null; page.activeElement = body; modal = null;
  await drawn();
});

describe('the keyboard', () => {
  it('walks through the menu and into a panel with Tab, and leaves the panel with Escape', async () => {
    await tap('Tab'); expect(nameOf(page.activeElement)).toMatch(/^Start here/); expect(st.panel.value).toBe('none');
    await enter(); await tap('Tab');
    expect([st.panel.value, caught(), side().contains(page.activeElement)]).toEqual(['stack', false, true]);
    await tap('Tab'); expect(st.panel.value).toBe('stack'); expect(page.activeElement.control && side().contains(page.activeElement)).toBe(true);
    await tap('Escape'); expect([st.panel.value, caught()]).toEqual(['none', true]); // back to where you were: playing
  });
  it('gives the focus back to the button that opened the panel', async () => {
    await enter(); catchMouse(null);
    await click(get('Stack')); expect(side().contains(page.activeElement)).toBe(true);
    await click(get('Add a technique or glitch')); await click(get(/^Dash/)); expect(st.openCard.value).toBe('dash');
    await tap('Escape'); expect([st.panel.value, st.openCard.value, nameOf(page.activeElement), caught()]).toEqual(['none', null, 'Stack', false]);
    await click(get('Graphs')); await click(view); expect([st.panel.value, caught(), page.activeElement]).toEqual(['none', true, body]);
  });
  it('still moves the body and calls panels while a slider has the focus', async () => {
    await enter(); await tap('Tab'); side().all((n) => n.type === 'range')[0]!.focus();
    const c = st.game.controls!, pressed = (code: string): number => { down(code); const k = c.read(0.01).keys; up(code); c.read(0.01); return k; };
    expect(pressed('KeyW')).toBe(1); expect(pressed('Space')).toBeGreaterThan(0); expect(pressed('ArrowUp')).toBe(0); // that one belongs to the slider
    await tap('KeyG'); expect(st.panel.value).toBe('live');
  });
  it('presses a button without jumping, and writes text without playing', async () => {
    await enter(); await tap('KeyB'); const c = st.game.controls!, search = get(/^Search/); c.read(0.01);
    search.focus(); await tap('KeyG'); await tap('Space'); expect([st.panel.value, c.read(0.01).keys]).toEqual(['catalogue', 0]);
    get('Close').focus(); await tap('Space'); expect([st.panel.value, c.read(0.01).keys]).toEqual(['none', 0]);
  });
  it('stays in the panel with Tab when the button that had the focus is gone', async () => {
    const press = async (name: string): Promise<void> => { get(name).focus(); await tap('Enter'); expect(page.activeElement).toBe(body); await tap('Tab'); }, open = (): unknown[] => [st.panel.value, st.openCard.value, caught()];
    await enter(undefined, on('base', 'dash', 'back-hop')); await tap('Tab'); await press(`Remove ${st.reg.block('dash').name}`); expect(open()).toEqual(['stack', null, false]);
    await tap('KeyB'); page.activeElement.blur(); await tap('Tab'); expect(open()).toEqual(['catalogue', null, false]);
    st.openCard.value = 'back-hop'; await drawn(); await press('Turn off'); expect(open()).toEqual(['catalogue', 'back-hop', false]);
  });
  it('does not open the list of all tricks or the finder in a puzzle', async () => {
    const l = st.reg.level('puzzle-gap')!; await enter(l, l.stack as Chosen[], 'puzzle');
    for (const code of ['KeyB', 'KeyH']) { await tap(code); expect([code, st.panel.value, caught()]).toEqual([code, 'none', true]); }
  });
  it('plays on with Enter', async () => {
    await enter(); catchMouse(null); await tap('Enter'); expect(caught()).toBe(true);
    await tap('Tab'); await tap('Enter'); expect([st.panel.value, caught()]).toEqual(['none', true]);
  });
  it('does not play what was pressed before the start, or while the game was on hold', async () => {
    down('Space'); up('Space'); down('ArrowDown'); up('ArrowDown'); await enter();
    const began = (): boolean => st.game.session!.track.some(([, k]) => k !== 0);
    await frames(30); expect(began()).toBe(false);
    catchMouse(null); down('Space'); up('Space'); await frames(3); catchMouse(view); await frames(5); expect(began()).toBe(false);
    await tap('KeyP'); down('Space'); up('Space'); await frames(3); await tap('KeyP'); await frames(5); expect(began()).toBe(false);
    lab.openLab('back-hop'); catchMouse(view); lab.watchDemo(); await frames(30); await tap('Space'); expect(st.game.demo).not.toBeNull();
    await frames(600, () => st.game.demo === null); await frames(5); expect([st.game.demo, began()]).toEqual([null, false]);
    down('Space'); up('Space'); await frames(5); expect(began()).toBe(true);
  });
  it('works where the browser cannot catch the mouse', () => {
    const c = new keys.Controls(Object.assign(new Item('canvas'), { requestPointerLock: undefined }) as unknown as HTMLElement);
    c.lock(); expect(c.active).toBe(true);
  });
});

describe('the keys of the body', () => {
  const settings = async (): Promise<void> => { await enter(); catchMouse(null); await click(get('Settings')); };
  const key = (k: string): Item => get(new RegExp(`^(Key for|Press a key for) ${k}\\b`)), bound = (): Record<string, string[]> => st.game.controls!.bindings;
  it('start with the original ones when what is stored is broken or forbidden', () => {
    const canvas = view as unknown as HTMLElement;
    for (const text of ['{"jump":', '[]', '{"jump":7,"dash":null,"gone":["KeyV"]}']) { kept.set('movementum-keys', text); expect(new keys.Controls(canvas).bindings).toEqual(keys.DEFAULT_KEYS); }
    kept.set('movementum-keys', '{"jump":["KeyV"]}'); expect(new keys.Controls(canvas).bindings).toEqual({ ...keys.DEFAULT_KEYS, jump: ['KeyV'] });
    const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!;
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new DOMException('no', 'SecurityError'); } });
    try { expect(new keys.Controls(canvas).bindings).toEqual(keys.DEFAULT_KEYS); } finally { Object.defineProperty(globalThis, 'localStorage', old); }
  });
  it('are put right when an earlier version stored Escape or one key for two things', () => {
    const from = (text: string): Record<string, string[]> => { kept.set('movementum-keys', text); return new keys.Controls(view as unknown as HTMLElement).bindings; }, usual = keys.DEFAULT_KEYS;
    expect(from('{"jump":["KeyK"],"crouch":["KeyK"],"dash":["Escape"],"use":["Escape","KeyV"]}')).toEqual({ ...usual, jump: ['KeyK'], use: ['KeyV'] });
    expect(from('{"jump":["KeyL"]}')).toEqual({ ...usual, jump: ['KeyL'], load: ['Space'] }); // from before there was a key for loading
    expect(from('{"forward":["Space"],"jump":["Space"]}')).toEqual({ ...usual, forward: ['Space'], jump: ['KeyW'] });
  });
  it('are named after what they do and what stands on them', async () => {
    await settings();
    expect(['left', 'sprint', 'fire'].map((k) => nameOf(key(k)))).toEqual(['Key for left: A / Arrow Left', 'Key for sprint: Shift', 'Key for fire: left mouse']);
  });
  it('change one at a time, and nothing else hears the key', async () => {
    await settings(); const paused = st.game.session!.paused;
    await click(key('jump')); await click(key('crouch')); await tap('KeyP');
    expect([bound().jump, bound().crouch, st.game.session!.paused]).toEqual([['Space'], ['KeyP'], paused]);
    expect(JSON.parse(kept.get('movementum-keys')!)).toMatchObject({ crouch: ['KeyP'] });
  });
  it('stay as they are after Escape and after closing the panel', async () => {
    await settings(); await click(key('jump')); await tap('Escape'); expect([bound().jump, st.panel.value]).toEqual([['Space'], 'settings']);
    await click(key('jump')); await click(get('Close')); await tap('KeyW'); expect(bound()).toEqual(keys.DEFAULT_KEYS);
  });
  it('swap when one is taken, and you are told', async () => {
    await settings(); await click(key('jump')); await tap('KeyW');
    expect([bound().jump, bound().forward]).toEqual([['KeyW'], ['Space', 'ArrowUp']]); expect(st.message.value).toMatch(/W was "forward".*Space/);
  });
  it('are no longer keys of the interface, and you are told', async () => {
    await settings(); await click(key('dash')); await tap('KeyR'); expect(st.message.value).toMatch(/R .*no longer starts again/);
    await click(view); await frames(5); const { ticks } = st.game.session!; expect(ticks).toBeGreaterThan(0);
    down('KeyR'); await frames(1); expect(st.game.session!.ticks).toBeGreaterThan(ticks); expect(st.game.session!.w.bodies[0]!.keys).not.toBe(0);
  });
  it('can be a mouse button, and all come back with one click', async () => {
    await settings(); await click(key('fire')); await tap('KeyV'); expect(bound().fire).toEqual(['KeyV']);
    await click(key('fire')); await click(key('fire')); expect(bound().fire).toEqual(['Mouse0']);
    await click(key('fire')); send(key('fire'), 'mousedown', { button: 1 }); await drawn(); expect(bound().fire).toEqual(['Mouse1']);
    await click(get('Original keys')); expect(bound()).toEqual(keys.DEFAULT_KEYS); expect(nameOf(key('fire'))).toBe('Key for fire: left mouse');
  });
  it('are the ones on the screen', async () => {
    await enter(); await frames(10); const boxes = (): string => ui.all((n) => n.attrs.class === 'keys')[0]!.textContent;
    expect(boxes()).toBe('QWEASD⇧C●jump');
    st.game.controls!.bind('dash', 'ArrowRight'); st.game.controls!.bind('swap', 'Backslash'); await frames(10); expect(boxes()).toBe('\\W→ASD⇧C●jump');
  });
});

describe('the end of a run', () => {
  it('opens a dialog that has the focus, also when nothing can be stored', async () => {
    full = true; await finish(); await frames(3);
    const box = ui.all((n) => n.localName === 'dialog')[0]!;
    expect([modal, nameOf(box), box.contains(page.activeElement), caught()]).toEqual([box, 'Run finished', true, false]);
    expect(page.activeElement.localName).not.toBe('button'); // somebody who still holds jump must not press "Again"
    expect(box.textContent).toMatch(/could not be stored in this browser/);
    await tap('Tab'); expect([nameOf(page.activeElement), st.panel.value]).toEqual(['Again', 'none']);
    st.say('Something'); await drawn(); expect(box.textContent).toMatch(/Something/); // the rest of the page is behind the dialog
  });
  it('keeps the mouse and the panels away until you choose', async () => {
    await finish(); await click(view); await tap('KeyB'); await tap('Digit2'); expect([caught(), st.panel.value, st.finished.value !== null]).toEqual([false, 'none', true]);
    await tap('Escape'); await frames(3); expect([st.finished.value, st.game.run!.ended, st.game.session!.ticks]).toEqual([null, null, 0]);
    await finish(); await tap('KeyR'); expect(st.finished.value).toBeNull();
  });
  it('stays when a panel was open at the goal and you slide on into the void', async () => {
    const edge: LevelData = { ...lane, id: 'edge', floor: -3, pieces: [{ at: [0, -0.5, 0], size: [10, 1, 15] }, { at: [0, 1, -7.5], size: [10, 4, 1], zone: true, tags: ['goal'] }] };
    await enter(edge, on('base'), 'speedrun'); await tap('KeyG'); expect(st.panel.value).toBe('live'); down('KeyW');
    await frames(600, () => st.finished.value !== null); expect(st.finished.value).not.toBeNull(); await frames(180); up('KeyW'); expect(st.finished.value).not.toBeNull(); expect(st.game.run!.ended).not.toBeNull();
  });
  it('says nothing about the storage when the time was kept', async () => { await finish({ ...lane, id: 'lane-2' }); await drawn(); expect(ui.textContent).not.toMatch(/could not be stored/); });
});

describe('running time backwards', () => {
  const time = (): number => st.game.session!.w.time;
  it('ends when the key goes up, the window loses the focus or the mouse gets free', async () => {
    for (const end of [(): unknown => up('KeyZ'), (): unknown => win.dispatchEvent(new Event('blur')), (): void => { catchMouse(null); catchMouse(view); }]) {
      await enter(); await frames(120); const then = time();
      down('KeyZ'); await frames(20); const back = time(); expect(back).toBeLessThan(then - 0.2);
      end(); await frames(20); expect(time()).toBeGreaterThan(back + 0.2); up('KeyZ');
    }
  });
  it('leaves a recording alone', async () => {
    await enter(); await tap('KeyW'); await frames(120); const replay = st.game.session!.replay();
    expect(st.watch(replay)).toBe(true); await frames(40); down('KeyZ'); const then = time(); await frames(20); up('KeyZ'); expect(time()).toBeGreaterThan(then + 0.2);
  });
  const SAVED = ['KeyZ', 'Digit1', 'Digit2'], hold = async (code: string): Promise<void> => { down(code); await frames(15); up(code); };
  it('does not spoil a recording, and neither do the keys for saving and going back, and you are told', async () => {
    await enter(); down('KeyW'); await frames(60); await tap('Digit1'); await frames(60); await tap('Digit2'); await frames(20); await tap('KeyA'); await frames(60); up('KeyW');
    const replay = st.game.session!.replay();
    for (const code of SAVED) { expect(await same(replay, 60, async () => { await hold(code); expect(st.message.value).toMatch(/only while you play yourself.*R/); }), code).toBe(true); }
  });
  it('keeps the tricks a recording was made with, and says so', async () => {
    await enter(); down('KeyW'); await frames(150); up('KeyW'); const replay = st.game.session!.replay();
    const pin = (): void => { st.wheel.value = { id: st.chosen.value[0]!.id, path: 'strength', lo: 0, hi: 3, label: 'Strength' }; }; // forgotten whenever a recording starts
    const ways: (() => unknown)[] = [() => { pin(); return tap('Minus'); }, () => st.addBlock('dash'), () => st.removeBlock(st.chosen.value[0]!.id)];
    for (const change of ways) expect(await same(replay, 60, async () => { await change(); expect(st.message.value).toMatch(/keeps the tricks.*R/); })).toBe(true);
    st.addBlock('dash'); expect(st.chosen.value.some((c) => c.id === 'dash')).toBe(true); // over: now you can change them again
  });
  const BUILD = /build only while you play yourself.*R/;
  it('does not build into a recording, whichever way you try, and says so', async () => {
    await enter(); down('KeyW'); await frames(150); up('KeyW'); const replay = st.game.session!.replay(), maps = (): string[] => [...kept.keys()].filter((k) => k.includes('map'));
    const ways: (() => unknown)[] = [async () => { await tap('KeyN'); await frames(3); await tap('KeyN'); }, () => click(get('Build')), async () => { st.openCard.value = 'closing-walls'; await drawn(); await click(get(/^Put down/)); }];
    for (const [i, build] of ways.entries()) { expect(await same(replay, 60, async () => { st.message.value = null; await build(); expect(st.message.value, String(i)).toMatch(BUILD); }), String(i)).toBe(true); expect(maps()).toEqual([]); st.openCard.value = null; }
  });
  it('leaves no own blocks behind that a recording refused', async () => {
    await enter(undefined, on('base', 'dash', 'back-hop')); down('KeyW'); await frames(150); up('KeyW'); const replay = st.game.session!.replay(), own = (): string[] => st.reg.data.blocks.filter((b) => b.id.startsWith('my-')).map((b) => `${b.id} ${b.name}`), before = own();
    const ways: (() => unknown)[] = [
      async () => { st.panel.value = 'stack'; await drawn(); await click(get('Press into one block')); },
      async () => { st.openCard.value = 'dash'; await drawn(); await click(get('Save as my own')); },
      async () => { st.panel.value = 'catalogue'; await drawn(); await click(get('Empty forms')); await click(controls(side()).find((n) => n.attrs.class === 'entry')!); },
    ];
    for (const [i, make] of ways.entries()) { expect(await same(replay, 60, async () => { st.message.value = null; await make(); expect(st.message.value, String(i)).toMatch(/keeps the tricks.*R/); }), String(i)).toBe(true); expect(own(), String(i)).toEqual(before); st.openCard.value = null; st.panel.value = 'none'; }
  });
  it('leaves own blocks as they are while a recording runs that may still need them', async () => {
    st.reg.add({ ...st.reg.block('dash'), id: 'my-dash', name: 'My dash', needs: undefined, demo: undefined }); await enter(undefined, on('base', 'my-dash')); down('KeyW'); await frames(150); up('KeyW'); const replay = st.game.session!.replay();
    expect(await same(replay, 60, async () => { st.openCard.value = 'my-dash'; await drawn(); const name = get('Name of your block'); name.value = 'Other'; send(name, 'change'); await drawn(); expect(st.reg.block('my-dash').name).toBe('My dash'); st.chosen.value = on('base'); expect(st.forgetBlock('my-dash')).toBe(false); expect(st.reg.has('my-dash')).toBe(true); })).toBe(true);
    st.openCard.value = null; await enter(); expect(st.forgetBlock('my-dash')).toBe(true);
  });
  it('does not spoil a demo either', async () => {
    /** Where the demo leads, picture by picture, when these keys are pressed on the way. */
    const way = async (...codes: string[]): Promise<number[]> => {
      lab.openLab('back-hop'); catchMouse(view); lab.watchDemo(); const seen: number[] = []; expect(st.game.demoEnds).toBeGreaterThan(2);
      for (let i = 0; i < 110; i++) { if (i % 30 === 20) for (const c of codes) down(c); await frames(1); if (i % 30 === 29) codes.forEach(up); seen.push(st.game.session!.w.bodies[0]!.p.z); }
      expect(st.game.demo).not.toBeNull(); return seen;
    };
    const alone = await way(); expect(await way()).toEqual(alone);
    for (const codes of [['KeyZ'], ['Digit2', 'Digit1'], ['KeyN']]) { expect(await way(...codes), codes.join()).toEqual(alone); expect(st.message.value).toMatch(/only while you play yourself/); }
  });
});

describe('a recording', () => {
  it('with a fall back to a checkpoint ends as recorded at any number of pictures per second', async () => {
    const gap: LevelData = { ...lane, id: 'gap', floor: -4, pieces: [{ at: [0, -0.5, -4], size: [10, 1, 20] }, { at: [0, 1, -8], size: [10, 4, 1], zone: true, tags: ['checkpoint'] }] };
    const wrong: string[] = [];
    for (const n of [400, 500]) { // whether a fall comes early or late in its picture depends on all of these numbers
      await enter(gap); down('KeyW'); await frames(n); up('KeyW'); const replay = st.game.session!.replay(); expect(replay.commands.filter((c) => c[1] === 'load').length).toBeGreaterThan(1);
      for (const rate of [20, 25, 30, 48, 50, 60, 144]) if (!(await same(replay, rate))) wrong.push(`${n} at ${rate}`);
    }
    expect(wrong).toEqual([]);
  });
  it('or a fall on the way changes nothing about the tricks you start with again, but your own changes stay', async () => {
    const gifts: LevelData = { ...lane, id: 'gifts', floor: -4, pieces: [{ at: [0, -0.5, -4], size: [10, 1, 20] }, { at: [0, 1, -4], size: [10, 4, 1], zone: true, gives: ['dash'] }, { at: [0, 1, -8], size: [10, 4, 1], zone: true, tags: ['checkpoint'] }] };
    const ids = (): string[] => st.chosen.value.map((c) => c.id), begun = (): string[] => st.game.session!.begun.chosen.map((c) => c.id);
    await enter(gifts); down('KeyW'); await frames(400); up('KeyW'); expect(ids()).toEqual(['base', 'dash']); const replay = st.game.session!.replay(); expect(replay.commands.some((c) => c[1] === 'load')).toBe(true);
    await tap('KeyR'); expect([ids(), begun()]).toEqual([['base'], ['base']]); // after a fall
    expect(await same(replay)).toBe(true); await frames(2); expect([ids(), begun()]).toEqual([['base'], ['base']]); // after a recording
    st.watch(replay); await frames(200); expect(ids()).toEqual(['base', 'dash']); await tap('KeyR'); expect([ids(), begun()]).toEqual([['base'], ['base']]); // stopped on the way
    down('KeyW'); await frames(200); up('KeyW'); st.addBlock('back-hop'); await frames(2); await tap('KeyR'); expect(ids()).toEqual(['base', 'dash', 'back-hop']);
  });
  it('that no longer ends as it did is played with a word about it', async () => {
    await enter(); down('KeyW'); await frames(30); up('KeyW'); const replay = st.game.session!.replay();
    st.watch(replay); expect(st.message.value).toMatch(/^Watching a recording/);
    expect(st.watch({ ...replay, hash: replay.hash + 1 })).toBe(true); expect(st.message.value).toContain(st.CHANGED); expect(st.game.rerun).not.toBeNull();
  });
});

describe('the speed of time', () => {
  it('stays on the screen while it is not the ordinary one, and finds back to it', async () => {
    await enter(); const seen: number[] = [], shown = (): boolean => ui.all((n) => n.attrs.class === 'low')[0]!.textContent.includes('Time ×');
    await frames(10); expect(shown()).toBe(false);
    for (const code of ['BracketLeft', 'BracketLeft', 'BracketLeft', 'BracketLeft', 'BracketRight', 'BracketRight', 'BracketRight', 'BracketRight', 'BracketRight', 'BracketRight', 'BracketLeft', 'BracketLeft']) { await tap(code); await frames(10); seen.push(st.game.session!.speed); expect(shown()).toBe(st.game.session!.speed !== 1); }
    expect(seen).toEqual([0.5, 0.25, 0.1, 0.1, 0.25, 0.5, 1, 2, 4, 4, 2, 1]);
  });
});

describe('the view', () => {
  it('turns at every picture, also when the world ticks more slowly than that', async () => {
    const slow = st.reg.data.blocks.find((b) => b.rate === 20)!; await enter(st.reg.level('playground')!, on('base', slow.id));
    st.game.demo = { next: (_, w): Input => ({ keys: 0, yaw: w.time, pitch: 0 }) }; st.game.demoEnds = 60;
    const seen: number[] = []; for (let i = 0; i < 20; i++) { await frames(1); seen.push(told.yaw); }
    for (let i = 8; i < 20; i++) expect(seen[i]! - seen[i - 1]!).toBeCloseTo(1 / 60, 3);
  });
  /** How far the view turns in half a second while this key is held. */
  const turns = async (code: string): Promise<number> => { const c = st.game.controls!, from = c.yaw; down(code); await frames(30); up(code); return c.yaw - from; };
  it('turns with two keys, evenly, and the recording holds the view as it does with the mouse', async () => {
    await enter(); await frames(5);
    expect(await turns('KeyJ')).toBeCloseTo((70 * Math.PI) / 180, 1); expect(await turns('KeyK')).toBeCloseTo((-70 * Math.PI) / 180, 1);
    down('KeyJ'); down('KeyW'); await frames(30); up('KeyJ'); await frames(30); up('KeyW');
    const s = st.game.session!, replay = s.replay(); expect(s.w.bodies[0]!.yaw).toBeCloseTo(st.game.controls!.yaw, 3); expect([replay.commands, s.spoiled]).toEqual([[], false]);
    expect(s.track.some(([, k, yaw]) => k === 0 && yaw !== 0)).toBe(true); expect(await same(JSON.parse(JSON.stringify(replay)) as Replay)).toBe(true);
  });
  it('turns at the same rate for your eyes when time runs slowly or fast', async () => {
    for (const speed of [0.25, 4]) { await enter(); st.game.session!.speed = speed; await frames(5); expect(Math.abs(await turns('KeyJ') - (70 * Math.PI) / 180), `×${speed}`).toBeLessThan(0.1); }
  });
  it('is not turned by them while you do not play, or when the body has got the key', async () => {
    await enter(); const c = st.game.controls!;
    await tap('Tab'); expect(await turns('KeyJ')).toBe(0); await tap('Enter'); expect(await turns('KeyJ')).toBeGreaterThan(1);
    await enter(); const replay = (down('KeyW'), await frames(60), up('KeyW'), st.game.session!.replay()); expect(await same(replay, 60, () => turns('KeyJ'))).toBe(true);
    await enter(); c.bind('dash', 'KeyJ'); expect(await turns('KeyJ')).toBe(0);
  });
  it('has its keys in the settings, as long as the body has not got them', async () => {
    const named = /J turns the view left, K turns the view right/; await enter(); st.game.controls!.bind('dash', 'KeyR'); await click(get('Settings'));
    expect(side().textContent).toMatch(named); expect(side().textContent).toMatch(/Z turns time back/); expect(side().textContent).not.toMatch(/R starts again/);
  });
});

describe('messages', () => {
  const said = (): string => ui.all((n) => n.attrs.role === 'status')[0]?.textContent ?? '';
  it('can be read in the menu too', async () => { st.warn('This link does not work'); await drawn(); expect(said()).toBe('This link does not work'); });
  it('tell why a replay file cannot be played, and the menu stays', async () => {
    await enter(); const replay = st.game.session!.replay(); st.mode.value = 'home'; await drawn();
    const input = get(/^Watch a replay file/), open = async (text: string): Promise<void> => { input.files = [{ text: () => Promise.resolve(text) }]; send(input, 'change'); await drawn(); await drawn(); };
    await open(JSON.stringify({ ...replay, level: 'gone' })); expect([st.mode.value, said()]).toEqual(['home', 'This version does not have that level']);
    for (const text of ['{}', 'hello', '']) { await open(text); expect([st.mode.value, said()]).toEqual(['home', 'This is not a replay file']); }
    await open(JSON.stringify(replay)); expect(st.game.rerun).not.toBeNull(); expect(st.mode.value).toBe('sandbox');
  });
  it('put the link into the address without opening it when copying is not allowed', async () => {
    await enter(); const session = st.game.session; await tap('Tab'); await click(get('Copy a link to this'));
    await vi.waitFor(() => { expect(history.replaceState).toHaveBeenCalledWith(null, '', expect.stringMatching(/^#s=/)); }); expect(address.hash).toBe(''); expect(st.game.session).toBe(session);
  });
});

describe('a link in the address', () => {
  const DAMAGED = 'This link was changed or cut off on the way, so copy the whole link again.';
  /** Change the address, and wait until the game has said something or the level is open. */
  const open = async (hash: string, until: () => unknown = () => st.message.value !== null): Promise<void> => {
    st.message.value = null; address.hash = hash; win.dispatchEvent(new Event('hashchange')); await vi.waitFor(() => { expect(until()).toBeTruthy(); }); await drawn();
  };
  const linkTo = async (level: LevelData | string, stack: Chosen[], more: object = {}): Promise<string> => `#s=${await (await import('../src/rows/share')).pack({ v: 1, level, body: 'person', stack, ...more })}`;
  beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => undefined); }); afterEach(() => { address.hash = ''; vi.restoreAllMocks(); });
  it('opens the level with the stack and the ghost of the run', async () => {
    await finish(); const link = (await st.shareLink(st.finished.value!.replay)).slice('http://x/'.length); st.mode.value = 'home'; st.finished.value = null; st.ghost.value = null;
    await open(link, () => st.ghost.value); expect([st.mode.value, st.level.value!.id, st.ghost.value!.whose, st.message.value]).toEqual(['speedrun', 'lane', st.SHARED, null]);
  });
  it('that is damaged says so in plain words, and the menu stays', async () => {
    const link = await linkTo('playground', on('base', 'dash')), n = link.length;
    for (const bad of [...[1, 2, 3, 4, 10, 30, 60].map((k) => link.slice(0, n - k)), `${link}.`, `${link}AAAA`, `#s=__${link.slice(5)}`, '#s=hello', '#s=']) { await open(bad); expect([bad, st.message.value, st.mode.value]).toEqual([bad, DAMAGED, 'home']); }
  });
  it('opens without the ghost when only the run in it is damaged', async () => {
    for (const run of ['{"track":', '{}', '{"track":"1,1,0,0","commands":[[0,"fly"]],"hash":1}']) {
      st.mode.value = 'home'; await open(await linkTo('playground', on('base'), { run })); expect([st.mode.value, st.ghost.value, st.message.value]).toEqual(['sandbox', null, 'The run in this link is damaged, so there is no ghost to race until you copy the whole link again.']);
    }
  });
  it('to a run that no longer ends as it did brings its ghost and says so', async () => {
    await finish(); const { track, commands, hash } = st.finished.value!.replay, link = await linkTo(lane, on('base'), { run: JSON.stringify({ track, commands, hash: hash + 1 }) }); st.mode.value = 'home'; st.finished.value = null; st.ghost.value = null;
    await open(link); expect([st.message.value, st.ghost.value!.whose]).toEqual([st.CHANGED, st.SHARED]);
  });
  it('to a run above the limit of half an hour says that, and such a run cannot be shared or saved in the first place', async () => {
    await finish(); const run = { ...st.finished.value!.replay, track: `${(216_001).toString(36)},0,0,0` }, { track, commands, hash } = run;
    await expect(st.shareLink(run)).rejects.toThrow(/too long/); await expect(st.shareLink({ ...run, track: `${(216_000).toString(36)},0,0,0` })).resolves.toMatch(/#s=/);
    st.finished.value = { ...st.finished.value!, replay: run }; await drawn(); await click(get(/^Save the replay|replay file/i)); expect(st.message.value).toMatch(/too long/);
    st.finished.value = null; await open(await linkTo('playground', on('base'), { run: JSON.stringify({ track, commands, hash }) })); expect([st.mode.value, st.ghost.value, st.message.value]).toEqual(['sandbox', null, expect.stringMatching(/too long/)]);
  });
  it('that unpacks to more than five megabytes is called too large, not damaged', async () => { await open(await linkTo('playground', on('base'), { run: 'a'.repeat(5_100_000) })); expect([st.message.value, st.mode.value]).toEqual(['This link is too large', 'home']); });
  it('to a level that cannot be opened leaves everything as it is', async () => {
    await enter(); await frames(10); const s = st.game.session!, bad: LevelData = { ...lane, pieces: [...lane.pieces, { kind: 'gone', at: [0, 0, 0] }] };
    await open(await linkTo(bad, on('base'), { run: JSON.stringify(s.replay()) }));
    expect(st.message.value).toMatch(/^"Lane" cannot be opened/); expect(st.game.session).toBe(s); expect(st.ghost.value).toBeNull();
  });
  it('to a practice room opens it with the stack, and one to a room that is not there does not stop your game', async () => {
    await open(await linkTo('room-back-hop', [...on('base-half-life'), { id: 'back-hop', strength: 0.5 }]), () => st.mode.value === 'lab'); expect([lab.labBlock.value, st.chosen.value.at(-1)]).toEqual(['back-hop', { id: 'back-hop', strength: 0.5 }]);
    await enter(); await frames(10); const s = st.game.session!, { ticks } = s; expect(st.reg.block('base').demo).toBeUndefined();
    for (const id of ['base', 'gone']) { await open(await linkTo(`room-${id}`, on('base', 'dash'))); expect(st.message.value).toBe(`This version has no practice room "${id}"`); expect(st.game.session).toBe(s); expect([s.ticks, st.chosen.value]).toEqual([ticks, on('base')]); }
  });
});

describe('in the menu and in a hidden tab', () => {
  const hide = async (hidden: boolean): Promise<void> => { page.hidden = hidden; page.dispatchEvent(new Event('visibilitychange')); await drawn(); };
  it('it is silent', async () => {
    await frames(1); expect(told.hushed).toBe(true);
    await enter(); await frames(1); expect(told.hushed).toBe(false);
    await hide(true); expect(told.hushed).toBe(true);
    await hide(false); await frames(1); expect(told.hushed).toBe(false);
  });
  it('no search goes on, and everywhere else you see it and can stop it', async () => {
    const sign = (): Item | undefined => find('Stop the search');
    await enter(); await tap('KeyH'); await click(get('Search')); expect(working().length).toBeGreaterThan(0); expect(sign()).toBeUndefined(); // the panel has its own button
    working()[0]!.onmessage!({ data: { type: 'found', runs: 70, list: [[3, { chosen: on('base'), plan: [], steer: 0, result: { held: 5, air: 0, turning: 0 } }]] } });
    await tap('Escape'); expect(sign()).toBeDefined();
    await hide(true); expect(working()).toEqual([]);
    await hide(false); expect(working()[0]!.sent.map((m) => m.type)).toEqual(['start', 'welcome']); expect(working()[0]!.sent[1]!.list).toHaveLength(1); // it goes on with what it had
    await click(sign()!); expect([working(), sign()]).toEqual([[], undefined]); await hide(false); expect(working()).toEqual([]);
    await tap('KeyH'); await click(get(/^Search again/)); st.mode.value = 'home'; await drawn(); expect(working()).toEqual([]);
    await enter(); expect(working()).toEqual([]);
  });
});

describe('the stack panel', () => {
  it('says which trick each control belongs to', async () => {
    await enter(undefined, on('base', 'dash', 'back-hop')); await tap('Tab');
    const names = controls(side()).map(nameOf), dash = st.reg.block('dash').name; expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    for (const n of [`Strength of ${dash}`, `Remove ${dash}`, `Move ${dash} up`]) expect(names).toContain(n);
    expect(get(`Strength of ${dash}`).attrs['aria-valuetext']).toBe('1');
  });
  it('opens although the target of a morph is missing', async () => {
    await enter(undefined, [...on('base'), { id: 'dash', strength: 1, morph: { to: 'my-gone', t: 0.5 } }]); await tap('Tab'); expect(side().textContent).toContain(st.reg.block('dash').name);
  });
  it('lists own blocks that this version cannot use, and deletes them after a second click', async () => {
    const list = st.unread.value; st.unread.value = [{ block: null as never, why: 'a part of it is missing' }, { block: { name: 'My old' } as never, why: '"gone" is not a slider' }];
    await enter(); await tap('KeyB'); await click(get('My blocks')); expect(side().textContent).toMatch(/My old.*"gone" is not a slider/);
    await click(get('Delete My old')); expect(st.unread.value).toHaveLength(2); await click(get('Really delete My old?')); expect(st.unread.value).toHaveLength(1);
    st.unread.value = list;
  });
  it('asks again for each of them, also when all are broken in the same way', async () => {
    const list = st.unread.value; st.unread.value = [1, 2].map(() => ({ block: { name: 'My kick' } as never, why: '"gone" is not a slider' }));
    await enter(); await tap('KeyB'); await click(get('My blocks')); await click(get('Delete My kick')); await click(get('Really delete My kick?'));
    expect(st.unread.value).toHaveLength(1); expect(find('Really delete My kick?')).toBeUndefined(); await click(get('Delete My kick')); await click(get('Really delete My kick?')); expect(st.unread.value).toEqual([]);
    st.unread.value = list;
  });
});

describe('cards', () => {
  it('have a name for every control', async () => {
    await enter(); const bad: string[] = [];
    for (const { id } of st.reg.data.blocks) { st.chosen.value = on('base', id); st.openCard.value = id; await drawn(); bad.push(...controls(side()).filter((n) => !nameOf(n) || (n.localName === 'input' && !n.attrs['aria-label'] && !n.closest('label'))).map((n) => `${id}: ${n.type}`)); }
    expect(bad).toEqual([]);
  }, 300_000);
  it('find everything that a trick needs in its own practice room', async () => {
    const { needsOf } = await import('../src/ui/Card'), needy = st.reg.data.blocks.filter((b) => b.needs && b.demo); expect(needy.length).toBeGreaterThan(30);
    expect(needy.flatMap((b) => { expect(lab.openLab(b.id)).toBe(true); return needsOf(b).filter((n) => !n.there).map((n) => `${b.id}: ${n.id}`); })).toEqual([]);
    st.openCard.value = 'closing-walls'; lab.openLab('closing-walls'); st.openCard.value = 'closing-walls'; await drawn(); expect(find(/^Put down/, side())).toBeUndefined();
    await enter(); st.openCard.value = 'closing-walls'; await drawn(); expect(find(/^Put down/, side())).toBeDefined();
  });
  it('leave out needs that this version does not know', async () => {
    const mine = (id: string, needs: string[]): string => { st.reg.add({ ...st.reg.block('dash'), id, needs, demo: undefined }); return id; };
    await enter(); st.openCard.value = mine('my-one', ['nope', 'dash']); await drawn(); expect(side().textContent).toMatch(/Needs:/); expect(find(/^Turn on: /, side())).toBeDefined();
    st.openCard.value = mine('my-two', ['nope']); await drawn(); expect(side().textContent).toContain(st.reg.block('dash').plain); expect(side().textContent).not.toMatch(/Needs:/);
    st.openCard.value = null; st.reg.remove('my-one'); st.reg.remove('my-two');
  });
  it('say that a piece was put down only when it was', async () => {
    await enter(); st.openCard.value = 'closing-walls'; await drawn(); const s = st.game.session!, relevel = vi.spyOn(s, 'relevel').mockImplementationOnce(() => { throw new Error('No room'); });
    vi.spyOn(console, 'error').mockImplementationOnce(() => undefined);
    await click(get(/^Put down/)); expect(st.message.value).toMatch(/No room/); relevel.mockRestore();
    await click(get(/^Put down/)); expect(st.message.value).toMatch(/is now where you looked/);
  });
  /** A home-made block with these rules, switched on and with its card open. */
  const mine = async (rules: RuleData[], things?: Block['things']): Promise<void> => {
    st.reg.add({ ...st.reg.block('dash'), id: 'my-rules', needs: undefined, demo: undefined, rules, things }); await enter(undefined, on('base', 'my-rules')); st.openCard.value = 'my-rules'; await drawn();
  };
  it('offer moving things to measure against, next to the directions', async () => {
    const { MOVERS } = await import('../src/forms/vocabulary'), names = (n: Item): Record<string, string> => Object.fromEntries(n.all((x) => x.localName === 'option').map((x) => [x.value, x.textContent]));
    const choose = async (value: string): Promise<unknown> => { const n = get('Relative to'); n.value = value; send(n, 'change'); await drawn(); expect(st.message.value).toBeNull(); return st.reg.edited(st.chosen.value[1]!).rules[0]!.relativeTo; };
    await mine([{ form: 'pull', measure: 'flat', limit: 5 }]);
    expect(names(get('Relative to'))).toMatchObject({ ...MOVERS, '': 'the world', facing: 'facing' }); for (const other of ['Push', 'Measure']) expect(names(get(other))).not.toHaveProperty('ground');
    for (const m of Object.keys(MOVERS)) { expect(await choose(m)).toBe(m); expect(find('Relative to: turned by')).toBeUndefined(); } // a thing has a speed of its own, so there is nothing to turn
    expect(await choose('facing')).toBe('facing'); expect(find('Relative to: turned by')).toBeDefined(); expect(await choose('')).toBeUndefined();
    st.openCard.value = null; st.reg.remove('my-rules');
  });
  it('offer exactly the settings that mean something, for every form and for thrown things', async () => {
    const { CARD, FORM_IDS } = await import('../src/forms/vocabulary'), { checkRule } = await import('../src/rows/schema'), { wordsOf } = await import('../src/rows/nearest');
    const values: Record<string, unknown> = { when: 'tick', if: ['standing'], slot: 'jump', refill: 'land', reset: 'land', then: 'x:done', each: 'substep', clock: 'tick', on: 'other' }, rules = FORM_IDS.map((form): RuleData => ({ form, ...(form === 'memory' || form === 'action' ? { name: 'one' } : {}) }));
    await mine(rules, { ball: { rules } }); const parts = side().all((n) => n.attrs.class === 'rule'), wrong: string[] = []; expect(parts).toHaveLength(2 * rules.length + 1);
    for (const thrown of [false, true]) rules.forEach((r, i) => {
      const names = controls(parts[thrown ? rules.length + 1 + i : i]).map(nameOf);
      for (const k of Object.keys(CARD).filter((x) => x !== 'tag' && x !== 'keepIf')) { // these two are only shown, and only where they are set
        const title = k === 'slot' ? 'Moment in the tick' : wordsOf(k).replace(/^./, (c) => c.toUpperCase()), offered = names.includes(title) || names.includes(`${title} value`);
        if (offered !== (checkRule({ ...r, ...(k === 'when' ? { lasts: 1 } : {}), [k]: values[k] ?? 1 }, {}, thrown).length === 0)) wrong.push(`${thrown ? 'thrown ' : ''}${r.form}: ${k}`);
      }
    });
    expect(wrong).toEqual([]); st.openCard.value = null; st.reg.remove('my-rules');
  });
  it('offer a race only against a ghost that moves', async () => {
    const race = async (id: string): Promise<boolean> => { lab.openLab(id); await drawn(); return find('Race the demo') !== undefined; };
    expect([await race('back-hop'), await race('double-volt'), await race('crouch-out-of-bounds-hl')]).toEqual([true, false, false]);
  });
});

describe('the look', () => {
  const css = readFileSync('src/ui/style.css', 'utf8').replace(/\/\*.*?\*\//gs, ''), rule = (name: string): string => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1]!.split(',').some((s) => s.trim() === name)).map((m) => m[2]).join(';');
  const rgb = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), light = (c: number[]): number => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0);
  it('has enough contrast for the clock, the splits and the speed on a light sky', () => {
    // https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
    const root = rule(':root'), color = (name: string): string => new RegExp(`--${name}: ([^;]+)`).exec(root)![1]!, [r, g, b, a] = color('bg').match(/[\d.]+/g)!.map(Number) as [number, number, number, number];
    const back = rgb('#a9c4e6').map((v, i) => v * (1 - a) + [r, g, b][i]! * a);
    for (const box of ['.clock', '.speed']) expect(rule(box)).toMatch(/background: var\(--bg\)/);
    for (const text of ['ink', 'accent', 'warn']) expect((light(rgb(color(text))) + 0.05) / (light(back) + 0.05), text).toBeGreaterThan(4.5);
  });
  it('lets the menu and the dialog take the mouse everywhere, and shows which buttons are off', () => {
    for (const box of ['.home', '.modal']) expect(rule(box)).toMatch(/pointer-events: auto/);
    expect(rule('button:disabled')).toMatch(/opacity/);
  });
});
