/** The picture and the sound without a graphics card or a loudspeaker: what is kept, what is freed, and when it is silent. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { loadAll } from '../tools/data';
import { Session } from '../src/game/session';
import { Scene } from '../src/render/scene';
import { Sound } from '../src/render/sound';
import { copyWorld } from '../src/sim/snapshot';
import { vec } from '../src/sim/vec';
import type { Projectile, World } from '../src/sim/types';

vi.mock('three', async (load) => ({ ...await load<typeof THREE>(), WebGLRenderer: class { shadowMap = {}; ratio = 0; domElement = { clientWidth: 1300, clientHeight: 800 }; setPixelRatio(x: number): void { this.ratio = x; } setSize(): void { /* no screen */ } render(): void { /* nothing is drawn */ } } }));

const reg = loadAll(), VIEW = { yaw: 0, pitch: 0, mode: 'third person', eye: 0.9, look: 'person', distance: 6, tilt: 0 };
const enter = (id: string): Session => new Session(reg, { level: reg.level(id)!, chosen: [{ id: 'base', strength: 1 }], body: 'person' });
const show = (c: Scene, s: Session, more: Partial<typeof VIEW> = {}, before = s.w, blend = 1): void => c.draw(s.P, before, s.w, blend, { ...VIEW, ...more });
/** Everything below the scene that takes graphics memory. */
function memory(c: Scene): Set<THREE.EventDispatcher<{ dispose: object }>> {
  const all = new Set<THREE.EventDispatcher<{ dispose: object }>>();
  c.scene.traverse((o) => {
    if (o instanceof THREE.InstancedMesh) all.add(o);
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.Sprite || o instanceof THREE.Points)) return;
    const m = o.material as THREE.MeshBasicMaterial;
    for (const x of [o.geometry, m, m.map]) if (x) all.add(x as THREE.EventDispatcher<{ dispose: object }>);
  });
  return all;
}
/** How many of these were not freed although the scene no longer has them. */
function lost(c: Scene, change: () => void): number {
  const old = memory(c), freed = new Set<unknown>();
  for (const x of old) x.addEventListener('dispose', () => freed.add(x));
  change();
  const now = memory(c);
  return [...old].filter((x) => !now.has(x) && !freed.has(x)).length;
}

beforeEach(() => {
  const pen = new Proxy({}, { get: () => () => undefined, set: () => true });
  vi.stubGlobal('window', { devicePixelRatio: 1 }); vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen }) });
});
afterEach(() => { vi.unstubAllGlobals(); });
const scene = (): Scene => new Scene({} as HTMLCanvasElement);

describe('graphics memory', () => {
  it('is freed when a level, a body or a ghost is replaced', () => {
    const c = scene(), a = enter('playground'), b = enter('course-hop');
    c.load(a.P, a.level); show(c, a); c.setGhost(0, null); c.outline(0);
    expect([...memory(c)].filter((x) => x instanceof THREE.Texture).length).toBeGreaterThan(10); // the signs
    expect(lost(c, () => { c.load(b.P, b.level); show(c, b); })).toBe(0);
    expect(lost(c, () => { show(c, b, { look: 'car' }); })).toBe(0);
    expect(lost(c, () => { c.setGhost(0, null, 'car'); })).toBe(0);
  });
  it('is freed with the many posts of a practice room', () => {
    const c = scene(), wide = new Session(reg, { level: { id: 'wide', name: 'Wide', spawn: { at: [0, 0.01, 0] }, pieces: [{ at: [0, -5, 0], size: [20000, 10, 20000] }] }, chosen: [{ id: 'base', strength: 1 }], body: 'person' }), next = enter('course-hop');
    c.load(wide.P, wide.level); show(c, wide); expect([...memory(c)].filter((x) => x instanceof THREE.InstancedMesh)).toHaveLength(1);
    expect(lost(c, () => { c.load(next.P, next.level); show(c, next); })).toBe(0);
  });
  it('stays as it is when the same level starts again', () => {
    const c = scene(), s = enter('playground');
    const eyes = { mode: 'first person' }; // from outside, the trail is drawn anew at each picture
    c.load(s.P, s.level); show(c, s, eyes); const old = [...memory(c)];
    c.shift(0, { x: 0.04, z: 0 }); s.start(); c.load(s.P, s.level); show(c, s, eyes);
    expect(old.filter((x) => !memory(c).has(x)).length).toBe(0);
    expect(c.scene.children.filter((o) => o instanceof THREE.Group && o.position.x === 0.04)).toEqual([]); // and a piece that was dragged is back
  });
  it('is shared by all thrown things', () => {
    const c = scene(), s = enter('course-hop'); c.load(s.P, s.level); show(c, s);
    const empty = memory(c).size, objects = c.scene.children.length;
    s.w.projectiles = Array.from({ length: 50 }, (_, i) => ({ id: 100 + i, p: vec(i, 1, 0) }) as Projectile); show(c, s);
    expect(c.scene.children.length).toBe(objects + 50); expect(memory(c).size).toBe(empty + 2);
    s.w.projectiles = []; show(c, s); expect(c.scene.children.length).toBe(objects);
  });
  it('gets no new buffer for sparks', () => {
    const c = scene(), s = enter('course-hop'); c.load(s.P, s.level); show(c, s);
    const sparks = c.scene.children.find((o) => o instanceof THREE.Points)!, buffer = sparks.geometry.getAttribute('position');
    show(c, s); expect(sparks.visible).toBe(false);
    c.burst({ x: 3, y: 2, z: 1 }, 12, 0); show(c, s);
    expect(sparks.visible).toBe(true); expect(sparks.geometry.drawRange.count).toBe(12);
    expect(sparks.geometry.getAttribute('position')).toBe(buffer); expect([buffer.getX(11), buffer.getZ(11)]).toEqual([3, 1]);
  });
});

