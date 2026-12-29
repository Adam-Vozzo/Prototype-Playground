import type { Palette } from '../../../game/types';
import { SUN } from '../../../look/sun';

/** What all of them share: a sun that gets down here second-hand, and lamps. The far end of a room is darker than the near one, so that every lamp in it can be seen from the door. */
const air = { sun: 0xd8e6c0, sunDir: SUN, accent: 0xf2cf6a, faded: 0, cloud: 0x6f9a8c, skyTop: 0x1a2c2c, skyLow: 0x7fa596 },
  open = { fog: 0x86a59a, skyTop: 0x6d8f8c, skyLow: 0xb4c8b4, far: 0x7b9a90, sunPower: 1.2, ambient: 0x7ea6a2 };
const palettes: Record<string, Palette> = {
  /** Over the lake, with a door or a window to it: green daylight off the water, black where it doesn't reach. */
  treadsLake: { ...air, fog: 0x34564f, fogNear: 14, fogFar: 150, far: 0x4c746a, sunPower: 1.1, ambient: 0x7fa8a2, ground: 0x47655c, shadow: 0x101c1a, out: open },
  /** The Dry Gallery: one great light at the far end and nothing by the door. What is black stays black, so that the lamps under it show. */
  treadsGallery: { ...air, fog: 0x124952, fogNear: 10, fogFar: 111, far: 0x307685, sunPower: 1.4, ambient: 0x74aaba, ground: 0x36536a, shadow: 0x071627, out: open },
  /** The Windlass: a well with the day in the top of it. Bottle green, and the shallowest light under the lake. */
  treadsWell: { ...air, fog: 0x104044, fogNear: 10, fogFar: 113, far: 0x267168, sunPower: 1.2, ambient: 0x78b8bb, ground: 0x325962, shadow: 0x03141c, out: open },
  /** The halls under water. Black-green, a long way to see, and lit by whoever lived there. */
  treadsDeep: { ...air, fog: 0x28504e, fogNear: 18, fogFar: 200, far: 0x366660, sunPower: 1.2, ambient: 0x8cb8b0, ground: 0x5c7a6c, shadow: 0x0d1817, out: open },
  /** The Diving Bell: ink, and one gold thing hung in it. */
  treadsBell: { ...air, fog: 0x17303f, fogNear: 14, fogFar: 110, far: 0x3a5c70, skyTop: 0x14222e, skyLow: 0x6f8ea0, sunPower: 1.1, ambient: 0x7c9cb0, ground: 0x46586a, shadow: 0x070f18, out: open },
  /** First Sump. Blue light dies in the stairwell before it reaches the little street. */
  treadsNight: { ...air, fog: 0x244654, fogNear: 6, fogFar: 58, far: 0x203841, skyTop: 0x0c1414, skyLow: 0x40524c, sunPower: 0.7, ambient: 0x859899, ground: 0x4e595e, shadow: 0x060c15, grade: 0.48, out: open },
  /** The Lamp Room: soot, and one flame. */
  treadsSoot: { ...air, fog: 0x133544, fogNear: 8, fogFar: 81, far: 0x234956, skyTop: 0x1a243c, skyLow: 0x436675, sun: 0x96dbe8, sunPower: 0.92, ambient: 0x76a3bd, ground: 0x394b5a, shadow: 0x080b19, out: open },
  /** Small rooms with a lamp and somebody's things in them. */
  treadsLamp: { ...air, fog: 0x40402f, fogNear: 12, fogFar: 90, far: 0x5c5a3e, sun: 0xffe2b0, sunPower: 0.9, ambient: 0x9a9478, ground: 0x6a6048, shadow: 0x1c1912, out: open },
  /** The chapel: violet over green, as the window has it. */
  treadsChapel: { ...air, fog: 0x4a4666, fogNear: 18, fogFar: 150, far: 0x5c5a78, sun: 0xf0d8b8, sunPower: 1.4, ambient: 0xb4b4cc, ground: 0x7c8468, shadow: 0x1a1a26 },
  /** White floor, clear water: the only bright room down here, and somebody lives in it. */
  treadsPool: { ...air, fog: 0x155773, fogNear: 8, fogFar: 105, far: 0x498ca1, sunPower: 1.44, ambient: 0x8bb2c6, ground: 0x506370, shadow: 0x071733 },
  /** Under Mothwood: strong tea, with the day in it behind the roots. */
  treadsKelp: { ...air, fog: 0x41663c, fogNear: 9, fogFar: 76, far: 0xb09c43, skyTop: 0x322917, skyLow: 0xe5be5c, sun: 0xffda91, sunPower: 1.25, ambient: 0x6fa178, ground: 0x324936, shadow: 0x021716 },
  /** In the red shade of the Roll. */
  treadsBeam: { ...air, fog: 0x34181a, fogNear: 14, fogFar: 120, far: 0x6c3430, skyTop: 0x1c0e10, skyLow: 0x8c5048, sun: 0xffd0a8, sunPower: 0.9, ambient: 0x9c7c78, ground: 0x64483e, shadow: 0x12080a },
  /** A shaft of planks, brown to the top. */
  treadsClimb: { ...air, fog: 0x3a3022, fogNear: 14, fogFar: 170, far: 0x54452e, sun: 0xffe0b0, sunPower: 1.2, ambient: 0xb4a488, ground: 0x665842, shadow: 0x1c160e },
  /** Crank Hall: blue black, and copper in it. */
  treadsCrank: { ...air, fog: 0x15303a, fogNear: 18, fogFar: 170, far: 0x2c5460, sunPower: 1, ambient: 0x84acb4, ground: 0x546c6c, shadow: 0x070f12, out: open },
  /** The Left Treadle: what the dyers have let go of for eleven generations. */
  treadsLeft: { ...air, fog: 0x1c2c62, fogNear: 14, fogFar: 130, far: 0x3c4c8c, skyLow: 0x7484b4, sunPower: 1.1, ambient: 0x8c9ccc, ground: 0x5c6888, shadow: 0x090c1c, out: open },
  /** The Right Treadle: a warm room, and over it green glass with a lake on it. */
  treadsRight: { ...air, fog: 0x14443c, fogNear: 16, fogFar: 130, far: 0x3c7c6c, sun: 0xffe2b0, sunPower: 1.1, ambient: 0x8cb4a4, ground: 0x5c7060, shadow: 0x081410, out: open },
  /** The Last Pedal (`foot`): one pool of daylight with somebody very large in it, and round that, clear water going down into blue-green. */
  treadsFoot: { ...air, fog: 0x113961, fogNear: 11, fogFar: 103, far: 0x23526e, skyTop: 0x132949, skyLow: 0x558c9e, sun: 0xffe2bc, sunPower: 1.44, ambient: 0x94abc5, ground: 0x525976, grade: 0.68, shadow: 0x050e22, out: open },
  /** She has lifted her foot: wet floors with the daylight in them, and black where it doesn't reach. */
  treadsDry: { ...air, fog: 0x7c988c, fogNear: 16, fogFar: 170, far: 0xa4bcac, skyTop: 0x5c7c78, skyLow: 0xc8dccc, sun: 0xffe8bc, sunPower: 1.9, ambient: 0x8cacA4, ground: 0x7c8470, shadow: 0x101a18, out: open },
  /** The Low Road, that nobody has seen but dry: the lake lies on its glass roof, so the light is the lake's, and what is by a wall is black. */
  treadsLow: { ...air, fog: 0x12514e, fogNear: 14, fogFar: 101, far: 0x22605b, skyTop: 0x123638, skyLow: 0x79bcac, sun: 0xc8f4d4, sunPower: 1.3, ambient: 0x76ae9f, ground: 0x426456, shadow: 0x031817, grade: 0.92, out: open },
};
export default palettes;
