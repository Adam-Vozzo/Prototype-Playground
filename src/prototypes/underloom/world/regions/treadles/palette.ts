import type { Palette } from '../../../game/types';
import { SUN } from '../../../look/sun';

/** What all of them share: a sun that gets down here second-hand, and lamps. The far end of a room is darker than the near one, so that every lamp in it can be seen from the door. */
const air = { sun: 0xd8e6c0, sunDir: SUN, accent: 0xf2cf6a, faded: 0, cloud: 0x6f9a8c, skyTop: 0x1a2c2c, skyLow: 0x7fa596 },
  open = { fog: 0x86a59a, skyTop: 0x6d8f8c, skyLow: 0xb4c8b4, far: 0x7b9a90, sunPower: 1.2, ambient: 0x7ea6a2 };
const palettes: Record<string, Palette> = {
  /** Over the lake, with a door or a window to it: green daylight off the water, black where it doesn't reach. */
  treadsLake: { ...air, fog: 0x34564f, fogNear: 14, fogFar: 150, far: 0x4c746a, sunPower: 1.1, ambient: 0x7fa8a2, ground: 0x47655c, shadow: 0x101c1a, out: open },
  /** The halls under water. Black-green, a long way to see, and lit by whoever lived there. */
  treadsDeep: { ...air, fog: 0x1f3c3c, fogNear: 16, fogFar: 170, far: 0x2e5652, sunPower: 0.9, ambient: 0x6b9793, ground: 0x46635a, shadow: 0x0b1514, out: open },
  /** Small rooms with a lamp and somebody's things in them. */
  treadsLamp: { ...air, fog: 0x40402f, fogNear: 12, fogFar: 90, far: 0x5c5a3e, sun: 0xffe2b0, sunPower: 0.9, ambient: 0x9a9478, ground: 0x6a6048, shadow: 0x1c1912, out: open },
  /** The chapel: violet over green, as the window has it. */
  treadsChapel: { ...air, fog: 0x35354a, fogNear: 14, fogFar: 110, far: 0x4a4a62, sun: 0xf0d8b8, sunPower: 0.8, ambient: 0x8389a0, ground: 0x56604e, shadow: 0x14141e },
  /** White floor, clear water: the only bright room down here, and somebody lives in it. */
  treadsPool: { ...air, fog: 0x8fbab0, fogNear: 12, fogFar: 120, far: 0x9cc4b8, sunPower: 1.5, ambient: 0xa8ccc4, ground: 0x9ab0a0, shadow: 0x22403c },
  /** Mothwood's roots, and what comes down them. */
  treadsKelp: { ...air, fog: 0x3f4f2c, fogNear: 11, fogFar: 95, far: 0x566a3c, sun: 0xe6e8a8, sunPower: 1.1, ambient: 0x8c9c6c, ground: 0x5a6444, shadow: 0x181d10 },
  /** In the red shade of the Roll. */
  treadsBeam: { ...air, fog: 0x5a4038, fogNear: 14, fogFar: 130, far: 0x745448, sun: 0xffdcb8, sunPower: 1.2, ambient: 0xa8948a, ground: 0x74604e, shadow: 0x231814 },
  /** A shaft of planks, brown to the top. */
  treadsClimb: { ...air, fog: 0x3a3022, fogNear: 14, fogFar: 170, far: 0x54452e, sun: 0xffe0b0, sunPower: 1, ambient: 0x9c8e74, ground: 0x665842, shadow: 0x1c160e },
  /** She has lifted her foot: silt, puddles, and a lot more air than there was. */
  treadsDry: { ...air, fog: 0x9c9a80, fogNear: 22, fogFar: 260, far: 0xaaa88c, skyLow: 0xc8c4a4, sun: 0xffeccc, sunPower: 1.5, ambient: 0xa4aa9c, ground: 0x7a7662, shadow: 0x23241c, out: open },
};
export default palettes;
