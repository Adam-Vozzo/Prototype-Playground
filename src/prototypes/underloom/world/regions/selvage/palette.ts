import { palettes as shared } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/** The town's own air. The shared `selvage` is how it looks from other places, and what it's like below decks. */
const palettes: Record<string, Palette> = {
  /** Out on deck, at the end of a warm day: gold where the sun gets in between the houses, plum where it doesn't, and what stands far off goes to rose. */
  selvageSun: {
    ...shared.selvage,
    fog: 0xf4ac78,
    fogNear: 12,
    fogFar: 170,
    haze: 0xe49c98,
    skyTop: 0xb493ac,
    skyLow: 0xf8cc90,
    sun: 0xffc474,
    sunPower: 3.4,
    ambient: 0xf6d6d6,
    ground: 0xdca494,
    shadow: 0x34203c,
    grade: 0.72,
    faded: 0.04,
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
  /** The side the sun has left. Up there it is evening; here the light comes from below, off the green of the Thrums, pale and cool, and everything that hangs stands out against it. */
  selvageUnder: {
    ...shared.selvage,
    fog: 0xc6ecd0,
    fogNear: 16,
    fogFar: 170,
    haze: 0x74cdbb,
    vista: [15, 430],
    clear: 0.2,
    relief: 0.8,
    skyTop: 0x58aab8,
    skyLow: 0xffe0b0,
    far: 0x9cbcb4,
    cloud: 0xe8ecd8,
    sun: 0xffeccc,
    sunPower: 2.8,
    ambient: 0xccdcde,
    ground: 0xb8c8c0,
    shadow: 0x1f3438,
    grade: 0.35,
    faded: 0.03,
    low: { y: -5, color: 0xf2f6cc, thickness: 0.92, soften: 48 },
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
