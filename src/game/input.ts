/** Keyboard, mouse and gamepad become one Input per tick. Key bindings can be changed and are kept in the browser. */
import { keyBit } from '../forms/readings';
import { KEYS, type Key } from '../forms/vocabulary';
import type { Input } from '../sim/types';
import { read, write } from './storage';

/** Ctrl is no default for crouching: together with W it closes the browser tab, and a page cannot prevent that. */
export const DEFAULT_KEYS: Record<Key, string[]> = {
  forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['Space'], crouch: ['KeyC', 'KeyX'],
  sprint: ['ShiftLeft'], dash: ['KeyE'], fire: ['Mouse0'], alt: ['Mouse2'], use: ['KeyF'], swap: ['KeyQ'], load: ['KeyL'], pause: ['KeyO'],
};
/** Keys of the interface, and what each of them does. One that you give to the body stops doing this. */
export const COMMANDS: Record<string, string> = {
  Tab: 'opens your stack', KeyB: 'opens the list of all tricks', KeyG: 'opens the graphs', KeyH: 'opens the glitch finder', KeyN: 'opens the map editor', KeyR: 'starts again', KeyZ: 'turns time back', KeyP: 'pauses',
  BracketLeft: 'slows time down', BracketRight: 'speeds time up', Minus: 'turns the slider down', Equal: 'turns the slider up', Digit1: 'saves your place', Digit2: 'brings you back to the saved place', KeyJ: 'turns the view left', KeyK: 'turns the view right', Enter: 'lets you play on',
};
/** What stands on a key, where the browser calls it something else. */
const NAMES: Record<string, string> = { Mouse0: 'left mouse', Mouse1: 'middle mouse', Mouse2: 'right mouse', ShiftLeft: 'Shift', BracketLeft: '[', BracketRight: ']', Minus: '−', Equal: '=', Semicolon: ';', Quote: "'", Backquote: '`', Backslash: '\\', Comma: ',', Period: '.', Slash: '/' };
/** For the small boxes on the screen. */
const SIGNS: Record<string, string> = { Mouse0: '●', Mouse1: '◍', Mouse2: '◉', ShiftLeft: '⇧', ShiftRight: '⇧', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: '␣', Tab: '⇥', Enter: '⏎' };
export const keyName = (code: string): string => NAMES[code] ?? code.replace(/^(Key|Digit)/, '').replace(/([a-z])([A-Z\d])/g, '$1 $2');
export const keySign = (code: string): string => SIGNS[code] ?? keyName(code).slice(0, 3);

const CLICKS = /^(Space|Enter|NumpadEnter)$/, ALL = /./;
/** The keys that a control of the page needs itself while it has the focus. Everything else still goes to the game. */
const NEEDS: Record<string, RegExp> = { button: CLICKS, a: CLICKS, summary: CLICKS, checkbox: CLICKS, color: CLICKS, file: CLICKS, range: /^(Arrow|Home$|End$|Page)/, select: ALL, text: ALL, search: ALL };
/** Tab moves on from everything that has the focus. */
const needs = (at: HTMLElement, code: string): boolean => (code === 'Tab' ? at !== document.body : (NEEDS[at.localName === 'input' ? (at as HTMLInputElement).type : at.localName]?.test(code) ?? false));

const STORE = 'movementum-keys';
/**
 * The stored keys. Whatever is damaged or missing there is replaced by the original. An earlier version could also store Escape, which belongs to
 * the interface, or one key for two things. The first one keeps such a key, and the other gets its original, or any original key that is free.
 */
function storedKeys(): Record<Key, string[]> {
  const kept = read<Record<string, unknown>>(STORE, {}), keys = { ...DEFAULT_KEYS }, taken = new Set<unknown>(['Escape']);
  /** Give something those of the listed keys that are still free, at most so many. Were there any? */
  const give = (k: Key, list: unknown, most?: number): boolean => {
    keys[k] = (Array.isArray(list) ? list as unknown[] : []).filter((c): c is string => typeof c === 'string' && !taken.has(c)).slice(0, most);
    for (const c of keys[k]) taken.add(c);
    return keys[k].length > 0;
  };
  for (const k of KEYS.filter((x) => !give(x, kept[x]))) if (!give(k, DEFAULT_KEYS[k])) give(k, Object.values(DEFAULT_KEYS).flat(), 1);
  return keys;
}

/** Gamepad buttons in the standard layout: https://www.w3.org/TR/gamepad/#remapping */
const PAD: Partial<Record<Key, number[]>> = { jump: [0], crouch: [1], use: [2], dash: [3], swap: [4], sprint: [5, 10], alt: [6], fire: [7] };

/** Radians per second that the two keys for it turn the view: 140 degrees, as in https://github.com/id-Software/Quake-III-Arena/blob/master/code/client/cl_main.c (cl_yawspeed). */
const TURN = (140 * Math.PI) / 180;

export class Controls {
  bindings = storedKeys();
  sensitivity = 1; invert = false;
  yaw = 0; pitch = 0; locked = false; /** Has the browser ever handed over the mouse? */ private worked = false; private first = false;
  /** Used where the browser refuses to capture the mouse (embedded pages): moving looks, and the edge of the picture keeps turning. */
  free = false; private edge = 0;
  private down = new Set<string>(); private tapped = new Set<string>();
  /** Called for keys that belong to the interface rather than to the body. Answers whether the key did something. */
  onCommand: (code: string) => boolean = () => false;
  /** Set while the settings wait for a new key. The next one goes there and nowhere else; Escape gives null. */
  waiting: ((code: string | null) => void) | null = null;

