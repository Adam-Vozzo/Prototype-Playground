/** Twelve places, and the Sampler. By region id of world/plan. */
import type { Piece } from '../score.ts';
import { cards } from './cards.ts';
import { creel } from './creel.ts';
import { crown } from './crown.ts';
import { drifts } from './drifts.ts';
import { dye } from './dye.ts';
import { harness } from './harness.ts';
import { moth } from './moth.ts';
import { reed } from './reed.ts';
import { roll } from './roll.ts';
import { sampler, selvage } from './selvage.ts';
import { thrums } from './thrums.ts';
import { treadles } from './treadles.ts';

export const pieces: Record<string, Piece> = { selvage, thrums, drifts, creel, dye, moth, harness, treadles, cards, crown, roll, reed, sampler };
