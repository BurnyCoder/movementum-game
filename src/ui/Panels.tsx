/** Side panels: the stack you play with, the catalogue of all blocks, and settings. */
import { useLayoutEffect, useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Block } from '../rows/schema';
import { FORMS, FORM_IDS, type Key } from '../forms/vocabulary';
import { COMMANDS, keyName } from '../game/input';
import type { Replay } from '../game/session';
import { combine, fromForm } from '../rows/own';
import { addBlock, blockOf, body, chosen, dropUnread, editBlock, game, keepBlock, moveBlock, openCard, ownCount, panel, recordingKeeps, reg, removeBlock, say, setSetting, setStack, settings, shareLink, stored, UNIT_HELP, unread, warn, type Settings, type Unread } from './store';
import { Badge, Drag } from './Card';
import { useFocus } from './panel';
import { show } from '../rows/sliders';

export function Side({ title, children }: { title: string; children: ComponentChildren }) {
  return <aside class="side" aria-label={title} ref={useFocus()} tabIndex={-1}><header><h2>{title}</h2><button class="small quiet" onClick={() => (panel.value = 'none')} aria-label="Close">✕</button></header><div class="body">{children}</div></aside>;
}

/** Everything except the base rules becomes one block of your own. */
function pressTogether(): void {
  if (recordingKeeps()) return;
  const parts = chosen.value.filter((c) => !blockOf(c).exclusive);
  try { const b = combine(reg, parts, 'My mix'); keepBlock(b); if (setStack([...chosen.value.filter((c) => !parts.includes(c)), { id: b.id, strength: 1 }])) openCard.value = b.id; } catch (e) { warn((e as Error).message); }
}
/** Copy a link to this situation, or to a run. Where the browser forbids copying, the link goes into the address bar, without opening it here. */
export async function copyLink(run?: Replay): Promise<void> {
  try {
    const link = await shareLink(run);
    try { await navigator.clipboard.writeText(link); say(run ? 'Link copied. Whoever opens it races your ghost.' : `Link copied (${link.length} characters). It holds your stack, sliders and own blocks.`); } catch { history.replaceState(null, '', link.slice(link.indexOf('#'))); say('The link is in the address bar now.'); }
  } catch (e) { warn((e as Error).message); }
}

