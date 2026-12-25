/** Every region's plan together. Plain Node runs this too, so imports here and in the region files need their '.ts'. */
import type { RegionPlan } from '../types';

/** Add a region by importing it here. */
export const regions: RegionPlan[] = [];
/** Where a new game begins, and the flag that ends it. */
export const start = 'selvage.square';
export const ending = '#ending';
/** Stitches the hero has from the first minute. */
export const starting: string[] = [];
