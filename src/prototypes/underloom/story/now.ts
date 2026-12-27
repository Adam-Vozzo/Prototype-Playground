/**
 * What the story may ask about the player's game, in one place: what has happened, where they've been, what they carry and what
 * they've done to people and animals. Nothing here needs the game running, so the checks ask the same questions of a made-up save.
 */
import type { Game, Player, Save, Species } from '../game/types';
import { met as holds } from '../world/need';
import type { Need } from '../world/types';

/** As much of the game as a question needs. */
export interface Asked {
  save: Save;
  player: Pick<Player, 'notions'> & Partial<Player>;
}
/** The four Hands, by the event that means each has given up their stay. */
export const hands = { murrey: '#dyer', provost: '#provost', treadler: '#treadler', reader: '#reader' } as const;
export type Hand = keyof typeof hands;

export interface Now {
  save: Save;
  /** A number kept in the save, 0 if it isn't there. */
  flag(name: string): number;
  /** Stitches, keys and events, as doors ask for them: 'catch', '#dyer', 'bell+#tuned'. */
  is(need: Need): boolean;
  /** Has the hero ever set foot in this region or room? */
  been(where: string): boolean;
  page(id: string): boolean;
  /** Has this person said this to them? */
  said(who: string, id: string): boolean;
  met(who: string): number;
  job(id: string): 'none' | 'open' | 'done' | 'paid';
  /** How many Hands have let go, and how many have been told it's all right. */
  hands: number;
  forgiven: number;
  killed(s: Species): number;
  /** Has the hero had a good look at one, or a bad one? */
  beast(s: Species): boolean;
}

export function now({ save }: Asked): Now {
  const flag = (name: string) => save.flags[name] ?? 0,
    is = (need: Need) => holds(need, (t) => (t.startsWith('#') ? !!save.events[t] : save.stitches.includes(t) || save.keys.includes(t))),
    all = Object.keys(hands) as Hand[];
  return {
    save,
    flag,
    is,
    been: (where) => (where.includes('.') ? !!save.seen[where] : Object.keys(save.seen).some((r) => r.startsWith(where + '.'))),
    page: (id) => !!flag('page:' + id) || !!save.kit?.pages.includes(id),
    said: (who, id) => !!flag(`said.${who}.${id}`),
    met: (who) => flag('met.' + who),
    job: (id) => save.commissions[id] ?? 'none',
    hands: all.filter((h) => is(hands[h])).length,
    forgiven: all.filter((h) => flag('forgiven.' + h)).length,
    killed: (s) => flag('killed.' + s),
    beast: (s) => !!save.log[s] || !!flag('killed.' + s) || save.story?.died?.by === s,
  };
}

/** Who else has to hold a corner of it, if it is to be tied off. */
export type Corner = 'farthing' | 'pim' | 'sixth' | Hand;
export const corners: Corner[] = ['farthing', 'pim', 'sixth', 'murrey', 'provost', 'treadler', 'reader'];
/** Is this one still missing? */
const away = (n: Now, c: Corner) => (c === 'farthing' ? !n.is('#farthing') : !n.flag(c === 'pim' ? 'pim.down' : c === 'sixth' ? 'sixth.home' : 'forgiven.' + c));
export const absent = (n: Now) => corners.filter((c) => away(n, c));
/** Is everybody there who is needed to hold a corner of it? */
export const canTie = (n: Now) => !absent(n).length && n.is('#dyer');

/** Counts what the player does that somebody might mention. */
export function keepNotes(game: Game) {
  const f = game.save.flags,
    add = (key: string) => (f[key] = (f[key] ?? 0) + 1);
  game.bus.on('death', ({ who, by, cause }) => {
    if (who === game.player) {
      (game.save.story ??= {}).died = { cause, by: by && by !== who ? by.kind : '', room: game.area.room ?? 'sampler' };
    } else if (by === game.player && who.tags.has('creature')) add('killed.' + who.kind);
  });
  // Somebody fetches what they dropped, and ties it better. Kept, because somebody else has noticed.
  game.bus.on('room', () => {
    if (f['knot.neat'] && !f['neat.now']) add('neat.times');
    f['neat.now'] = f['knot.neat'] ? 1 : 0;
  });
}
