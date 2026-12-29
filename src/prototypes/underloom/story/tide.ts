/**
 * The wash in Selvage, for the two scenes that show it: `flood` when the Treadler lets go, `pim.drain` when Pim says yes (scenes/flood.ts). The town
 * makes it and looks after it (world/regions/selvage/changes.live.ts); a scene takes it in hand and does with it what a second of film needs.
 * And where the two scenes begin: `rises` for the room she sits in, `falls` for the loft he sits in.
 */
import type { Loom } from '../game/game';
import { root } from '../game/bus';
import type { Game, V3 } from '../game/types';
import type { Room } from '../world/types';
import type { Standing } from './people';
import { directorOf, scene, seen } from './scenes';

export interface Tide {
  /** True while a scene has it: then it does nothing by itself. */
  held: boolean;
  /** A point of the town, in its own numbers. */
  p(x: number, y: number, z: number): V3;
  /** 0 a dry square, 1 as high as it stands. */
  water(k: number): void;
  /** The basin of the fountain: 0 dry, 1 over the brim. */
  basin(k: number): void;
  /** The first thin sheet of it on the stones, so many metres out from the basin. 0: none. */
  spill(far: number): void;
  /** What swims about in it: barrels, a door. */
  adrift(on: boolean): void;
  /** Every light it puts out, and the warmth of the light itself, from the basin outwards: 1 all as it was, 0 none. */
  lights(k: number): void;
  /** Oakum's. */
  stove(k: number): void;
  /** The candle on the shelf she sleeps on, and the window it stands behind. */
  shelf(k: number): void;
  /** Steam, 0 none. */
  cloud(which: 'basin' | 'stove', k: number): void;
  drain: V3;
  /** Who is in town, by name. */
  folk: Record<string, Standing>;
  /** The shaft under the drain, cut out of the ground and hung up where a picture can be taken in it. `at`: from its bottom, in the middle. */
  shaft: { show(on: boolean): void; /** Pim's jar with the candle in it. */ lamp(at: V3 | null): void; at(x: number, y: number, z: number): V3; deep: number; wide: number; hat: { position: V3; rotation: { x: number; y: number; z: number }; visible: boolean } };
}
const tides = new WeakMap<object, Tide>();
export const tideOf = (g: Game) => tides.get(root(g)) ?? null;
/** The town's, while it is up. */
export function keepTide(r: Room, t: Tide) {
  const g = root(r.game);
  tides.set(g, t);
  r.off(() => tides.get(g) === t && tides.delete(g));
  return t;
}

const town = 'selvage.town';
const ahead = (r: Room, on: boolean) => (root(r.game) as Loom).world?.expect(on ? town : null);
/** Plays `id` once nothing else is going on, and has the town made ready before it: it is being looked at within seconds. */
function soon(r: Room, id: string, when: () => boolean, early: () => boolean) {
  const { game } = r,
    play = scene(r, id);
  let quiet = 0,
    asked = false,
    done = false;
  r.every((dt) => {
    if (done) return;
    // While they are still talking: it takes some seconds to put up. Not before the water is up, or it would be put up dry.
    if (!asked && (early() || when())) ahead(r, (asked = true));
    if (!when()) return;
    quiet = directorOf(game).on || game.ui.busy || game.ui.talking ? 0 : quiet + dt;
    if (quiet < 0.12) return;
    done = true;
    void play.play().finally(() => ahead(r, false));
  });
  r.onLeave(() => asked && !directorOf(game).on && ahead(r, false));
}
/** treadles.foot: she has let go, and it has been seen or skipped. Not for whoever comes back to her later. */
export function rises(r: Room) {
  if (r.flag('#treadler')) return;
  // Going to look isn't leaving her without a word: until one has had one, the Thread of Fate still goes by her.
  const heard = 'heard.treadler';
  let owed = false;
  r.every(() => {
    if (directorOf(r.game).on) owed ||= r.flag('#treadler') && !r.flag('#drained') && !r.get(heard);
    else if (owed) (owed = false), r.set(heard, 0);
  });
  soon(r, 'flood', () => r.flag('#treadler') && seen(r.game, 'treadler.after') && !r.flag('#drained'), () => r.flag('#treadler') && !r.flag('#drained'));
}
/** crown.loft: he has said yes, and the town is under water. */
export function falls(r: Room) {
  const { flags } = r.game.save;
  if (flags['pim.down']) return;
  soon(r, 'pim.drain', () => !!flags['pim.down'] && r.flag('#treadler') && !r.flag('#drained'), () => r.flag('#treadler') && !r.flag('#drained') && !!r.game.ui.talking);
}
