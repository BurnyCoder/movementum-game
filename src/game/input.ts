/** Keyboard, mouse and gamepad become one Input per tick. Key bindings can be changed and are kept in the browser. */
import { keyBit } from '../forms/readings';
import type { Key } from '../forms/vocabulary';
import type { Input } from '../sim/types';

/** Ctrl is no default for crouching: together with W it closes the browser tab, and a page cannot prevent that. */
export const DEFAULT_KEYS: Record<Key, string[]> = {
  forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['Space'], crouch: ['KeyC', 'KeyX'],
  sprint: ['ShiftLeft'], dash: ['KeyE'], fire: ['Mouse0'], alt: ['Mouse2'], use: ['KeyF'], swap: ['KeyQ'], load: ['KeyL'], pause: ['KeyO'],
};
/** Gamepad buttons in the standard layout: https://www.w3.org/TR/gamepad/#remapping */
const PAD: Partial<Record<Key, number[]>> = { jump: [0], crouch: [1], use: [2], dash: [3], swap: [4], sprint: [5, 10], alt: [6], fire: [7] };

export class Controls {
  bindings: Record<Key, string[]>;
  sensitivity = 1; invert = false;
  yaw = 0; pitch = 0; locked = false; /** Has the browser ever handed over the mouse? */ private worked = false; private first = false;
  /** Used where the browser refuses to capture the mouse (embedded pages): moving looks, and the edge of the picture keeps turning. */
  free = false; private edge = 0;
  private down = new Set<string>(); private tapped = new Set<string>();
  /** Called for keys that belong to the interface rather than to the body. */
  onCommand: (code: string) => void = () => undefined;

  constructor(private canvas: HTMLElement) {
    const saved = JSON.parse(localStorage.getItem('movementum-keys') ?? 'null') as Record<Key, string[]> | null;
    this.bindings = { ...DEFAULT_KEYS, ...saved };
    window.addEventListener('keydown', (e) => {
      const typing = (e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]');
      if (typing) return;
      if (this.isBound(e.code) && this.active) e.preventDefault();
      if (!e.repeat) { this.press(e.code); this.onCommand(e.code); }
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape') this.release(); });
    window.addEventListener('mousedown', (e) => { if (this.active && (this.locked || e.target === this.canvas)) this.press(`Mouse${e.button}`); });
    window.addEventListener('mouseup', (e) => this.down.delete(`Mouse${e.button}`));
    window.addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === this.canvas; this.first = this.locked; if (this.locked) this.worked = true; else this.down.clear(); });
    document.addEventListener('mousemove', (e) => {
      // The first motion after the pointer is caught can hold the way from where the pointer was before, which would turn the view by a jump.
      if (this.active && !this.first) this.look(e.movementX, e.movementY);
      this.first = false;
      const x = e.clientX / window.innerWidth;
      this.edge = !this.free ? 0 : x > 0.94 ? 1 : x < 0.06 ? -1 : 0;
    });
  }
  private press(code: string): void { this.down.add(code); this.tapped.add(code); }
  private isBound(code: string): boolean { return Object.values(this.bindings).some((l) => l.includes(code)); }
  look(dx: number, dy: number): void {
    const k = 0.0022 * this.sensitivity;
    this.yaw -= dx * k; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - dy * k * (this.invert ? -1 : 1)));
  }
  /** Is the player steering the body now, rather than the interface? */
  get active(): boolean { return this.locked || this.free; }
  /** Browsers refuse for about a second after Escape; that passes. If it never worked, as in some embedded pages, the free view steps in. */
  lock(): void { void (this.canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.((e: DOMException) => { if (!this.worked || (e.name !== 'NotAllowedError' && e.name !== 'SecurityError')) this.free = true; }); }
  release(): void { this.free = false; this.edge = 0; this.down.clear(); if (this.locked) document.exitPointerLock(); }
  bind(k: Key, code: string): void { this.bindings = { ...this.bindings, [k]: [code] }; localStorage.setItem('movementum-keys', JSON.stringify(this.bindings)); }

  /** Read all devices. A press shorter than a tick is still seen once. */
  read(dt: number): Input {
    let keys = 0;
    if (this.edge) this.look(this.edge * 700 * dt, 0);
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
