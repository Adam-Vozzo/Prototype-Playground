/**
 * What people have heard. After twenty minutes in which nothing new has turned up, whoever the hero passes or talks to next mentions
 * somewhere that still has something in it: a sight or a smell, never a way in, and never "go there". New ones come first. The Three
 * sell them too.
 */
import type { Game } from '../game/types';
import { root } from '../game/bus';
import { within } from '../sim/rest';
import { flagTerm, met } from '../world/need';
import { heard } from './heard';
import { now } from './now';

/** Seconds without a new room, find, page, stitch or event before somebody says something, and until somebody says something else. */
const QUIET = 20 * 60,
  AGAIN = 12 * 60;
/** Lines that are only so once this has happened. */
const only: Record<string, string> = { 'dye.mixing': '#dyer', 'dye.tidemark': '#dyer', 'treadles.crankhall': '#treadler', 'treadles.lowroad': '#treadler' };
/** And that stop being so. */
const until: Record<string, string> = {
  'drifts.fold': '#carder', 'drifts.blowroom': '#carder', 'creel.dowager': '#dowager', 'dye.redroom': '#dyer', 'dye.woad': '#pumps', 'dye.boiler': '#pumps', 'moth.farthing': '#farthing', 'moth.tinea': '#tinea',
  'harness.court': '#provost', 'harness.tuning': '#tuned', 'treadles.right': '#right', 'treadles.left': '#left', 'treadles.pikepool': '#pike', 'treadles.foot': '#treadler', 'cards.reading': '#reader', 'crown.roost': '#kite',
  'creel.run': '#caught', drifts: '#carder', harness: '#provost', creel: '#row',
};

export interface Rumour {
  /** A room, or a region nobody has set foot in. */
  id: string;
  text: string;
}
interface Ear {
  had: number;
  fresh: number;
  said: number;
}
const ears = new WeakMap<Game, Ear>();
const count = (o: object | undefined) => Object.keys(o ?? {}).length;
/** How much has turned up so far. */
const had = ({ save }: Game) => count(save.seen) + count(save.taken) + count(save.events) + save.stitches.length + (save.kit?.pages.length ?? 0);
function ear(game: Game): Ear {
  const e = ears.get(game) ?? { had: had(game), fresh: game.time, said: -Infinity };
  ears.set(game, e);
  const h = had(game);
  if (h !== e.had) ((e.had = h), (e.fresh = game.time));
  return e;
}
/** Has it been a while? */
export function lost(game: Game): boolean {
  game = root(game);
  const e = ear(game);
  return game.time - e.fresh > QUIET && game.time - e.said > AGAIN;
}
/** Called once, so that finds are noticed when they are made and not when somebody next opens their mouth. */
export function listen(game: Game) {
  ear(game);
  for (const e of ['room', 'flag', 'notion'] as const) game.bus.on(e, () => void ear(game));
}

/** Every place that could be mentioned now, nearest first, with how much there is to say for it. */
export function talked(game: Game, repeat = false): { id: string; worth: number }[] {
  const { save, world, player, area } = game;
  if (!world) return [];
  const n = now(game),
    has = (t: string) => player.has(t),
    out: { id: string; worth: number }[] = [],
    offered = (id: string) => !!heard[id] && (repeat || !save.flags['heard:' + id]) && (!only[id] || n.is(only[id])) && (!until[id] || !n.is(until[id]));
  for (const id of within(game, area.room ?? save.room)) {
    const region = id.split('.')[0],
      plan = world.atlas.rooms.get(id)?.plan;
    if (!plan || id === area.room) continue;
    if (!n.been(region)) {
      if (offered(region) && !out.some((o) => o.id === region)) out.push({ id: region, worth: 4 });
      continue;
    }
    const left =
      plan.items?.some((i) => i.kind !== 'lint' && !save.taken[i.id] && met(i.needs, has)) ||
      plan.events?.some((e) => !save.events[flagTerm(e.flag)] && met(e.needs, has));
    if (left && offered(id)) out.push({ id, worth: save.seen[id] ? 1 : 3 });
  }
  return out;
}
/** Something heard, and from then on said. `peek`: only whether there is anything new. */
export function hear(game: Game, { peek = false, rnd = Math.random }: { peek?: boolean; rnd?: () => number } = {}): Rumour | null {
  game = root(game);
  // One of the nearest dozen: people talk about what is round the corner.
  const fresh = talked(game);
  // Once the new stories run out a friend can remind you of an overlooked lead.
  // A seller must never charge twice. Only the shop asks for a preview.
  const near = (fresh.length || peek ? fresh : talked(game, true)).slice(0, 12),
    all = near.reduce((a, o) => a + o.worth, 0);
  if (!near.length) return null;
  let r = rnd() * all;
  const { id } = near.find((o) => (r -= o.worth) < 0) ?? near[0];
  if (peek) return { id, text: heard[id] };
  const e = ear(game);
  e.said = game.time;
  game.save.flags['heard:' + id] = 1;
  (game.save.story ??= {}).rumour = { id, at: Math.round(game.time) };
  return { id, text: heard[id] };
}
