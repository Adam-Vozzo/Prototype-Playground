/**
 * Reads a Need: 'line+glide|wire', '#treadle-raised'. `|` is or, `+` is and, and + binds tighter. No imports: the game,
 * the worker, the map and the planning script all use this one reading.
 */
import type { Need } from './types';

/** Any one of these lists is enough; everything in a list is needed. An empty Need gives [[]]: nothing is needed. 'never' gives []. */
export function readNeed(need: Need | undefined): string[][] {
  if (!need?.trim()) return [[]];
  if (need.trim() === 'never') return [];
  return need.split('|').map((all) =>
    all
      .split('+')
      .map((t) => t.trim())
      .filter(Boolean),
  );
}
/** Is it met, when `has` knows every stitch and key by its id and every flag by '#flag'? */
export const met = (need: Need | undefined, has: (term: string) => boolean) => readNeed(need).some((all) => all.every(has));
/** Every id it mentions. */
export const termsOf = (need: Need | undefined) => [...new Set(readNeed(need).flat())];
/** A flag as a Need names it, whether or not it was written with its '#'. */
export const flagTerm = (flag: string) => (flag.startsWith('#') ? flag : '#' + flag);
