/** Every region's own sheets, by name. Which are whose: the comment at the top of each world/kits file. */
import { cards } from './cards';
import { creel } from './creel';
import { crown } from './crown';
import { drifts } from './drifts';
import { dye } from './dye';
import { frame } from './frame';
import { ground } from './ground';
import { harness } from './harness';
import { moth } from './moth';
import { reed } from './reed';
import { roll } from './roll';
import type { Sheets } from './strokes';
import { thrums } from './thrums';
import { treadles } from './treadles';

export const regional: Sheets = { ...frame, ...ground, ...thrums, ...drifts, ...creel, ...harness, ...moth, ...dye, ...treadles, ...cards, ...crown, ...roll, ...reed };
