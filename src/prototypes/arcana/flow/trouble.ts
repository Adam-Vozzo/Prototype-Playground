/** Why a card's world is not here, as far as it can be told, and what helps. */
import { NotLoaded } from './deps';

/** No network; its files gone since a newer version was published; lost on the way; not to be built; or lost again after someone asked twice. */
export type Trouble = 'offline' | 'updated' | 'lost' | 'broken' | 'stuck';

/**
 * Whether a newer version has been published since this page was opened. Its files go by new names then, and the old ones
 * are taken away after a while. Asking also puts the new page where a reload will find it.
 */
async function outOfDate(): Promise<boolean> {
  const entry = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.getAttribute('src');
  try {
    const r = await fetch(location.pathname, { cache: 'reload', signal: AbortSignal.timeout(6000) });
    return r.ok && !!entry && !(await r.text()).includes(entry);
  } catch {
    return false;
  }
}

export async function whyNot(e: unknown): Promise<Trouble> {
  if (!(e instanceof NotLoaded)) return 'broken';
  if (!navigator.onLine) return 'offline';
  return (await outOfDate()) ? 'updated' : 'lost';
}

/** A reading put by while the page reloads: each card, whether it is reversed and turned, and which one was in the hand. */
export interface Kept { cards: [id: string, reversed: boolean, up: boolean][]; at: number }
const KEY = 'arcana:reading';
export function keepReading(k: Kept): void {
  try { sessionStorage.setItem(KEY, JSON.stringify(k)); } catch { /* private mode */ }
}
/** The reading that was put by, once. */
export function keptReading(): Kept | null {
  try {
    const k = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Kept | null;
    sessionStorage.removeItem(KEY);
    return k?.cards?.length ? k : null;
  } catch {
    return null;
  }
}
