/**
 * The one place the flow gets its content from; nothing else in flow/ imports cards/, audio/ or
 * engine/ directly.
 */
import type { LoadDiorama } from '../contracts';
import { availableCards, loadDiorama as load } from '../engine/diorama';

export { createSound } from '../audio';
export { DECK, drawPull } from '../cards/deck';
export { stopBuilder } from '../engine/diorama';

const ready = new Set(availableCards());
/** Development only: `?stubs` forces stand-ins, `?faildiorama` forces the error state. */
const flag = (name: string) => import.meta.env.DEV && new RegExp(`[?&]${name}`).test(location.href);

export const loadDiorama: LoadDiorama = async (id, opts) => {
  if (flag('faildiorama')) throw new Error('This world could not be read');
  // Cards whose world has not been built yet get a stand-in while developing.
  if (import.meta.env.DEV && (!ready.has(id) || flag('stubs'))) return (await import('./stubs')).loadStub(id);
  return load(id, opts);
};

/**
 * Where `renderWorld(…, enter = 0)` stands, in card units in front of the window's centre. The dive
 * steers the card's own eye here, so the last picture on the card is the first picture of the world.
 */
export const WORLD_EYE = (760 * 0.86) / 208;
