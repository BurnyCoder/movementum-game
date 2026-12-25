/**
 * What the game keeps in this browser. Storage can be forbidden (then even looking at it throws), broken or full:
 * https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage#exceptions and https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem#exceptions
 * None of that may stop the game. What cannot be stored is remembered until the page is closed.
 */
const memory = new Map<string, string>();

/** Does this browser let the game store anything at all? */
export const allowed = (): boolean => { try { return Boolean(localStorage); } catch { return false; } };

/** The stored value, or the fallback when there is none, when it is broken, or when it is not even the same kind of thing. */
export function read<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(memory.get(key) ?? localStorage.getItem(key) ?? 'null') as T | null;
    return v !== null && typeof v === typeof fallback && Array.isArray(v) === Array.isArray(fallback) ? v : fallback;
  } catch { return fallback; }
}
/** False when the browser did not store it. */
export function write(key: string, value: unknown): boolean {
  const text = JSON.stringify(value);
  try { localStorage.setItem(key, text); memory.delete(key); return true; } catch { memory.set(key, text); return false; }
}