  constructor(private canvas: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if (this.waiting) {
        e.preventDefault();
        if (!e.repeat) { const give = this.waiting; this.waiting = null; give(e.code === 'Escape' ? null : e.code); }
        return;
      }
      if (e.code === 'Escape') this.release();
      else if (!this.active && needs(e.target as HTMLElement, e.code)) return;
      const mine = this.holder(e.code) !== undefined;
      if (mine && this.active) e.preventDefault();
      if (e.repeat) return;
      this.press(e.code);
      if (!mine && this.onCommand(e.code) && /^(Tab|Enter)$/.test(e.code)) e.preventDefault(); // or the browser would also move the focus or press a button
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
    window.addEventListener('mousedown', (e) => { if (this.active && (this.locked || e.target === this.canvas)) this.press(`Mouse${e.button}`); });
    window.addEventListener('mouseup', (e) => this.down.delete(`Mouse${e.button}`));
    window.addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas; this.first = this.locked;
      if (this.locked) { this.worked = true; (document.activeElement as HTMLElement | null)?.blur(); } else this.down.clear(); // while you play, no button may answer to a key
    });
    document.addEventListener('mousemove', (e) => {
      // The first motion after the pointer is caught can hold the way from where the pointer was before, which would turn the view by a jump.
      if (this.active && !this.first) this.look(e.movementX, e.movementY);
      this.first = false;
      const x = e.clientX / window.innerWidth;
      this.edge = !this.free ? 0 : x > 0.94 ? 1 : x < 0.06 ? -1 : 0;
    });
  }
  private press(code: string): void { this.down.add(code); this.tapped.add(code); }
  /** What the body does with this key, if anything. */
  holder(code: string): Key | undefined { return KEYS.find((k) => this.bindings[k].includes(code)); }
  /** Is this key of the interface held down? */
  holds(code: string): boolean { return this.down.has(code) && this.holder(code) === undefined; }
  /** Drop short presses that nobody has read. They were made in the menu or while the world stood still. */
  forget(): void { this.tapped.clear(); }
  look(dx: number, dy: number): void {
    const k = 0.0022 * this.sensitivity;
    this.yaw -= dx * k; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - dy * k * (this.invert ? -1 : 1)));
  }
  /** Is the player steering the body now, rather than the interface? */
  get active(): boolean { return this.locked || this.free; }
  /** Browsers refuse for about a second after Escape; that passes. If it never worked, as in some embedded pages, the free view steps in. */
  lock(): void {
    if (!this.canvas.requestPointerLock) { this.free = true; return; } // phones, for example
    void (this.canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.((e: DOMException) => { if (!this.worked || (e.name !== 'NotAllowedError' && e.name !== 'SecurityError')) this.free = true; });
  }
  release(): void { this.free = false; this.edge = 0; this.down.clear(); if (this.locked) document.exitPointerLock(); }
  /** Give the body another key for something. If the key already does something else, that one gets the old key. False when the browser did not store it. */
  bind(k: Key, code: string): boolean {
    const old = this.bindings[k], other = this.holder(code), swapped = other && other !== k ? { [other]: this.bindings[other].flatMap((c) => (c === code ? old : [c])) } : {};
    this.bindings = { ...this.bindings, ...swapped, [k]: [code] };
    return write(STORE, this.bindings);
  }
  /** Back to the original keys. */
  unbind(): boolean { this.bindings = DEFAULT_KEYS; return write(STORE, {}); }

  /** Read all devices. A press shorter than a tick is still seen once. "pace" is how much faster the world runs than your clock. */
  read(dt: number, pace = 1): Input {
    let keys = 0;
    if (this.edge) this.look(this.edge * 700 * dt, 0);
    if (this.active) this.yaw += (Number(this.holds('KeyJ')) - Number(this.holds('KeyK'))) * TURN * (dt / pace); // like the mouse, only while you play, and just as fast in slow motion
    for (const [k, codes] of Object.entries(this.bindings) as [Key, string[]][]) if (codes.some((c) => this.down.has(c) || this.tapped.has(c))) keys |= keyBit(k);
    this.tapped.clear();
    const pad = navigator.getGamepads?.().find((g) => g?.mapping === 'standard');
    if (pad) {
      const [x = 0, y = 0, rx = 0, ry = 0] = pad.axes, dead = (v: number): number => (Math.abs(v) < 0.18 ? 0 : v);
      if (x > 0.4) keys |= keyBit('right'); if (x < -0.4) keys |= keyBit('left'); if (y > 0.4) keys |= keyBit('back'); if (y < -0.4) keys |= keyBit('forward');
      for (const [k, list] of Object.entries(PAD) as [Key, number[]][]) if (list.some((i) => pad.buttons[i]?.pressed)) keys |= keyBit(k);
      this.look(dead(rx) * 1500 * dt, dead(ry) * 1100 * dt);
    }
    return { keys, yaw: this.yaw, pitch: this.pitch };
  }
}