describe('the picture', () => {
  const framed = (c: Scene): boolean => c.scene.children.some((o) => o instanceof THREE.BoxHelper);
  it('keeps the frame of the map editor on a restart, but not in the next level', () => {
    const c = scene(), s = enter('playground'), next = enter('playground');
    c.load(s.P, s.level); c.outline(0); s.start(); c.load(s.P, s.level); expect(framed(c)).toBe(true);
    c.load(next.P, next.level); expect(framed(c)).toBe(false);
  });
  it('turns the body between two ticks, the short way round', () => {
    const c = scene(), s = enter('course-hop'), before: World = copyWorld(s.w); c.load(s.P, s.level);
    before.bodies[0]!.face = 3; s.w.bodies[0]!.face = -3; show(c, s, { look: 'ball' }, before, 0.5);
    const me = c.scene.children.find((o) => o.userData.look === 'ball')!;
    expect(Math.abs(Math.cos(me.rotation.y) + 1)).toBeLessThan(1e-9); // straight back, and not straight ahead
  });
});

describe('sound', () => {
  const made: { state: string }[] = [];
  /** Just enough of Web Audio: every node takes every call, and the context knows whether it runs. */
  class Fake {
    state = 'running'; currentTime = 0; sampleRate = 8; destination = {};
    constructor() { made.push(this); }
    private node(): unknown { const n: Record<string, unknown> = { gain: { value: 1, setTargetAtTime() { /* */ } }, frequency: { setTargetAtTime() { /* */ } }, Q: {}, start() { /* */ }, connect: (x: unknown) => x }; return n; }
    createBuffer(): unknown { return { getChannelData: () => new Float32Array(16) }; }
    createBufferSource(): unknown { return this.node(); } createGain(): unknown { return this.node(); } createBiquadFilter(): unknown { return this.node(); }
    async suspend(): Promise<void> { this.state = 'suspended'; } async resume(): Promise<void> { this.state = 'running'; }
  }
  beforeEach(() => { made.length = 0; vi.stubGlobal('AudioContext', Fake); });
  it('stops in the menu and in a hidden tab, and goes on afterwards', () => {
    const s = new Sound(); s.wake(); expect(made[0]!.state).toBe('running');
    s.hush(true); expect(made[0]!.state).toBe('suspended');
    s.wake(); expect(made[0]!.state).toBe('suspended'); // a click in the menu
    s.hush(false); expect(made[0]!.state).toBe('running');
  });
  it('stays silent when the first click is in the menu', () => {
    const s = new Sound(); s.hush(true); s.wake(); expect(made.map((c) => c.state)).toEqual(['suspended']);
    s.hush(false); expect(made.map((c) => c.state)).toEqual(['running']);
  });
});

describe('the picture', () => {
  it('stays sharp when the zoom of the page or the screen changes', () => {
    const c = new Scene({} as HTMLCanvasElement), ratio = (): number => (c.renderer as unknown as { ratio: number }).ratio;
    for (const [screen, used] of [[1, 1], [1.5, 1.5], [3, 2]] as const) { vi.stubGlobal('window', { ...window, devicePixelRatio: screen }); c.resize(); expect(ratio()).toBe(used); }
  });
});
