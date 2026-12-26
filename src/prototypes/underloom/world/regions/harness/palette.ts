import type { Palette } from '../../../game/types';
import { palettes as shared } from '../../../areas/palettes';

/** The sky outside is the one there is. Indoors the sun is gold, the haze in it is gold too, and what it doesn't reach keeps its colour: plum, and the blue of old felt. */
const sky = shared.harness;
const hall: Palette = {
  ...sky,
  vista: [30, 1300],
  fog: 0xd3c4a4,
  sun: 0xffc777,
  sunPower: 1.8,
  ambient: 0xa8abb2,
  ground: 0xa98f6c,
  shadow: 0x33293a,
  accent: 0x96566f,
  faded: 0.14,
};
const palettes: Record<string, Palette> = {
  harnessHall: hall,
  /** The lower storeys: less sun, more felt. */
  harnessUnder: { ...hall, fog: 0xb5ad9f, sunPower: 1.6, ambient: 0x939bb0, ground: 0x8d7c6c, shadow: 0x282338 },
  /** Where somebody eats, sleeps or works: stoves and lamps. */
  harnessWarm: { ...hall, fog: 0xcab089, sun: 0xffc87c, sunPower: 1.75, ambient: 0xa69f9f, ground: 0xb08a62, shadow: 0x37262c },
  /** After #provost: windows open, and breath in the place. */
  harnessSung: { ...hall, fog: 0xe0c796, sun: 0xffc46a, sunPower: 2, ambient: 0xb4b2b4, ground: 0xc09a68, shadow: 0x40293a, faded: 0.05 },
};
export default palettes;
