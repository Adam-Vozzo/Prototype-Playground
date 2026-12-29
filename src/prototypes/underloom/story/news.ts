import type { Game } from '../game/types';
import { voices } from '../people/lines';
import { due, newQuestion, offered, recall, type Speaker, type Who } from '../people/talk';
import { nextUp } from './next';
import { hands } from './now';
import { stay } from './where';

/** First meetings, changes of place, turning points and payments. A new joke, disguise,
 * reaction to a blow or passing remark about something in your pocket can wait. */
const important: Record<Who, string[]> = {
  oakum: ['nib', 'cut', 'truth', 'hand', 'four-hands'],
  quillon: ['readings-done', 'thread-owed', 'counting', 'four', 'cut', 'copyists', 'reading'],
  threes: ['slept', 'first-two', 'two', 'penny'],
  hob: ['toll-done', 'goods', 'over', 'refectory', 'court'],
  wray: ['pin-back', 'sixth-home', 'carder', 'row', 'row-fold'],
  pim: ['racks', 'stair', 'loft', 'town', 'drain', 'row'],
  madder: ['dipped', 'striped', 'done', 'row'],
  snell: ['box', 'bench', 'chapel', 'office'],
  farthing: ['cup', 'other-side'],
};

/** A look costs nothing. Never build a conversation here: even a greeting changes the save.
 * The book and map ask about the room where somebody was last seen. They may have left. */
export function hasNews(game: Game, kind: string, room: string) {
  if (!Object.hasOwn(voices, kind)) return false;
  const who = kind as Speaker, v = voices[who], m = recall(game, who);
  m.room = room;
  if (who in important && !stay(m.n, who as Who, room)) return false;
  const open = v.opens.find((x) => due(m, who, x));
  if (open && !m.n.said(who, open.id)) {
    const id = open.id;
    if (id === 'first' || id.startsWith('news.')) return true;
    // A second bout is only offered in the arena that has loaded it.
    if (who in hands) {
      if (id === 'after' || (id === 'bout' && room === game.area.room)) return true;
    } else if (important[who as Who].includes(id)) return true;
  }
  if (!open && nextUp(m.n, who, room)) return true;
  return offered(m, who, v).asks.some((x) => newQuestion(m, who, x));
}
