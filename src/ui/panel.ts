/** Opening and closing the panels at the side, and where the keyboard focus goes when that happens. */
import { effect } from '@preact/signals';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { game, openCard, panel } from './store';

export const showing = (): boolean => panel.value !== 'none' || openCard.value !== null;
/** Was the mouse caught when the first panel opened? Then leaving with Escape goes back to playing. */
let playing = false;
effect(() => { if (!showing()) playing = false; });

/** Open a panel, or close it when it is the one on screen. Answers whether it is open now. */
export function toggle(p: typeof panel.value): boolean {
  const open = panel.value !== p || openCard.value !== null;
  if (!showing()) playing = game.controls!.active;
  openCard.value = null; panel.value = open ? p : 'none';
  if (open) game.controls!.release();
  return open;
}
/** Close whatever is open and play on. */
export function playOn(): void { openCard.value = null; panel.value = 'none'; game.controls!.lock(); }
/** Escape: close whatever is open, and go back to where you were. */
export function leave(): void { const back = playing; openCard.value = null; panel.value = 'none'; if (back) game.controls!.lock(); }

/**
 * For the outer element of a panel. It takes the focus when it opens, so that Tab goes on inside, and gives it back when it closes. The panel
 * itself has the focus and not its first button, because Space still means jumping there.
 */
export function useFocus() {
  const box = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const at = box.current!, before = document.activeElement as HTMLElement | null;
    at.focus();
    return () => { if (at.contains(document.activeElement)) before?.focus(); };
  }, []);
  return box;
}
