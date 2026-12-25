/** Practice rooms: every block with a demo gets one, built from the same data that proves the trick in the tests. */
import { signal } from '@preact/signals';
import { picksOf, roomOf, start } from '../hands/demo';
import { Performer } from '../hands/perform';
import type { Chosen } from '../rows/registry';
import { chosen, game, ghost, mode, play, reg, restart, say, warn } from '../ui/store';
import { causeEdits, demoGhost, hasEdits, withEdits } from './practice';
import { Run } from './run';

/** The block whose room is open. */
export const labBlock = signal<string | null>(null);

/** False when the room could not be opened; the reason is then on screen. */
export function openLab(id: string): boolean {
  const b = reg.has(id) ? reg.block(id) : null;
  if (!b?.demo) { warn(`This version has no practice room "${id}"`); return false; }
  if (!play({ ...roomOf(reg, b), mode: 'lab' }, picksOf(b).map(({ id: i, strength }) => ({ id: i, strength })), b.demo.body ?? 'person', 'lab')) return false;
  labBlock.value = id;
  giveStart();
  return true;
}
/** Begin the way the demo begins, with its starting speed. */
export function giveStart(): void {
  const b = labBlock.value && reg.block(labBlock.value), s = game.session;
  if (!b || !s) return;
  start(s.P, s.w, b.demo!, b.units);
  s.before = structuredClone(s.w);
  game.run = new Run(s, true);
}
/** Start again. In a practice room that includes the starting speed. */
export function startOver(): void { restart(); if (mode.value === 'lab') giveStart(); }
/** Back to the start of the room with this stack. */
function again(picks: Chosen[]): void { chosen.value = picks; startOver(); }
/** Let the recorded hands show it, with whatever slider values are set now. */
export function watchDemo(): void {
  const b = labBlock.value && reg.block(labBlock.value);
  if (!b) return;
  startOver();
  game.demo = new Performer(b.demo!.hands, b.units);
  game.demoEnds = b.demo!.seconds;
  say('Watch the keys. You are next.');
}

/** Run next to a ghost of the demo, or send the ghost away. */
export function raceDemo(): void {
  const b = labBlock.value && reg.block(labBlock.value);
  if (!b) return;
  if (ghost.value) { ghost.value = null; return; }
  ghost.value = { run: demoGhost(reg, b), whose: 'the demo' };
  startOver(); say('The ghost shows the original trick. It starts when you start, and waits a moment where the trick ends.');
}
/** Switch the whole block of the room off or on again. */
export function toggleBlock(): void {
  const b = reg.block(labBlock.value!), on = chosen.value.some((c) => c.id === b.id);
  again(on ? chosen.value.filter((c) => c.id !== b.id) : [...chosen.value, { id: b.id, strength: 1 }]);
  say(on ? `${b.name} is off. Try the same again.` : `${b.name} is on`);
}
/** Is the cause of the trick at its ordinary value now? Null when there is nothing to change: the block is off, or its demo names no slider. */
export function causeIsOrdinary(): boolean | null {
  const id = labBlock.value, c = chosen.value.find((x) => x.id === id), edits = id && c && causeEdits(reg.block(id));
  return edits ? hasEdits(c, edits) : null;
}
/** Set what we name as the cause of the trick, mostly one slider and sometimes several, to an ordinary value, or take that back. Everything else stays as it is. */
export function toggleCause(): void {
  const id = labBlock.value!, edits = causeEdits(reg.block(id))!, on = !causeIsOrdinary();
  again(chosen.value.map((c) => (c.id === id ? withEdits(c, edits, on) : c)));
  say(on ? 'Only what we name as the cause has an ordinary value now. Try the same again: the trick should be gone.' : 'The trick is back');
}
