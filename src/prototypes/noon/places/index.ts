/** Every place in the world. Order does not matter. */
import type { PlaceSpec } from '../types';
import { dial } from './dial';
import { GIANTS } from './giants';
import { midnight } from './midnight';
import { egg, lighthouse, ship } from './seeds';
import { harp, levelStair } from './toys';
import { arcade } from './arcade';
import { odd } from './odd';
import { orchard } from './orchard';
import { parts } from './parts';
import { sleeper } from './sleeper';
import { spire } from './spire';
import { stair } from './stair';
import { theatre } from './theatre';
import { after } from './after';
import { crowd } from './crowd';
import { far, nowhere } from './far';
import { voice } from './voice';
import { thirdActs } from './tomorrow';
import { vase } from './vase';
import { well } from './well';
import { moonPath, stars } from './yesterday';

export const PLACES: PlaceSpec[] = [dial, ...midnight, ...GIANTS, ship, lighthouse, egg, ...thirdActs, stars, moonPath, levelStair, harp, well, sleeper, spire, vase, orchard, stair, parts, arcade, ...odd, theatre, crowd, voice, nowhere, far, after];
