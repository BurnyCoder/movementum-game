/** The map editor: pick a part, put it where you point, then change its size, place, angle and motion while the world is on hold. */
import { useState } from 'preact/hooks';
import { body, chosen, editLevel, game, level, mode, panel, picked, play, reg, say } from './store';
import { change, copyMap, duplicate, emptyMap, forgetMap, isOwnMap, keepMap, move, partsOf, place, remove, sizeOf, type Part } from '../modes/editor';
import { mad, vec, UP, type Vec } from '../sim/vec';
import { forwardOf } from '../forms/readings';
import type { LevelData, PieceData } from '../rows/schema';
import { Side, copyLink } from './Panels';
import { Drag } from './Card';

const num = (v: number, digits = 2): string => String(Number(v.toFixed(digits)));
/** Large and small sizes on one slider: it moves in equal factors. */
const LO = Math.log(0.1), HI = Math.log(400);

/** Put a part where the middle of the picture points, or ten metres ahead if there is nothing. */
function put(part: Part): void {
  const b = game.session!.w.bodies[0]!, c = game.controls!, hit = game.scene?.pick(0, 0), at = hit && hit.far < 120 ? hit.at : mad(mad(b.p, UP, 1), forwardOf(c.yaw), 10);
  picked.value = level.value!.pieces.length; editLevel(place(level.value!, part, at, c.yaw, reg.kinds));
}
const nameOf = (p: PieceData): string => reg.kinds.get(p.kind ?? '')?.name ?? (p.label ? `Sign "${p.label.slice(0, 18)}"` : (p.shape ?? 'Block').replace(/^./, (x) => x.toUpperCase()));

function Selected({ l, i }: { l: LevelData; i: number }) {
  const [step, setStep] = useState(1), p = l.pieces[i]!, size = sizeOf(p, reg.kinds), set = (part: Partial<PieceData>): void => editLevel(change(l, i, part));
  const go = (x: number, y: number, z: number): void => editLevel(move(l, i, vec(x * step, y * step, z * step))), by = p.motion?.by ?? [0, 0, 0];
  const resize = (k: number, v: number): void => set({ size: size.map((s, j) => (j === k ? Number(v.toFixed(2)) : s)) as [number, number, number], ...(p.radius && k < 2 ? { radius: Number((p.shape === 'halfpipe' || p.shape === 'curve' ? v : v / 2).toFixed(2)) } : {}) });
  return (
    <div class="block">
      <div class="row"><b class="grow">{nameOf(p)}</b><button class="small" onClick={() => { picked.value = l.pieces.length; editLevel(duplicate(l, i, reg.kinds)); }}>Copy</button><button class="small quiet" onClick={() => { picked.value = null; editLevel(remove(l, i)); }}>Delete</button></div>
      <div class="row fine"><span class="grow">Move by</span>{[0.25, 1, 5, 20].map((s) => <button key={s} class={`small ${s === step ? 'on' : ''}`} onClick={() => setStep(s)}>{s} m</button>)}</div>
      <div class="pad"><button onClick={() => go(-1, 0, 0)}>x −</button><button onClick={() => go(1, 0, 0)}>x +</button><button onClick={() => go(0, -1, 0)}>Down</button><button onClick={() => go(0, 1, 0)}>Up</button><button onClick={() => go(0, 0, -1)}>z −</button><button onClick={() => go(0, 0, 1)}>z +</button></div>
      {p.shape !== 'rail' && (['Width', 'Height', 'Length'] as const).map((name, k) => <Drag key={name} label={name} x={Math.log(size[k]!)} lo={LO} hi={HI} text={`${num(size[k]!)} m`} onDrag={(x) => resize(k, Math.exp(x))} />)}
      <Drag label="Turn" x={p.yaw ?? 0} lo={-180} hi={180} text={`${num(p.yaw ?? 0)}°`} onDrag={(x) => set({ yaw: Math.round(x / 5) * 5 })} />
      <Drag label="Slope" x={p.pitch ?? 0} lo={-90} hi={90} text={`${num(p.pitch ?? 0)}°`} onDrag={(x) => set({ pitch: Math.round(x) })} />
      <Drag label="Bank" x={p.roll ?? 0} lo={-90} hi={90} text={`${num(p.roll ?? 0)}°`} onDrag={(x) => set({ roll: Math.round(x) })} />
      <details><summary class="fine">Motion, colour and text</summary>
        {(['Moves x', 'Moves up', 'Moves z'] as const).map((name, k) => <Drag key={name} label={name} x={by[k]!} lo={-40} hi={40} text={`${num(by[k]!)} m`} onDrag={(x) => { const n = by.map((v, j) => (j === k ? Math.round(x * 2) / 2 : v)) as [number, number, number]; set({ motion: n.some((v) => v !== 0) ? { every: 4, shape: 'sine', ...p.motion, by: n } : undefined }); }} />)}
        {p.motion && <Drag label="There and back in" x={p.motion.every} lo={0.5} hi={20} text={`${num(p.motion.every, 1)} s`} onDrag={(x) => set({ motion: { ...p.motion!, every: Number(x.toFixed(1)) } })} />}
        <label class="row fine"><span class="grow">Colour</span><input type="color" value={p.color ?? '#7d8aa3'} onChange={(e) => set({ color: e.currentTarget.value })} /></label>
        <label class="row fine"><span class="grow">Sign</span><input type="text" value={p.label ?? ''} onChange={(e) => set({ label: e.currentTarget.value || undefined })} /></label>
        {p.exit && <button class="small" onClick={() => { const b = game.session!.w.bodies[0]!; set({ exit: { at: [b.p.x, b.p.y, b.p.z].map((v) => Number(v.toFixed(2))) as [number, number, number], yaw: Math.round((game.controls!.yaw * 180) / Math.PI) } }); say('The exit is where you are now'); }}>Put the exit here</button>}
      </details>
    </div>
  );
}

