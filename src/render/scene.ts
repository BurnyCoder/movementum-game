/**
 * Draws a level with three.js (https://threejs.org/docs/). Everything is generated: no textures or models from any game.
 * Surfaces carry a one-metre grid in world space, which makes speed readable without motion blur.
 */
import * as THREE from 'three';
import type { Program } from '../forms/context';
import { wrapAngle } from '../sim/dmath';
import type { World } from '../sim/types';
import type { LevelData, PieceData } from '../rows/schema';

/** Colour by what a surface does, so that ice, boosters and pads are recognised at a glance. */
const TAG_COLORS: Record<string, number> = {
  ice: 0x9fdcff, booster: 0xff8a1f, water: 0x2a7de1, bouncy: 0xff4fa3, conveyor: 0xd9a320, goal: 0x35d07f, checkpoint: 0x4cc9f0, portal: 0xb26bff, wind: 0xbfe9ff,
  danger: 0xe5383b, gravity: 0x8f7bff, mover: 0xe0b34a, rail: 0xf2e85c, crate: 0xb98350, steep: 0x5b7cfa, wall: 0x59657a, start: 0x35d07f, slow: 0x7f8cff,
};
const colorOf = (d: PieceData): number => { if (d.color) return new THREE.Color(d.color).getHex(); for (const t of d.tags ?? []) if (TAG_COLORS[t]) return TAG_COLORS[t]!; return 0x75839b; };

