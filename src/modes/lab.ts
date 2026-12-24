/** Practice rooms: every block with a demo gets one, built from the same data that proves the trick in the tests. */
import { signal } from '@preact/signals';
import { picksOf, roomOf, start } from '../hands/demo';
import { Performer } from '../hands/perform';
import { game, play, reg, restart, say } from '../ui/store';

/** The block whose room is open. */
export const labBlock = signal<string | null>(null);

export function openLab(id: string): void {
  const b = reg.block(id);
  if (!b.demo) return;
  labBlock.value = id;
  play({ ...roomOf(reg, b), mode: 'lab' }, picksOf(b).map(({ id: i, strength }) => ({ id: i, strength })), b.demo.body ?? 'person', 'lab');
  giveStart();
}
/** Begin the way the demo begins, with its starting speed. */
export function giveStart(): void {
  const b = labBlock.value && reg.block(labBlock.value), s = game.session;
  if (!b || !s) return;
  start(s.P, s.w, b.demo!, b.units);
  s.before = structuredClone(s.w);
}
/** Let the recorded hands show it, with whatever slider values are set now. */
export function watchDemo(): void {
  const b = labBlock.value && reg.block(labBlock.value);
  if (!b) return;
  restart(); giveStart();
  game.demo = new Performer(b.demo!.hands, b.units);
  game.demoEnds = b.demo!.seconds;
  say('Watch the keys. You are next.');
}
