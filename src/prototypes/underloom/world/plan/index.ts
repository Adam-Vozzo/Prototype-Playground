/** Every region's plan together. Plain Node runs this too, so imports here and in the region files need their '.ts'. */
import type { RegionPlan } from '../types';
import cards from './cards.ts';
import creel from './creel.ts';
import crown from './crown.ts';
import drifts from './drifts.ts';
import dye from './dye.ts';
import harness from './harness.ts';
import moth from './moth.ts';
import { places } from './places.ts';
import reed from './reed.ts';
import roll from './roll.ts';
import selvage from './selvage.ts';
import thrums from './thrums.ts';
import treadles from './treadles.ts';

export const regions: RegionPlan[] = [selvage, thrums, drifts, creel, dye, moth, harness, treadles, cards, crown, roll, reed];
/** Rooms and doors get their places from places.ts, and each region the box its rooms really fill. */
for (const region of regions) {
  const min: [number, number, number] = [Infinity, Infinity, Infinity],
    max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const [id, room] of Object.entries(region.rooms)) {
    const place = places.rooms[`${region.id}.${id}`];
    if (!place) continue;
    Object.assign(room, place);
    const { at, size } = place;
    for (const k of [0, 1, 2]) {
      const lo = k === 1 ? at[k] : at[k] - size[k] / 2;
      min[k] = Math.min(min[k], lo);
      max[k] = Math.max(max[k], lo + size[k]);
    }
  }
  if (min[0] < max[0]) region.box = { min, max };
  for (const door of region.doors) Object.assign(door, places.doors[door.id]);
}
/** Where a new game begins, and the flag that ends it. */
export const start = 'thrums.heap';
export const ending = '#end';
/** Stitches the hero has from the first minute. */
export const starting: string[] = [];