/** Standard material plus a world-space grid: thin lines each metre, stronger ones each eight. */
function gridMaterial(color: number, zone: boolean): THREE.Material {
  if (zone) return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.05, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vFace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz; vFace = normalize(mat3(modelMatrix) * normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vAt; varying vec3 vFace;
float lines(vec2 p, float w) { vec2 d = fwidth(p) * 1.2 + w; vec2 g = abs(fract(p - 0.5) - 0.5); vec2 a = 1.0 - smoothstep(vec2(0.0), d, g); return max(a.x, a.y) * clamp(1.4 - max(fwidth(p.x), fwidth(p.y)) * 2.0, 0.0, 1.0); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 af = abs(vFace); vec2 at = af.y > 0.6 ? vAt.xz : (af.x > af.z ? vAt.zy : vAt.xy);
float g = max(lines(at, 0.012) * 0.28, lines(at / 8.0, 0.006) * 0.6);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.08, 0.13), g);`);
  };
  return m;
}

/** Take an object out of the picture and free the graphics memory of everything below it. Nobody else does: https://threejs.org/manual/#en/how-to-dispose-of-objects */
function drop(top: THREE.Object3D): void {
  top.removeFromParent();
  top.traverse((o) => {
    o.dispose(); // many copies of one shape keep their places in buffers of their own
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.Sprite)) return;
    const m = o.material as THREE.MeshBasicMaterial;
    o.geometry.dispose(); m.map?.dispose(); m.dispose();
  });
}
/** All thrown things look the same, so they share one shape and one paint, which are never freed. */
const THING = new THREE.SphereGeometry(0.14, 10, 8), GLOW = new THREE.MeshStandardMaterial({ color: 0xff5a36, emissive: 0xff5a36, emissiveIntensity: 0.6 });
const MOST_SPARKS = 600;

export class Scene {
  scene = new THREE.Scene();
  renderer: THREE.WebGLRenderer;
  camera = new THREE.PerspectiveCamera(90, 1, 0.08, 6000);
  private pieces: { group: THREE.Group; index: number }[] = []; private level: LevelData | null = null;
  private sun = new THREE.DirectionalLight(0xfff1dd, 2.4);
  private avatars = new Map<number, THREE.Object3D>();
  private things = new Map<number, THREE.Mesh>();
  private sparks: THREE.Points; private sparkData: { p: THREE.Vector3; v: THREE.Vector3; life: number }[] = [];
  private trail: THREE.Line; private trailPoints: THREE.Vector3[] = [];
  ghosts: THREE.Object3D[] = [];
  private path = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffd23c })); private ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.65, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23c, side: THREE.DoubleSide }));

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.scene.background = new THREE.Color(0xa9c4e6);
    this.scene.fog = new THREE.Fog(0xa9c4e6, 150, 1400);
    this.scene.add(new THREE.HemisphereLight(0xdfeaff, 0x4a4f63, 1.5), this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const s = this.sun.shadow.camera; s.left = s.bottom = -40; s.right = s.top = 40; s.near = 1; s.far = 260;
    this.sun.shadow.normalBias = 0.08; // without it flat ground shades itself in stripes (https://threejs.org/docs/#LightShadow.normalBias)
    this.sparks = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffd27a, size: 0.12, transparent: true }));
    this.sparks.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOST_SPARKS * 3), 3)); // one buffer for all of them, filled again at each picture
    this.sparks.frustumCulled = false;
    this.trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x24ffc2, transparent: true, opacity: 0.8 }));
    this.trail.frustumCulled = false;
    this.path.frustumCulled = false; this.path.visible = this.ring.visible = false;
    this.scene.add(this.sparks, this.trail, this.path, this.ring);
  }

  resize(): void {
    const c = this.renderer.domElement, w = c.clientWidth, h = c.clientHeight;
    if (w === 0 || h === 0) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // it changes with the zoom of the page, or on another screen; twice is sharp enough
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  /** Show a level. When the same one starts again its pieces stay; draw() puts everything that moves in its place. */
  load(P: Program, level: LevelData): void {
    this.trailPoints = [];
    if (level === this.level) { for (const { group } of this.pieces) group.position.set(0, 0, 0); return; }
    this.level = level; this.outline(null); for (const p of this.pieces) drop(p.group); this.pieces = [];
    P.pieces.forEach((piece, i) => {
      const d = level.pieces[i]!, group = new THREE.Group(), material = gridMaterial(colorOf(d), piece.zone.length > 0);
      for (const s of d.hidden ? [] : [...piece.solids, ...piece.zone]) {
        const at: number[] = [], normal: number[] = [];
        s.faces.forEach((f, k) => { const n = s.planes[k]!.n; for (let j = 1; j + 1 < f.length; j++) for (const v of [f[0]!, f[j]!, f[j + 1]!]) { at.push(v.x, v.y, v.z); normal.push(n.x, n.y, n.z); } });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
        const mesh = new THREE.Mesh(g, material);
        mesh.castShadow = piece.zone.length === 0 && at.length < 2e4 && (d.size?.[0] ?? 0) < 300; mesh.receiveShadow = piece.zone.length === 0;
        group.add(mesh);
      }
      if (piece.path) group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(piece.path.map((p) => new THREE.Vector3(p.x, p.y, p.z)), false, 'catmullrom', 0), piece.path.length * 8, 0.08, 6), new THREE.MeshStandardMaterial({ color: 0xf2e85c })));
      if ((d.size?.[0] ?? 0) > 5000) group.add(posts(d.at[1] + (d.size?.[1] ?? 0) / 2));
      if (d.label) { const t = label(d.label); t.position.set(d.at[0], d.at[1] + (d.size?.[1] ?? 1) / 2 + 1.6, d.at[2]); group.add(t); }
      this.scene.add(group);
      this.pieces.push({ group, index: i });
    });
  }

  /** What lies under a point of the picture (-1 to 1 in both directions, 0 0 is the middle). */
  pick(x: number, y: number): { index: number; at: { x: number; y: number; z: number }; far: number } | null {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    let found: { index: number; at: THREE.Vector3; far: number } | null = null;
    for (const p of this.pieces) for (const h of this.ray.intersectObject(p.group, true)) if (!(h.object instanceof THREE.Sprite) && (!found || h.distance < found.far)) found = { index: p.index, at: h.point, far: h.distance };
    return found && { index: found.index, at: { x: found.at.x, y: found.at.y, z: found.at.z }, far: found.far };
  }
  /** Where the line of sight through a point of the picture meets a level plane, for dragging. */
  onPlane(x: number, y: number, height: number): { x: number; z: number } | null {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const t = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3());
    return t && t.distanceTo(this.camera.position) < 2000 ? { x: t.x, z: t.z } : null;
  }
  /** Show a piece somewhere else for a moment, while it is dragged. */
  shift(index: number, by: { x: number; z: number }): void { const g = this.pieces.find((p) => p.index === index)?.group; g?.position.set(by.x, 0, by.z); this.frame?.update(); }
  private ray = new THREE.Raycaster();
  /** Draw a frame around one piece. */
  outline(index: number | null): void {
    if (this.frame) { drop(this.frame); this.frame = null; }
    const g = this.pieces.find((p) => p.index === index)?.group;
    if (g) { this.frame = new THREE.BoxHelper(g, 0xffd45e); this.scene.add(this.frame); }
  }
  private frame: THREE.BoxHelper | null = null;

  /** Move everything to the state of the world; before and after are blended so that motion is smooth at any refresh rate. */
  draw(P: Program, before: World, w: World, blend: number, view: { yaw: number; pitch: number; mode: string; eye: number; look: string; distance: number; tilt: number }): void {
    const mix = (a: number, b: number): number => a + (b - a) * blend;
    for (const { group, index } of this.pieces) {
      const piece = P.pieces[index]!;
      if (piece.mover >= 0) { const a = before.movers[piece.mover]!.offset, b = w.movers[piece.mover]!.offset; group.position.set(mix(a.x, b.x), mix(a.y, b.y), mix(a.z, b.z)); }
      if (piece.loose >= 0) { const b = w.bodies.find((q) => q.id === piece.loose)!, a = before.bodies.find((q) => q.id === piece.loose) ?? b; group.position.set(mix(a.p.x, b.p.x), mix(a.p.y, b.p.y), mix(a.p.z, b.p.z)); }
    }
    const b = w.bodies[0]!, a0 = before.bodies[0]!, far = Math.hypot(b.p.x - a0.p.x, b.p.y - a0.p.y, b.p.z - a0.p.z), jump = far > 3 + Math.hypot(b.v.x, b.v.y, b.v.z) * P.dt * 4;
    const a = jump ? b : a0, x = mix(a.p.x, b.p.x), y = mix(a.p.y, b.p.y), z = mix(a.p.z, b.p.z), h = mix(a.height, b.height);
    let me = this.avatars.get(0);
    if (!me || me.userData.look !== view.look) { if (me) drop(me); me = avatar(view.look); me.userData.look = view.look; this.avatars.set(0, me); this.scene.add(me); }
    me.visible = view.mode !== 'first person';
    me.position.set(x, y, z); me.scale.set(b.half / 0.4, h / 1.8, b.half / 0.4);
    me.rotation.set(0, 0, 0); me.rotation.order = 'YXZ'; me.rotation.y = a.face + wrapAngle(b.face - a.face) * blend;
    if (view.look === 'plane') { me.rotation.x = mix(a.pitch, b.pitch); me.rotation.z = Math.max(-1, Math.min(1, -b.yaw + b.yawBefore)) * 20; }
    else if (b.standing && view.look !== 'person') { const n = new THREE.Vector3(b.floorN.x, b.floorN.y, b.floorN.z); me.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)); }
    me.rotateX(b.tilt);
    const eye = new THREE.Vector3(x, y + h * view.eye, z), dir = new THREE.Vector3(-Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), -Math.cos(view.yaw) * Math.cos(view.pitch));
    if (view.mode === 'first person') { this.camera.position.copy(eye); this.camera.rotation.set(view.pitch, view.yaw, view.tilt, 'YXZ'); }
    else if (view.mode === 'side') { this.camera.position.set(x, y + h / 2 + view.distance * 0.12, z + view.distance * 1.6); this.camera.lookAt(x, y + h / 2, z); }
    else { this.camera.position.copy(eye).addScaledVector(dir, -view.distance).add(new THREE.Vector3(0, view.distance * 0.18, 0)); this.camera.lookAt(eye.addScaledVector(dir, 4)); }
    this.sun.position.set(x + 45, y + 110, z + 30); this.sun.target.position.set(x, y, z);
    this.drawThings(w, before, blend); this.drawSparks(w); this.drawTrail(b.p.x, b.p.y + h / 2, b.p.z, view.mode !== 'first person');
    this.renderer.render(this.scene, this.camera);
  }

  private drawThings(w: World, before: World, blend: number): void {
    const seen = new Set<number>();
    for (const q of w.projectiles) {
      seen.add(q.id);
      let m = this.things.get(q.id);
      if (!m) { m = new THREE.Mesh(THING, GLOW); this.things.set(q.id, m); this.scene.add(m); }
      const a = before.projectiles.find((o) => o.id === q.id)?.p ?? q.p;
      m.position.set(a.x + (q.p.x - a.x) * blend, a.y + (q.p.y - a.y) * blend, a.z + (q.p.z - a.z) * blend);
    }
    for (const [id, m] of this.things) if (!seen.has(id)) { this.scene.remove(m); this.things.delete(id); }
  }
  /** Short-lived points for blasts, hits and fast landings. */
  burst(p: { x: number; y: number; z: number }, count: number, speed: number): void {
    for (let i = 0; i < count && this.sparkData.length < MOST_SPARKS; i++) this.sparkData.push({ p: new THREE.Vector3(p.x, p.y, p.z), v: new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(speed), life: 0.5 + Math.random() * 0.4 });
  }
  private last = performance.now();
  private drawSparks(w: World): void {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    void w;
    this.sparkData = this.sparkData.filter((s) => (s.life -= dt) > 0);
    this.sparks.visible = this.sparkData.length > 0;
    if (!this.sparks.visible) return;
    const at = this.sparks.geometry.getAttribute('position');
    this.sparkData.forEach((s, i) => { s.v.y -= 12 * dt; s.p.addScaledVector(s.v, dt); at.setXYZ(i, s.p.x, s.p.y, s.p.z); });
    at.needsUpdate = true; this.sparks.geometry.setDrawRange(0, this.sparkData.length);
  }
  private drawTrail(x: number, y: number, z: number, show: boolean): void {
    this.trailPoints.push(new THREE.Vector3(x, y, z)); if (this.trailPoints.length > 240) this.trailPoints.shift();
    this.trail.visible = show;
    if (show) { this.trail.geometry.dispose(); this.trail.geometry = new THREE.BufferGeometry().setFromPoints(this.trailPoints); }
  }
  /** A line to where you will be, with a ring where you land. */
  setPath(path: { places: { x: number; y: number; z: number }[]; lands: boolean } | null): void {
    this.path.visible = path !== null && path.places.length > 1; this.ring.visible = this.path.visible && path!.lands;
    if (!this.path.visible) return;
    this.path.geometry.dispose(); this.path.geometry = new THREE.BufferGeometry().setFromPoints(path!.places.map((p) => new THREE.Vector3(p.x, p.y + 0.05, p.z)));
    const end = path!.places[path!.places.length - 1]!; this.ring.position.set(end.x, end.y + 0.04, end.z);
  }
  /** A see-through runner that shows a recorded run. */
  setGhost(i: number, at: { x: number; y: number; z: number } | null, look = 'person', color = 0x24ffc2): void {
    let g = this.ghosts[i];
    if (!g || g.userData.look !== look) {
      if (g) drop(g);
      g = avatar(look); g.userData.look = look; this.ghosts[i] = g; this.scene.add(g);
      g.traverse((o) => { if (o instanceof THREE.Mesh) o.material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false }); });
    }
    if (at) { // a recording holds places only: the ghost looks where it goes, and is as big as you
      const dx = at.x - g.position.x, dz = at.z - g.position.z, me = this.avatars.get(0);
      if (dx * dx + dz * dz > 1e-6) g.rotation.y = Math.atan2(-dx, -dz);
      g.position.set(at.x, at.y, at.z); if (me) g.scale.copy(me.scale);
    }
    g.visible = at !== null && g.position.distanceTo(this.camera.position) > 2.5; // from inside, a ghost would only cover the view
  }
}

/** Simple bodies built from basic shapes, 1.8 m tall and 0.8 m wide before scaling. */
function avatar(look: string): THREE.Object3D {
  const g = new THREE.Group(), paint = new THREE.MeshStandardMaterial({ color: 0x24c2a0, roughness: 0.45 }), dark = new THREE.MeshStandardMaterial({ color: 0x20283a, roughness: 0.6 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m = paint): void => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
  if (look === 'car' || look === 'kart') { box(0.8, 0.7, 1.7, 0, 0.75, 0); box(0.62, 0.55, 0.8, 0, 1.35, 0.12, dark); for (const [x, z] of [[-0.42, 0.55], [0.42, 0.55], [-0.42, -0.55], [0.42, -0.55]] as const) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 16), dark); w.rotation.z = Math.PI / 2; w.scale.y = 0.8; w.position.set(x, 0.34, z); g.add(w); } }
  else if (look === 'plane' || look === 'glider') { box(0.25, 0.3, 1.9, 0, 0.9, 0); box(2.8, 0.06, 0.5, 0, 0.95, -0.1); box(0.9, 0.05, 0.3, 0, 1, 0.85); box(0.05, 0.5, 0.3, 0, 1.2, 0.85); }
  else if (look === 'ball') { const o = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 16), paint); o.position.y = 0.9; o.scale.set(0.45, 1, 0.45); o.castShadow = true; g.add(o); }
  else { const o = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 1.05, 6, 16), paint); o.position.y = 0.87; o.castShadow = true; g.add(o); box(0.5, 0.2, 0.18, 0, 1.45, -0.28, dark); }
  return g;
}

/** Rows of posts, 16 m apart, so that speed can be seen in an empty practice room. They cannot be touched. */
function posts(floor: number): THREE.Object3D {
  const n = 400, m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 1, 0.4), new THREE.MeshStandardMaterial({ color: 0xffffff }), n * 2), at = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n * 2; i++) {
    const k = Math.floor(i / 2) - n / 2, tall = k % 8 === 0 ? 7 : 2.2;
    m.setMatrixAt(i, at.makeScale(1, tall, 1).setPosition(i % 2 ? 14 : -14, floor + tall / 2, k * 16)); m.setColorAt(i, c.set(k % 8 === 0 ? 0xff8a1f : 0xe8edf7));
  }
  m.frustumCulled = false;
  return m;
}

/** Floating text for signs in levels. */
function label(textValue: string): THREE.Sprite {
  const c = document.createElement('canvas'), k = c.getContext('2d')!, lines = textValue.split('\n');
  c.width = 1024; c.height = 90 * lines.length + 40;
  k.fillStyle = 'rgba(12,18,32,0.78)'; k.beginPath(); k.roundRect(0, 0, c.width, c.height, 28); k.fill();
  k.fillStyle = '#ffffff'; k.font = '600 60px system-ui, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  lines.forEach((t, i) => k.fillText(t, 512, 20 + 90 * (i + 0.5), 980));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
  s.scale.set(7, (7 * c.height) / c.width, 1);
  return s;
}
