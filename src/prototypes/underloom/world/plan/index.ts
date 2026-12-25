/** Every region's plan together. Plain Node runs this too, so imports here and in the region files need their '.ts'. */
import type { RegionPlan } from '../types';
import cards from './cards.ts';
import creel from './creel.ts';
import crown from './crown.ts';
import drifts from './drifts.ts';
import dye from './dye.ts';
import harness from './harness.ts';
import moth from './moth.ts';
import reed from './reed.ts';
import roll from './roll.ts';
import selvage from './selvage.ts';
import thrums from './thrums.ts';
import treadles from './treadles.ts';

export const regions: RegionPlan[] = [selvage, thrums, drifts, creel, dye, moth, harness, treadles, cards, crown, roll, reed];
/** Where a new game begins, and the flag that ends it. */
export const start = 'thrums.heap';
export const ending = '#end';
/** Stitches the hero has from the first minute. */
export const starting: string[] = [];