export function BuildPanel() {
  const [text, setText] = useState(''), l = level.value!, own = isOwnMap(l), i = picked.value;
  const found = partsOf(reg.kinds.values()).filter((p) => `${p.name} ${p.plain}`.toLowerCase().includes(text.toLowerCase()));
  const start = (x: LevelData): void => { play(x, chosen.value, body.value, 'sandbox'); panel.value = 'build'; };
  return (
    <Side title="Build">
      <p class="fine dim">The world is on hold. W A S D fly, Space and C go up and down, Shift is faster. Hold the right mouse button to look. Click a piece to pick it, then drag it. N plays on from here.</p>
      {own ? <label class="row"><span>Name</span><input class="grow" type="text" value={l.name} onChange={(e) => editLevel({ ...l, name: e.currentTarget.value || 'My map' })} /></label> : <p class="fine">Your first change makes a copy of "{l.name}". The original stays as it is.</p>}
      {i !== null && l.pieces[i] && <Selected key={i} l={l} i={i} />}
      <input type="search" placeholder="Search parts" value={text} onInput={(e) => setText(e.currentTarget.value)} />
      <div class="parts">{found.map((p) => <button key={p.id} title={p.plain} onClick={() => put(p)}>{p.name}</button>)}</div>
      <div class="row wrap"><button class="small" onClick={() => { const b = game.session!.w.bodies[0]!, at: Vec = b.p; editLevel({ ...l, spawn: { at: [at.x, at.y, at.z].map((v) => Number(v.toFixed(2))) as [number, number, number], yaw: Math.round((game.controls!.yaw * 180) / Math.PI) }, stack: chosen.value, body: body.value }); say('The map starts here, with the stack you have on'); }}>Start here</button>
        <button class="small" onClick={() => start(emptyMap())}>New empty map</button>{own && <button class="small" onClick={() => { const copy = { ...copyMap(l), name: `${l.name} 2` }; keepMap(copy); start(copy); say(`Saved as "${copy.name}"`); }}>Save as a copy</button>}
        <button class="small" onClick={() => void copyLink()}>Copy a link</button>{own && <button class="small quiet" onClick={() => { forgetMap(l.id); mode.value = 'home'; }}>Delete this map</button>}</div>
      <p class="fine dim">Add a checkpoint and a goal, and your map is timed.</p>
    </Side>
  );
}
