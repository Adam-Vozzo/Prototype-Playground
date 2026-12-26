import type { Palette } from '../../../game/types';
import { SUN } from '../../../look/sun';

const air = { sunDir: SUN, sun: 0xf6d9b0, accent: 0xb23a2c };
/** Beside the shared `dye`, `dye.red`, `dye.blue`, `dye.yellow` and `dye.yard`: the works once the vats are down, and the rooms somebody lives in. */
const palettes: Record<string, Palette> = {
  /** Steam over wet stone, by the light of one thing that is red. Nothing in it has a colour of its own; shade is slate, never brown. */
  dyeSluice: {
    ...air,
    fog: 0xaab4ae,
    fogNear: 20,
    fogFar: 230,
    skyTop: 0x8c9998,
    skyLow: 0xc6ccc2,
    cloud: 0xd0d4ca,
    far: 0xaab4ae,
    sun: 0xf0e8d6,
    sunPower: 1.4,
    ambient: 0xb0bcb8,
    ground: 0x7c888a,
    shadow: 0x262e34,
    grade: 0.32,
    faded: 0.05,
  },
  /** Snow coming down a flue, on something red. */
  dyeVent: {
    ...air,
    fog: 0xc2c4c6,
    fogNear: 20,
    fogFar: 210,
    skyTop: 0xb4c0ca,
    skyLow: 0xe2e2e0,
    cloud: 0xe8e8e6,
    far: 0xc2c8cc,
    sun: 0xf6f0e8,
    sunPower: 1.3,
    ambient: 0xbcc2c6,
    ground: 0x9c8686,
    shadow: 0x2a2a34,
    grade: 0.32,
    faded: 0.05,
  },
  /** The vats are down six metres and somebody has opened everything that opens: brick, tidemarks, late light. */
  dyeDrained: {
    ...air,
    fog: 0x6e5f5c,
    fogNear: 8,
    fogFar: 105,
    skyTop: 0x4a4048,
    skyLow: 0x9c8478,
    cloud: 0xb09484,
    far: 0x7c6a66,
    sunPower: 1.05,
    ambient: 0x7d7478,
    ground: 0x8c7a72,
    shadow: 0x1c1518,
  },
  /** The dyers' own street: chalk blue to the height of a roof, and steam and limewash over that. */
  dyeStreet: {
    ...air,
    fog: 0xb6c6d4,
    fogNear: 16,
    fogFar: 210,
    skyTop: 0x9cabb4,
    skyLow: 0xd2d8d4,
    cloud: 0xd8dcd6,
    far: 0xb6c6d4,
    sun: 0xf4ead6,
    sunPower: 1.4,
    ambient: 0xb4c0cc,
    ground: 0x7c92b4,
    shadow: 0x24304a,
    accent: 0x4f86c8,
    grade: 0.32,
    faded: 0.05,
  },
  /** Rooms with a stove, a table and one good lamp. */
  dyeHome: {
    ...air,
    fog: 0x6c5446,
    fogNear: 7,
    fogFar: 80,
    skyTop: 0x3a2e2c,
    skyLow: 0x8c6c54,
    far: 0x6c5446,
    cloud: 0x9c7c60,
    sunPower: 0.9,
    ambient: 0x7c6a62,
    ground: 0x97806c,
    shadow: 0x1a1210,
  },
};
export default palettes;
