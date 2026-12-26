import { palettes as shared } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/** The town's own air. The shared `selvage` is how it looks from other places, and what it's like below decks. */
const palettes: Record<string, Palette> = {
  /** Out on deck: late sun between the houses, thick as tea, and shade with enough sky in it for the lamps to be warm against. */
  selvageSun: {
    ...shared.selvage,
    fog: 0xd3ba8a,
    fogNear: 12,
    fogFar: 170,
    sun: 0xffd08c,
    sunPower: 2.7,
    ambient: 0xa9b4bf,
    ground: 0x85745a,
    shadow: 0x2b2a2c,
  },
  /** Under her belly, and out on the platform: the same sun, and a good deal of it coming back up off the pale air below, so that timber stays timber. */
  selvageBelow: {
    ...shared.selvage,
    fog: 0xd0bc94,
    fogNear: 14,
    fogFar: 170,
    sun: 0xffd292,
    sunPower: 2.3,
    ambient: 0xa8b2ba,
    ground: 0xa08e70,
    shadow: 0x3b3835,
  },
  /** Behind the stove: brown dusk, dry, and warm at one end. */
  selvageHold: {
    ...shared.selvage,
    fog: 0x4a3626,
    fogNear: 10,
    fogFar: 110,
    skyTop: 0x2c2018,
    skyLow: 0x5a4230,
    far: 0x5a4230,
    sun: 0xffc27a,
    sunPower: 0.8,
    ambient: 0x8d7a62,
    ground: 0x6e5840,
    shadow: 0x231a14,
    faded: 0,
  },
};
export default palettes;
