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
  // tangle: () => import('./tangle'),
  tatter: () => import('./tatter'),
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
  await ready(species);
  return bear(game, species, await rigs[species](1 + ((societyOf(game).rand() * 1e6) | 0)), at, opts);
}
/** The part of spawn that doesn't wait, for when the rig is already made. */
export function bear(game: Game, species: Species, rig: Rig, at: V3, opts: SpawnOptions = {}): Creature {
  rig.world?.(game.solids);
  return game.things.add(new Creature(game, natures[species]!, rig, at, opts));
}
