import type { Palette } from '../../../game/types';
import { SUN } from '../../../look/sun';

/** The sun stands low in the south-west behind the slope, so what gets down here is mostly sky: cold, and from above. */
const air = { sunDir: SUN, accent: 0xd17b3c, faded: 0.22 };
const palettes: Record<string, Palette> = {
  /** Under the leaves, near the east side. Dusk, but you can read the ground to the next lamp and a little past it. */
  mothDusk: {
    ...air,
    vista: [5, 230],
    fog: 0x3c4d68,
    fogNear: 8,
    fogFar: 104,
    skyTop: 0x5f7796,
    skyLow: 0xa9bfd2,
    cloud: 0x8399b4,
    far: 0x50637e,
    sun: 0xdde8f4,
    sunPower: 1.4,
    ambient: 0xacbfde,
    ground: 0x8092b2,
    shadow: 0x182034,
  },
  /** Further in, where fewer holes go right through. */
  mothDeep: {
    ...air,
    vista: [4, 180],
    fog: 0x2d3b54,
    fogNear: 6,
    fogFar: 82,
    skyTop: 0x3f5470,
    skyLow: 0x7f97b0,
    cloud: 0x5c708c,
    far: 0x41526c,
    sun: 0xcfdff0,
    sunPower: 1.3,
    ambient: 0x9db1d4,
    ground: 0x7285a8,
    shadow: 0x131a2b,
  },
  /** Where somebody has lit something and stayed. */
  mothWarm: {
    ...air,
    vista: [8, 240],
    fog: 0x4a4656,
    fogNear: 9,
    fogFar: 96,
    skyTop: 0x5a6480,
    skyLow: 0xb0a8a8,
    cloud: 0x7c7c92,
    far: 0x57526a,
    sun: 0xf0e2d0,
    sunPower: 1.15,
    ambient: 0xbcb2c0,
    ground: 0xa08c96,
    shadow: 0x231d2c,
  },
  /** After #tinea: every case has split, and there are white wings in it and light behind them. */
  mothWings: {
    ...air,
    vista: [14, 420],
    fog: 0x8ba3a8,
    fogNear: 10,
    fogFar: 170,
    skyTop: 0x9fb8bc,
    skyLow: 0xe6ead6,
    cloud: 0xdfe6da,
    far: 0x9db2b2,
    sun: 0xfff3d6,
    sunPower: 1.35,
    ambient: 0xa9bcc4,
    ground: 0x7f949c,
    shadow: 0x24303a,
    accent: 0xe08c46,
  },
};
export default palettes;
