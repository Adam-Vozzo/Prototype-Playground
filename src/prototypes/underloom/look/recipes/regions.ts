/** Every region's own sheets, by name. Which are whose: the comment at the top of each world/kits file. */
import { creel } from './creel';
import { drifts } from './drifts';
import { dye } from './dye';
import { frame } from './frame';
import { harness } from './harness';
import { moth } from './moth';
import type { Sheets } from './strokes';
import { thrums } from './thrums';

export const regional: Sheets = { ...frame, ...thrums, ...drifts, ...creel, ...harness, ...moth, ...dye };
