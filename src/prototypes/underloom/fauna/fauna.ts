import type { Entity, Game, Rig, Species, V3 } from '../game/types';
import { beadle } from './beadle';
import { Creature, type Nature, type SpawnOptions } from './creature';
import { heddle } from './heddle';
import { nib } from './nib';
import { rigs } from './rigs';
import { shuttlejaw } from './shuttlejaw';
import { snips } from './snips';
import { societyOf } from './society';

export type { SpawnOptions } from './creature';
/** Brains. The first five are always here; the others come when a region first asks for one. */
const natures: Partial<Record<Species, Nature>> = { nib, shuttlejaw, snips, heddle, beadle };
const later: Partial<Record<Species, () => Promise<{ default: Nature }>>> = {
  fleece: () => import('./fleece'),
  teasel: () => import('./teasel'),
  tangle: () => import('./tangle'),
  ermine: () => import('./ermine'),
  mordant: () => import('./mordant'),
  shears: () => import('./shears'),
  moth: () => import('./moth'),
  chorister: () => import('./chorister'),
  scald: () => import('./scald'),
  glim: () => import('./glim'),
  kite: () => import('./kite'),
  kermes: () => import('./kermes'),
  filament: () => import('./filament'),
  tatter: () => import('./tatter'),
  linkman: () => import('./linkman'),
  verger: () => import('./verger'),
  // punch: written, not switched on: the Press's stamps push them through the floor. See docs/underloom/handover/animals-new.md
};
/** Does it have a brain yet? Rooms may ask for animals nobody has made; those stay away. */
export const made = (s: Species) => s in natures || s in later;
export async function ready(s: Species) {
  if (natures[s]) return;
  const load = later[s];
  if (!load) throw new Error(`Nobody has made a ${s} yet`);
  natures[s] = (await load()).default;
}

/** Make one animal and set it down. For a whole living area use `ecosystem` in warden.ts. */
export async function spawn(game: Game, species: Species, at: V3, opts: SpawnOptions = {}): Promise<Entity> {
  const rig = await body(game, species, at, opts);
  return bear(game, species, rig, at, opts);
}
/** How many of each kind have been asked for here, so that a herd gets its share of young ones. */
const asked = new WeakMap<Game, Partial<Record<Species, number>>>();
/** A body for one, of the size it should be. Notes the size in `opts`, for `bear`. */
export async function body(game: Game, species: Species, at: V3, opts: SpawnOptions = {}): Promise<Rig> {
  const { rand } = societyOf(game);
  let n = asked.get(game);
  if (!n) asked.set(game, (n = {}));
  const k = (n[species] = (n[species] ?? -1) + 1),
    seed = 1 + ((rand() * 1e6) | 0);
  await ready(species);
  opts.size ??= opts.self?.size ?? natures[species]!.sizes?.(rand, k, at, game);
  return rigs[species](seed, opts.size);
}
/** The part of spawn that doesn't wait, for when the rig is already made. */
export function bear(game: Game, species: Species, rig: Rig, at: V3, opts: SpawnOptions = {}): Creature {
  rig.world?.(game.solids);
  const c = new Creature(game, natures[species]!, rig, at, opts);
  if (opts.size) c.self.size = opts.size;
  return game.things.add(c);
}
