/**
 * Is this a run that nobody looks at (`tools/underloom/shot.mjs --blind`)? Then nothing is drawn, painted, lit or put in the
 * distance, and a room is no more than its walls and what lives there. Everything one can touch is as it always is.
 */
export const blind = typeof document !== 'undefined' && new URLSearchParams(location.hash.split('?')[1] ?? '').has('blind');
