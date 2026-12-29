/**
 * Who is where, what they say, and the scripted moments. Everything a room needs from the story is here:
 *
 *   await person(room, 'pim', room.mark('pim'));          // there if the story says so, and nobody otherwise
 *   scene(room, 'snell.hat', { on: 'enter' });             // plays by itself, once, when its time has come
 *   const h = hand(room, 'murrey', () => boss);            // everything said round one Hand's fight
 *   fell: (r) => last.fell(r)                              // the six rooms at the end of the way are wired in last.ts
 *
 * What each scene needs is written beside it in scenes/*.ts, as `needs`. Who can be in which room: `haunts` in where.ts.
 * What must be true of a room because a page says so: the `room` line of story/pages.ts.
 */
import type { Game } from '../game/types';
import { knots } from './bouts';
import { says } from './hands';
import { hands, keepNotes, type Hand } from './now';
import { listen } from './rumours';

export { ending } from './ending';
export { hand, says, talks } from './hands';
export { kite, last } from './last';
export { person, type PersonOptions, type Spot, type Standing } from './people';
export { directorOf, scene, scenes, seen, type Armed, type Props } from './scenes';
export { canTie, now, type Now } from './now';
export { falls, rises } from './tide';
export { guiseIn } from './voices/town';
export { haunts, helped, stallIn, stay } from './where';

/** Called once, when the game begins. */
export function startStory(game: Game) {
  keepNotes(game);
  listen(game);
  // Second bouts: a word as it begins and as it warms up, and what one comes away with.
  game.bus.on('boss', ({ id, state, phase }) => {
    if (!(id in hands) || !game.save.events[hands[id as Hand]]) return;
    if (state === 'turns' || (state === 'fight' && said !== id)) void says(game, id as Hand, phase ? 'mix' : 'bout');
    said = state === 'settled' || state === 'lost' ? '' : id;
  });
  game.bus.on('flag', ({ flag }) => {
    const k = Object.values(knots).find((x) => x.event === flag);
    if (k) game.ui.title(k.name, k.text);
  });
}
let said = '';