export function StackPanel() {
  return (
    <Side title="Your stack">
      <p class="dim fine">Everything here acts at once, from top to bottom. The world keeps running while you change it.</p>
      {chosen.value.map((c, i) => { const b = blockOf(c), changed = Object.keys(c.edits ?? {}).length, mix = c.morph?.t && reg.has(c.morph.to) ? ` · ${Math.round(c.morph.t * 100)}% ${reg.block(c.morph.to).name}` : ''; return (
        <div class="block" key={c.id}>
          <div class="row"><button class="name grow" onClick={() => (openCard.value = c.id)}>{b.name}</button><Badge b={b} />
            <button class="small quiet" aria-label={`Move ${b.name} up`} disabled={i === 0} onClick={() => moveBlock(c.id, -1)}>↑</button>
            <button class="small quiet" aria-label={`Remove ${b.name}`} onClick={() => removeBlock(c.id)}>✕</button></div>
          <Drag label="Strength" of={b.name} x={c.strength} lo={0} hi={3} text={show(c.strength)} onDrag={(x) => editBlock(c.id, { strength: x })} />
          <div class="row fine dim"><span class="grow">{b.game}{changed > 0 && ` · ${changed} changed`}{mix}</span><button class="small" aria-label={`Sliders of ${b.name}`} onClick={() => (openCard.value = c.id)}>Sliders</button></div>
        </div>); })}
      <button class="main" onClick={() => (panel.value = 'catalogue')}>Add a technique or glitch</button>
      <div class="row"><button class="grow" onClick={() => void copyLink()}>Copy a link to this</button><button class="grow" disabled={chosen.value.filter((c) => !blockOf(c).exclusive).length < 2} onClick={pressTogether}>Press into one block</button></div>
      {reg.data.bodies.length > 1 && <label class="row">Body<select class="grow" value={body.value} onChange={(e) => { body.value = e.currentTarget.value; setStack(chosen.value); }}>{reg.data.bodies.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>}
    </Side>
  );
}

/** An own block that this version cannot use. It is raw data from the storage, so it may have no name. "sure" is set after the first click on Delete. */
function Old({ u, sure, press }: { u: Unread; sure: boolean; press: () => void }) {
  const given: unknown = (u.block as Block | null)?.name, name = typeof given === 'string' ? given : 'A block without a name', what = sure ? 'Really delete' : 'Delete';
  return (
    <div class="block"><div class="row"><b class="grow">{name}</b><button class="small quiet" aria-label={sure ? `${what} ${name}?` : `${what} ${name}`} onClick={press}>{sure ? `${what}?` : what}</button></div>
      <p class="problem fine">Made with another version, so it cannot be used here: {u.why}</p></div>
  );
}

const MINE = 'My blocks';
export function Catalogue() {
  const [text, setText] = useState(''), [group, setGroup] = useState('All'), [doomed, setDoomed] = useState<Unread | null>(null);
  // Basics first, then the largest families; inside a family the order of the data files.
  const order = useMemo(() => { const size = new Map<string, number>(unread.value.length ? [[MINE, 0]] : []); for (const b of reg.data.blocks) size.set(b.family, (size.get(b.family) ?? 0) + 1); return [...size.keys()].sort((a, b) => Number(b === 'Basics') - Number(a === 'Basics') || size.get(b)! - size.get(a)!); }, [ownCount.value]);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (b: Block): boolean => (group === 'All' || b.family === group) && words.every((w) => `${b.name} ${b.game} ${b.plain} ${b.family}`.toLowerCase().includes(w));
  const found = reg.data.blocks.filter(hit).sort((a, b) => order.indexOf(a.family) - order.indexOf(b.family)), ids = new Set(found.map((b) => b.id)), kin = new Map<string, Block[]>(), on = new Set(chosen.value.map((c) => c.id));
  // The same trick in several games is one entry that opens up, as long as its main version is in the list.
  const main = found.filter((b) => { if (!b.variantOf || !ids.has(b.variantOf)) return true; kin.set(b.variantOf, [...(kin.get(b.variantOf) ?? []), b]); return false; });
  const entry = (b: Block, extra = ''): ComponentChildren => (
    <button key={b.id} class={`entry ${on.has(b.id) ? 'on' : ''} ${extra}`} onClick={() => (openCard.value = b.id)}>
      <span class="row"><b class="grow">{b.name}</b>{on.has(b.id) && <span class="fine">on</span>}<Badge b={b} /></span><span class="fine">{b.game}</span><span class="fine">{b.plain}</span>
    </button>);
  return (
    <Side title="Techniques and glitches">
      <input type="search" placeholder={`Search ${reg.data.blocks.length} blocks`} value={text} onInput={(e) => setText(e.currentTarget.value)} />
      <div class="chips">{['All', 'Empty forms', ...order].map((f) => <button key={f} class={`small ${f === group ? 'on' : ''}`} onClick={() => setGroup(f)}>{f}</button>)}</div>
      {group === 'Empty forms' && <><p class="fine dim">Start from a general rule with every slider at "does nothing", and build your own technique.</p>
        <div class="list">{FORM_IDS.map((f) => <button key={f} class="entry" onClick={() => { if (recordingKeeps()) return; const b = fromForm(reg, f); keepBlock(b); addBlock(b.id); openCard.value = b.id; }}><b>{FORMS[f].title}</b><span class="fine">{FORMS[f].plain}</span></button>)}</div></>}
      {found.length === 0 && group !== 'Empty forms' && !(group === MINE && unread.value.length) && <p class="dim">Nothing matches. Try a game name or a shorter word.</p>}
      {group === MINE && unread.value.map((u, i) => <Old key={i} u={u} sure={u === doomed} press={() => { if (u === doomed) dropUnread(u); else setDoomed(u); }} />)}
      <div class="list">{main.map((b) => { const more = kin.get(b.id); return more ? <div class="kin" key={b.id}>{entry(b)}<details><summary class="fine">{more.length} more {more.length === 1 ? 'version' : 'versions'}</summary>{more.map((v) => entry(v, 'variant'))}</details></div> : entry(b); })}</div>
      <button disabled={found.length === 0} onClick={() => { const id = found[Math.floor(Math.random() * found.length)]?.id; if (id) addBlock(id); }}>Add a random one</button>
    </Side>
  );
}

/** Settings that are on or off. */
type Switch = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];
const Checks = ({ list }: { list: [Switch, string][] }) => <>{list.map(([k, text]) => <label class="row" key={k}><span class="grow">{text}</span><input type="checkbox" checked={settings.value[k]} onChange={(e) => setSetting(k, e.currentTarget.checked)} /></label>)}</>;

