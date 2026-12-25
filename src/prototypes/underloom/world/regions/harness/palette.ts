import type { Palette } from '../../../game/types';
import { palettes as shared } from '../../../areas/palettes';

/** The sky outside is the one there is. Indoors the sun is gold and everything it doesn't reach is the blue-grey of felt, with plum in the corners. */
const sky = shared.harness;
const hall: Palette = {
  ...sky,
  vista: [30, 1300],
  fog: 0xc3bdb8,
  sun: 0xffd596,
  sunPower: 1.75,
  ambient: 0x9ca9c6,
  ground: 0x9a8a80,
  shadow: 0x2d2838,
  accent: 0x96566f,
  faded: 0.14,
};
const palettes: Record<string, Palette> = {
  harnessHall: hall,
  /** The lower storeys: less sun, more felt. */
  harnessUnder: { ...hall, fog: 0xa9aab4, sunPower: 1.5, ambient: 0x8a98bb, ground: 0x7f7680, shadow: 0x242234 },
  /** Where somebody eats, sleeps or works: stoves and lamps. */
  harnessWarm: { ...hall, fog: 0xcab8a2, sun: 0xffcf8c, sunPower: 1.7, ambient: 0xa09fb2, ground: 0xa88568, shadow: 0x33262a },
  /** After #provost: windows open, and breath in the place. */
  harnessSung: { ...hall, fog: 0xd8c6a8, sun: 0xffd084, sunPower: 1.95, ambient: 0xa8b4cc, ground: 0xb79a78, shadow: 0x3a2a34, faded: 0.05 },
};
export default palettes;