export function SettingsPanel() {
  const s = settings.value;
  return (
    <Side title="Settings">
      <label class="row"><span class="grow">Speed in</span><select value={s.units} onChange={(e) => setSetting('units', e.currentTarget.value as 'u/s')}>{['u/s', 'm/s', 'km/h'].map((u) => <option key={u}>{u}</option>)}</select></label>
      <p class="dim fine">{UNIT_HELP[s.units]}</p>
      <label class="row"><span class="grow">Camera</span><select value={s.camera} onChange={(e) => setSetting('camera', e.currentTarget.value as 'auto')}>{['auto', 'first person', 'third person'].map((u) => <option key={u}>{u}</option>)}</select></label>
      <Drag label="Field of view" x={s.fov} lo={60} hi={120} text={`${Math.round(s.fov)}°`} onDrag={(x) => setSetting('fov', Math.round(x))} />
      <Drag label="Mouse sensitivity" x={s.sensitivity} lo={0.1} hi={4} text={show(s.sensitivity)} onDrag={(x) => setSetting('sensitivity', x)} />
      <Drag label="Sound" x={s.sound} lo={0} hi={1} text={`${Math.round(s.sound * 100)}%`} onDrag={(x) => setSetting('sound', x)} />
      <Checks list={[['speedFov', 'Wider view at high speed'], ['keys', 'Show pressed keys']]} />
      <h3>Training aids</h3>
      <p class="dim fine">They look a moment ahead with the rules that are on now, so they fit every stack. They never press a key for you.</p>
      <Checks list={[['aidAngle', 'Which way to look for speed'], ['aidPath', 'Where you will fly and land'], ['aidBars', 'Bars for charge, timers and fuses'], ['aidTiming', 'How early or late you jumped']]} />
      <h3>Helpers</h3>
      <p class="dim fine">These press or turn for you. A run with one of them has no ranking.</p>
      <Checks list={[['helpJump', 'Press jump again and again while I hold it'], ['helpTurn', 'Turn to the best angle while I steer in the air']]} />
      <Keys />
      <p class="dim fine">A standard gamepad works too: left stick moves, right stick looks, A jumps, B crouches, right trigger fires.</p>
    </Side>
  );
}

const names = (codes: string[]): string => codes.map(keyName).join(' / ');
/** The keys of the body. A click on one waits for the next key, or for a mouse button on the same spot. */
function Keys() {
  const c = game.controls!, [bound, setBound] = useState(c.bindings), [waiting, setWaiting] = useState<Key | null>(null);
  const wait = (k: Key | null): void => { setWaiting(k); c.waiting = k && ((code) => { if (code) give(k, code); else wait(null); }); };
  const give = (k: Key, code: string): void => {
    const other = c.holder(code), worked = c.bind(k, code);
    if (other && other !== k) say(`${keyName(code)} was "${other}". That is now on ${names(c.bindings[other])}.`, 8);
    else if (COMMANDS[code]) say(`${keyName(code)} is now "${k}" and no longer ${COMMANDS[code]}.`, 8);
    stored(worked, 'Your keys'); setBound(c.bindings); wait(null);
  };
  useLayoutEffect(() => () => { c.waiting = null; }, []);
  return (
    <>
      <div class="row"><h3 class="grow">Keys</h3><button class="small quiet" onClick={() => { stored(c.unbind(), 'Your keys'); setBound(c.bindings); wait(null); }}>Original keys</button></div>
      {(Object.entries(bound) as [Key, string[]][]).map(([k, codes]) => (
        <div class="row" key={k}><span class="grow">{k}</span>
          <button class="small" aria-label={waiting === k ? `Press a key for ${k}, or click here` : `Key for ${k}: ${names(codes)}`} onClick={() => { if (waiting === k) give(k, 'Mouse0'); else wait(k); }}
            onMouseDown={(e) => { if (waiting === k && e.button > 0) { e.preventDefault(); give(k, `Mouse${e.button}`); } }} onContextMenu={(e) => e.preventDefault()}>{waiting === k ? 'Press a key or click here' : names(codes)}</button></div>))}
      <p class="dim fine">Other keys: {Object.entries(COMMANDS).filter(([code]) => !c.holder(code)).map(([code, does]) => `${keyName(code)} ${does}`).join(', ')}.</p>
    </>
  );
}
